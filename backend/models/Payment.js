import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    reference: { type: String, unique: true, required: true },
    transactionRef: { type: String, index: true },
    purpose: { type: String, enum: ['transaction', 'subscription'], default: 'transaction' },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'NGN' },
    provider: { type: String, required: true },
    // Provider-side payment id (e.g. Paystack reference "pay_abc123")
    providerRef: { type: String, index: true },
    status: {
      type: String,
      enum: ['INITIALIZED', 'SUCCESSFUL', 'FAILED', 'REFUNDED'],
      default: 'INITIALIZED',
    },
    providerEventIds: { type: [String], default: [] },
    paidAt: Date,
    // Subscription tier in months for purpose:'subscription' payments (1, 6, 12).
    subscriptionMonths: { type: Number },
    // User referral code applied to this payment (subscription upgrades).
    referralCode: { type: String, uppercase: true, trim: true, index: true },
  },
  { timestamps: true }
);

// Hot paths: subscription history per user, payment listings by status.
paymentSchema.index({ user: 1, purpose: 1, status: 1, createdAt: -1 });
paymentSchema.index({ transactionRef: 1, purpose: 1 });

export default mongoose.model('Payment', paymentSchema);
