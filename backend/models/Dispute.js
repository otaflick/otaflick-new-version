import mongoose from 'mongoose';

const disputeSchema = new mongoose.Schema(
  {
    transactionRef: { type: String, required: true, index: true },
    milestoneIndex: { type: Number, default: null },
    openedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    openedByName: String,
    reason: { type: String, required: true },
    description: { type: String, required: true },
    evidence: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['OPENED', 'EVIDENCE_COLLECTION', 'UNDER_REVIEW', 'RESOLVED', 'ONLINE_COURT'],
      default: 'OPENED',
    },
    responses: [
      {
        by: mongoose.Schema.Types.ObjectId,
        byName: String,
        message: String,
        evidence: [String],
        at: { type: Date, default: Date.now },
      },
    ],
    // Admin postings on the dispute thread — evidence requests, questions and
    // the final decision. Shown to both parties alongside party responses.
    adminMessages: [
      {
        by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        byName: String,
        kind: { type: String, enum: ['EVIDENCE_REQUEST', 'QUESTION', 'DECISION'] },
        message: String,
        at: { type: Date, default: Date.now },
      },
    ],
    // Online court escalation — a party that disagrees with the admin's final
    // decision can escalate; both parties owe a court fee.
    court: {
      appealedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      appealedByName: String,
      message: String,
      feePerParty: Number,
      feesPaid: [{ party: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, at: Date, reference: String }],
      escalatedAt: Date,
    },
    resolution: {
      type: { type: String, enum: ['RELEASE', 'PARTIAL_RELEASE', 'REFUND', 'REQUEST_MORE_EVIDENCE'] },
      amount: Number,
      reason: String,
      by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      at: Date,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Dispute', disputeSchema);
