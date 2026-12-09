import mongoose from 'mongoose';

// Immutable wallet ledger — one row per credit/debit on a user's wallet.
// walletBalance itself lives on the User; entries provide the audit trail.
const walletEntrySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['INIT', 'CREDIT', 'DEBIT'], required: true },
    amount: { type: Number, required: true, min: 0 },
    balanceAfter: { type: Number, required: true },
    reference: String,
    description: String,
    // Set when an admin moved the money (payout, court fee collection…).
    byAdmin: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

walletEntrySchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('WalletEntry', walletEntrySchema);