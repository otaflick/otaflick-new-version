import mongoose from 'mongoose';

// Immutable financial record. Entries are appended, never overwritten.
const ledgerEntrySchema = new mongoose.Schema(
  {
    transactionRef: { type: String, required: true, index: true },
    type: {
      type: String,
      enum: ['FUNDING', 'PLATFORM_FEE', 'PROCESSING_COST', 'RELEASE', 'PARTIAL_RELEASE', 'REFUND', 'PAYOUT'],
      required: true,
    },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'NGN' },
    direction: { type: String, enum: ['CREDIT', 'DEBIT'], required: true },
    reference: String,
    relatedPayment: String,
    status: { type: String, default: 'RECORDED' },
    meta: mongoose.Schema.Types.Mixed,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ledgerEntrySchema.index({ transactionRef: 1, type: 1 });

export default mongoose.model('LedgerEntry', ledgerEntrySchema);
