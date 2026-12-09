import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    plan: { type: String, enum: ['free', 'pro'], default: 'free' },
    subscriptionStatus: { type: String, enum: ['none', 'active', 'expired'], default: 'none' },
    subscriptionStart: Date,
    subscriptionExpiry: Date,
    emailVerified: { type: Boolean, default: false },
    emailVerificationToken: String,
    phoneVerified: { type: Boolean, default: false },
    phoneVerificationCode: String,
    identityVerified: { type: Boolean, default: false },
    identityVerification: {
      idType: String,
      idNumber: String,
      submittedAt: Date,
      status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    },
    // Verified payout destination (bank account validated via Paystack)
    payoutAccount: {
      bankName: String,
      bankCode: String,
      accountNumber: String,
      accountName: String,
      recipientCode: String,
      verifiedAt: Date,
    },
    // Platform wallet — successful (released) milestones credit the seller's
    // wallet; refunds credit the buyer's wallet. Payouts to bank are processed
    // by admin and debited here.
    walletBalance: { type: Number, default: 0 },
    // Unique referral code (e.g. OTF-1A2B3C) — every user can refer others.
    // Sparse so legacy users without a code don't collide on the unique index.
    referralCode: { type: String, unique: true, sparse: true, uppercase: true, trim: true },
    // User who referred this account — tracked so the referrer earns a
    // commission when the referred user subscribes to PRO.
    referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    referralCodeUsed: { type: String, default: null },
    // Denormalized referral stats (source of truth: Referral collection).
    totalReferrals: { type: Number, default: 0 },
    referralEarnings: { type: Number, default: 0 },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    phone: this.phone,
    role: this.role,
    plan: this.plan,
    subscriptionStatus: this.subscriptionStatus,
    subscriptionExpiry: this.subscriptionExpiry,
    emailVerified: this.emailVerified,
    phoneVerified: this.phoneVerified,
    identityVerified: this.identityVerified,
    walletBalance: this.walletBalance || 0,
    referralCode: this.referralCode || null,
    totalReferrals: this.totalReferrals || 0,
    referralEarnings: this.referralEarnings || 0,
    createdAt: this.createdAt,
  };
};

export default mongoose.model('User', userSchema);
