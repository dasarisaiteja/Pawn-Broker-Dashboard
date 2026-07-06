import mongoose from 'mongoose';

const accountingEntrySchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: true,
    },
    voucherNo: {
      type: String,
      required: true,
    },
    account: {
      type: String,
      required: true,
      trim: true,
    },
    debit: {
      type: Number,
      default: 0,
      min: 0,
    },
    credit: {
      type: Number,
      default: 0,
      min: 0,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for Day Book queries
accountingEntrySchema.index({ date: 1, voucherNo: 1 });

const AccountingEntry = mongoose.model('AccountingEntry', accountingEntrySchema);
export default AccountingEntry;
