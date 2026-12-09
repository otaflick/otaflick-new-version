import mongoose from 'mongoose';

const activityEventSchema = new mongoose.Schema(
  {
    transactionRef: { type: String, required: true, index: true },
    type: { type: String, required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actorName: String,
    message: { type: String, required: true },
    meta: mongoose.Schema.Types.Mixed,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export default mongoose.model('ActivityEvent', activityEventSchema);
