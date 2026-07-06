import Loan from '../models/Loan.js';
import Payment from '../models/Payment.js';
import AccountingEntry from '../models/AccountingEntry.js';
import Counter from '../models/Counter.js';
import mongoose from 'mongoose';

// Helper to safely execute a transaction with local fallback (for non-replica local environments)
export const runTransaction = async (workFn) => {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();
    const result = await workFn(session);
    await session.commitTransaction();
    return result;
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    // Check if error is due to replica set requirement
    if (
      error.message.includes('replica set') || 
      error.code === 20 || 
      error.codeName === 'TransactionOutcomeUnknown'
    ) {
      console.warn('⚠️ MongoDB Transactions not supported (replica set required). Falling back to non-transactional execution...');
      return await workFn(null);
    }
    throw error;
  } finally {
    session.endSession();
  }
};

// Calculate live loan financial status helper
export const calculateLoanMetrics = (loan, payments, targetDate = new Date()) => {
  const R = loan.interestRate;
  const loanAmount = loan.loanAmount;
  
  let outstandingPrincipal = loanAmount;
  let unpaidInterest = 0;
  let lastDate = new Date(loan.loanDate);
  
  let totalInterestPaid = 0;
  let totalPrincipalPaid = 0;
  let totalInterestAccrued = 0;

  // Payments must be sorted chronologically
  const sortedPayments = [...payments].sort((a, b) => new Date(a.paymentDate) - new Date(b.paymentDate));

  for (const payment of sortedPayments) {
    const payDate = new Date(payment.paymentDate);
    const diffTime = Math.max(0, payDate - lastDate);
    const diffDays = diffTime / (1000 * 60 * 60 * 24);
    
    // Interest accrued on outstanding principal in this interval
    const intervalInterest = outstandingPrincipal * (R / 100) * (diffDays / 30);
    totalInterestAccrued += intervalInterest;
    unpaidInterest += intervalInterest;

    // Utilize actual stored payment components
    totalInterestPaid += payment.interestComponent;
    totalPrincipalPaid += payment.principalComponent;
    
    unpaidInterest = Math.max(0, unpaidInterest - payment.interestComponent);
    outstandingPrincipal = Math.max(0, outstandingPrincipal - payment.principalComponent);
    lastDate = payDate;
  }

  // Calculate accrued interest from last payment date to targetDate (usually now)
  const finalDiffTime = Math.max(0, new Date(targetDate) - lastDate);
  const finalDiffDays = finalDiffTime / (1000 * 60 * 60 * 24);
  const finalIntervalInterest = outstandingPrincipal * (R / 100) * (finalDiffDays / 30);
  
  totalInterestAccrued += finalIntervalInterest;
  unpaidInterest += finalIntervalInterest;

  return {
    loanAmount,
    interestRate: R,
    totalInterestAccrued: Math.round(totalInterestAccrued * 100) / 100,
    principalPaid: Math.round(totalPrincipalPaid * 100) / 100,
    interestPaid: Math.round(totalInterestPaid * 100) / 100,
    balancePrincipal: Math.round(outstandingPrincipal * 100) / 100,
    unpaidInterest: Math.round(unpaidInterest * 100) / 100,
    totalAmountPayable: Math.round((outstandingPrincipal + unpaidInterest) * 100) / 100,
  };
};

// Create a new loan
export const createLoan = async (req, res) => {
  try {
    const {
      customerName,
      loanDate,
      loanAmount,
      interestRate,
      pledgedItem,
      grossWeight,
      stoneWeight,
      estimatedValue,
      paymentMode,
    } = req.body;

    // Validate request parameters
    if (!customerName || !loanDate || !loanAmount || !interestRate || !pledgedItem || !grossWeight || !estimatedValue || !paymentMode) {
      return res.status(400).json({ message: 'All required fields must be provided' });
    }

    const gross = Number(grossWeight);
    const stone = Number(stoneWeight || 0);

    // Business rule validation
    if (stone > gross) {
      return res.status(400).json({ message: 'Stone weight cannot exceed gross weight' });
    }

    const parsedLoanDate = new Date(loanDate);

    // Execute inside standard ACID transaction with safety fallbacks
    const savedLoan = await runTransaction(async (session) => {
      // 1. Safe atomic sequence generator
      const counter = await Counter.findOneAndUpdate(
        { _id: 'loanNumber' },
        { $inc: { seq: 1 } },
        { new: true, upsert: true, ...(session && { session }) }
      );
      
      const loanNumber = `LN-${String(counter.seq).padStart(5, '0')}`;

      // 2. Create the loan instance
      const loan = new Loan({
        loanNumber,
        customerName,
        loanDate: parsedLoanDate,
        loanAmount: Number(loanAmount),
        interestRate: Number(interestRate),
        pledgedItem,
        grossWeight: gross,
        stoneWeight: stone,
        estimatedValue: Number(estimatedValue),
        paymentMode,
        status: 'Active',
      });

      const saved = await loan.save(session ? { session } : undefined);

      // 3. Create Accounting entries (Debit and Credit)
      // Debit: Loan Receivable (increases Pawn assets)
      const debitEntry = new AccountingEntry({
        date: parsedLoanDate,
        voucherNo: loanNumber,
        account: 'Loan Receivable Account',
        debit: Number(loanAmount),
        credit: 0,
        referenceId: saved._id,
      });

      // Credit: Cash or Bank Account (disburses physical money)
      const creditEntry = new AccountingEntry({
        date: parsedLoanDate,
        voucherNo: loanNumber,
        account: paymentMode === 'Cash' ? 'Cash Account' : 'Bank Account',
        debit: 0,
        credit: Number(loanAmount),
        referenceId: saved._id,
      });

      await debitEntry.save(session ? { session } : undefined);
      await creditEntry.save(session ? { session } : undefined);

      return saved;
    });

    res.status(201).json({ loan: savedLoan, message: 'Loan created successfully and accounting logged.' });
  } catch (error) {
    console.error('ERROR IN CREATELOAN:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get list of all loans with current outstanding principal
export const getAllLoans = async (req, res) => {
  try {
    const loans = await Loan.find({}).sort({ loanDate: -1 });
    
    // Add current balance to each loan dynamically
    const enrichedLoans = await Promise.all(
      loans.map(async (loan) => {
        const payments = await Payment.find({ loanId: loan._id });
        const metrics = calculateLoanMetrics(loan, payments);
        return {
          ...loan.toObject(),
          balancePrincipal: metrics.balancePrincipal,
          totalAmountPayable: metrics.totalAmountPayable,
        };
      })
    );

    res.json(enrichedLoans);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single loan details along with live metrics, payment history, and journal entries
export const getLoanDetails = async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.id);
    if (!loan) {
      return res.status(404).json({ message: 'Loan not found' });
    }

    const payments = await Payment.find({ loanId: loan._id }).sort({ paymentDate: 1 });
    const metrics = calculateLoanMetrics(loan, payments);
    
    const accountingEntries = await AccountingEntry.find({ referenceId: loan._id })
      .sort({ date: 1, _id: 1 });
      
    // Include accounting entries for payments too
    const paymentIds = payments.map(p => p._id);
    const paymentAccountingEntries = await AccountingEntry.find({ referenceId: { $in: paymentIds } })
      .sort({ date: 1, _id: 1 });

    res.json({
      loan,
      metrics,
      payments,
      ledger: [...accountingEntries, ...paymentAccountingEntries].sort((a, b) => new Date(a.date) - new Date(b.date)),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
