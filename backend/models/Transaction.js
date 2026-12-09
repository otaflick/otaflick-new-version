import mongoose from 'mongoose';

const milestoneSchema = new mongoose.Schema(
  {
    index: Number,
    name: { type: String, required: true },
    description: String,
    amount: { type: Number, required: true, min: 0 },
    dueDate: Date,
    status: {
      type: String,
      enum: [
        'PENDING', 'AWAITING_FUNDING', 'FUNDED', 'IN_PROGRESS', 'SUBMITTED',
        'INSPECTION', 'APPROVED', 'RELEASE_PENDING', 'RELEASED',
        'DISPUTED', 'UNDER_REVIEW', 'REFUNDED', 'CANCELLED',
      ],
      default: 'AWAITING_FUNDING',
    },
    submission: {
      message: String,
      links: [String],
      files: [String],
      submittedAt: Date,
    },
    fundedAt: Date,
    releasedAt: Date,
    approvals: [{ by: mongoose.Schema.Types.ObjectId, at: Date }],
  },
  { _id: true }
);

const partySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    role: { type: String, enum: ['buyer', 'seller'], required: true },
    name: String,
    email: String,
    phone: String,
    hasAccount: { type: Boolean, default: false },
    accepted: { type: Boolean, default: false },
    declineReason: String,
  },
  { _id: false }
);

const transactionSchema = new mongoose.Schema(
  {
    ref: { type: String, unique: true, required: true },
    creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['product', 'service'], required: true },
    title: { type: String, required: true, trim: true },
    description: String,
    currency: { type: String, default: 'NGN' },
    totalAmount: { type: Number, required: true, min: 0 },
    platformFee: { type: Number, default: 0 },
    platformFeePercent: { type: Number, default: 0 },
    status: {
      type: String,
      enum: [
        'DRAFT', 'INVITED', 'DECLINED', 'ACCEPTED', 'AWAITING_FUNDING',
        'FUNDED', 'IN_PROGRESS', 'SUBMITTED', 'INSPECTION', 'APPROVED',
        'RELEASE_PENDING', 'RELEASED', 'DISPUTED', 'UNDER_REVIEW',
        'RESOLUTION', 'PARTIALLY_RELEASED', 'REFUNDED', 'CANCELLED',
      ],
      default: 'DRAFT',
    },
    parties: { type: [partySchema], required: true },
    milestones: { type: [milestoneSchema], default: [] },
    inspectionHours: { type: Number, default: 48 },
    deadline: Date,
    acceptanceCriteria: String,
    funding: {
      provider: String,
      reference: String,
      paidAt: Date,
    },
  },
  { timestamps: true }
);

transactionSchema.index({ 'parties.user': 1, status: 1, createdAt: -1 });
transactionSchema.index({ status: 1, createdAt: -1 });

transactionSchema.methods.partyFor = function (userId) {
  return this.parties.find(
    (p) => p.user && String(p.user) === String(userId)
  );
};

transactionSchema.methods.buyer = function () {
  return this.parties.find((p) => p.role === 'buyer');
};

transactionSchema.methods.seller = function () {
  return this.parties.find((p) => p.role === 'seller');
};

export default mongoose.model('Transaction', transactionSchema);
