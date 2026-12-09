import mongoose from 'mongoose';

// User wallet payout requests — processed by admin daily by 11AM.
const payoutRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['PENDING', 'PROCESSING', 'PAID', 'REJECTED'], default: 'PENDING' },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    processedAt: Date,
    note: String,
    reference: String,
  },
  { timestamps: true }
);

export default mongoose.model('PayoutRequest', payoutRequestSchema);