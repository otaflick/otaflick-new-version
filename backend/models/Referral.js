import mongoose from 'mongoose';

// One referral row is recorded when a referred user's FIRST subscription
// payment succeeds. The referrer (a normal user) earns `commission`, which is
// a percentage of `amountPaid` credited to their wallet.
const referralSchema = new mongoose.Schema(
  {
    referrer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    // The user who subscribed.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    paymentReference: { type: String, index: true },
    // Subscription tier purchased, e.g. '1month' | '6months' | '12months'.
    plan: { type: String },
    amountPaid: { type: Number, default: 0 },
    commission: { type: Number, default: 0 },
  },
  { timestamps: true }
);

referralSchema.index({ referrer: 1, createdAt: -1 });
referralSchema.index({ user: 1 });

export default mongoose.model('Referral', referralSchema);
