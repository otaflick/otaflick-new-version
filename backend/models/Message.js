import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    transactionRef: { type: String, required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    senderName: String,
    body: { type: String, required: true },
    attachments: { type: [String], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export default mongoose.model('Message', messageSchema);
