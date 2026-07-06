import Loan from '../models/Loan.js';
import Payment from '../models/Payment.js';
import AccountingEntry from '../models/AccountingEntry.js';
import Counter from '../models/Counter.js';
import { calculateLoanMetrics, runTransaction } from './loanController.js';

// Record a payment
export const receivePayment = async (req, res) => {
  try {
    const { loanId, amountPaid, paymentDate, paymentMode } = req.body;

    if (!loanId || !amountPaid || !paymentDate || !paymentMode) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const numericAmount = Number(amountPaid);
    if (numericAmount <= 0) {
      return res.status(400).json({ message: 'Payment amount must be greater than zero' });
    }

    const loan = await Loan.findById(loanId);
    if (!loan) {
      return res.status(404).json({ message: 'Loan not found' });
    }

    if (loan.status === 'Closed') {
      return res.status(400).json({ message: 'This loan has already been fully repaid and closed' });
    }

    const targetPaymentDate = new Date(paymentDate);
    const loanDate = new Date(loan.loanDate);

    if (targetPaymentDate < loanDate) {
      return res.status(400).json({ message: 'Payment date cannot be before the loan date' });
    }

    // Retrieve all historical payments for this loan to trace state up to the new payment date
    const priorPayments = await Payment.find({ loanId }).sort({ paymentDate: 1 });

    // Ensure new payment date is not before the last payment date
    if (priorPayments.length > 0) {
      const lastPriorPaymentDate = new Date(priorPayments[priorPayments.length - 1].paymentDate);
      if (targetPaymentDate < lastPriorPaymentDate) {
        return res.status(400).json({ 
          message: `Payment date cannot be before the last payment date (${lastPriorPaymentDate.toLocaleDateString()})` 
        });
      }
    }

    // Calculate metrics at the target payment date
    const metrics = calculateLoanMetrics(loan, priorPayments, targetPaymentDate);

    // Rounding safety
    const totalPayable = metrics.totalAmountPayable;
    if (numericAmount > totalPayable + 0.01) {
      return res.status(400).json({ 
        message: `Payment amount (${numericAmount}) exceeds the total outstanding balance (${totalPayable}) at this date.` 
      });
    }

    // Calculate exact split
    // First, clear unpaid interest accrued up to this payment date
    const interestComponent = Math.min(numericAmount, metrics.unpaidInterest);
    // The rest goes to principal
    let principalComponent = Math.max(0, numericAmount - interestComponent);

    // Cap principal component to outstanding principal
    if (principalComponent > metrics.balancePrincipal) {
      principalComponent = metrics.balancePrincipal;
    }

    // Run transaction
    const transactionResult = await runTransaction(async (session) => {
      // 1. Safe atomic sequence generator for payment voucher number
      const counter = await Counter.findOneAndUpdate(
        { _id: 'paymentVoucherNo' },
        { $inc: { seq: 1 } },
        { new: true, upsert: true, ...(session && { session }) }
      );
      
      const voucherNo = `PAY-${String(counter.seq).padStart(5, '0')}`;

      // 2. Create the payment
      const payment = new Payment({
        loanId,
        voucherNo,
        paymentDate: targetPaymentDate,
        amountPaid: numericAmount,
        interestComponent: Math.round(interestComponent * 100) / 100,
        principalComponent: Math.round(principalComponent * 100) / 100,
        paymentMode,
      });

      const savedPayment = await payment.save(session ? { session } : undefined);

      // 3. Create double-entry bookkeeping journal entries
      // Debit Cash/Bank (receipt of funds)
      const debitEntry = new AccountingEntry({
        date: targetPaymentDate,
        voucherNo,
        account: paymentMode === 'Cash' ? 'Cash Account' : 'Bank Account',
        debit: numericAmount,
        credit: 0,
        referenceId: savedPayment._id,
      });
      await debitEntry.save(session ? { session } : undefined);

      // Credit Loan Receivable (reduction of loan asset)
      if (principalComponent > 0) {
        const creditPrincipalEntry = new AccountingEntry({
          date: targetPaymentDate,
          voucherNo,
          account: 'Loan Receivable Account',
          debit: 0,
          credit: Math.round(principalComponent * 100) / 100,
          referenceId: savedPayment._id,
        });
        await creditPrincipalEntry.save(session ? { session } : undefined);
      }

      // Credit Interest Income (interest revenue)
      if (interestComponent > 0) {
        const creditInterestEntry = new AccountingEntry({
          date: targetPaymentDate,
          voucherNo,
          account: 'Interest Income Account',
          debit: 0,
          credit: Math.round(interestComponent * 100) / 100,
          referenceId: savedPayment._id,
        });
        await creditInterestEntry.save(session ? { session } : undefined);
      }

      // 4. Check if loan is now fully paid (ensuring both principal and interest are cleared)
      const updatedPriorPayments = [...priorPayments, savedPayment];
      const finalMetrics = calculateLoanMetrics(loan, updatedPriorPayments, targetPaymentDate);
      
      // Strict rule check: loan CANNOT be closed while any accrued interest remains unpaid
      if (finalMetrics.balancePrincipal <= 0.01 && finalMetrics.unpaidInterest <= 0.01) {
        loan.status = 'Closed';
        await loan.save(session ? { session } : undefined);
      }

      return { savedPayment, finalMetrics };
    });

    res.status(201).json({
      payment: transactionResult.savedPayment,
      message: 'Repayment received and accounting double entries generated.',
      metrics: transactionResult.finalMetrics,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Retrieve payments for a single loan
export const getPaymentsForLoan = async (req, res) => {
  try {
    const payments = await Payment.find({ loanId: req.params.loanId }).sort({ paymentDate: 1 });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
