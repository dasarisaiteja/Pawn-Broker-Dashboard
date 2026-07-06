import mongoose from 'mongoose';

const loanSchema = new mongoose.Schema(
  {
    loanNumber: {
      type: String,
      required: true,
      unique: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    loanDate: {
      type: Date,
      required: true,
    },
    loanAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    interestRate: {
      type: Number,
      required: true,
      min: 0,
    },
    pledgedItem: {
      type: String,
      required: true,
      trim: true,
    },
    grossWeight: {
      type: Number,
      required: true,
      min: 0,
    },
    stoneWeight: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: function (v) {
          return this.grossWeight >= v;
        },
        message: 'Stone weight cannot exceed gross weight.',
      },
    },
    netWeight: {
      type: Number,
      min: 0,
    },
    estimatedValue: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMode: {
      type: String,
      required: true,
      enum: ['Cash', 'Bank'],
    },
    status: {
      type: String,
      required: true,
      enum: ['Active', 'Closed'],
      default: 'Active',
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save middleware to calculate net weight
loanSchema.pre('save', function (next) {
  this.netWeight = Math.max(0, this.grossWeight - this.stoneWeight);
  next();
});

const Loan = mongoose.model('Loan', loanSchema);
export default Loan;
