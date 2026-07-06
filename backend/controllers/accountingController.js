import AccountingEntry from '../models/AccountingEntry.js';

// Retrieve Day Book entries with date filtering
export const getDayBook = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let query = {};
    
    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        // Extend to end of the day
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }

    const entries = await AccountingEntry.find(query).sort({ date: 1, voucherNo: 1, _id: 1 });

    // Calculate totals for verification
    let totalDebit = 0;
    let totalCredit = 0;
    entries.forEach((entry) => {
      totalDebit += entry.debit;
      totalCredit += entry.credit;
    });

    res.json({
      entries,
      totalDebit: Math.round(totalDebit * 100) / 100,
      totalCredit: Math.round(totalCredit * 100) / 100,
      isBalanced: Math.abs(totalDebit - totalCredit) < 0.05,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
