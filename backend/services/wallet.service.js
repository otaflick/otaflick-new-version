import User from '../models/User.js';
import WalletEntry from '../models/WalletEntry.js';
import { httpError } from '../utils/helpers.js';

function round2(value) {
  return Math.round(Number(value) * 100) / 100;
}

// Credit a user's wallet (released milestones, refunds…). Returns the new balance.
export async function creditWallet(userId, amount, { reference, description } = {}) {
  const value = round2(amount);
  if (!value || value <= 0) throw httpError(400, 'Wallet credit amount must be positive');
  const user = await User.findByIdAndUpdate(userId, { $inc: { walletBalance: value } }, { new: true });
  if (!user) throw httpError(404, 'User not found for wallet credit');
  await WalletEntry.create({
    user: userId, type: 'CREDIT', amount: value,
    balanceAfter: user.walletBalance, reference, description,
  });
  return user.walletBalance;
}

// Debit a user's wallet atomically — fails when the balance is insufficient.
export async function debitWallet(userId, amount, { reference, description, adminId } = {}) {
  const value = round2(amount);
  if (!value || value <= 0) throw httpError(400, 'Wallet debit amount must be positive');
  const user = await User.findOneAndUpdate(
    { _id: userId, walletBalance: { $gte: value } },
    { $inc: { walletBalance: -value } },
    { new: true }
  );
  if (!user) {
    const exists = await User.findById(userId).select('walletBalance').lean();
    if (!exists) throw httpError(404, 'User not found for wallet debit');
    throw httpError(409, `Insufficient wallet balance — ₦${(exists.walletBalance || 0).toLocaleString('en-NG')} available`);
  }
  await WalletEntry.create({
    user: userId, type: 'DEBIT', amount: value,
    balanceAfter: user.walletBalance, reference, description, byAdmin: adminId || undefined,
  });
  return user.walletBalance;
}

// Get just the wallet balance (number).
export async function getWalletBalance(userId) {
  const user = await User.findById(userId).select('walletBalance').lean();
  return user?.walletBalance || 0;
}

// Balance + recent history for a user's wallet.
export async function getWallet(userId) {
  const user = await User.findById(userId).select('walletBalance').lean();
  if (!user) throw httpError(404, 'User not found');
  const entries = await WalletEntry.find({ user: userId }).sort({ createdAt: -1 }).limit(100).lean();
  return {
    balance: user.walletBalance || 0,
    entries: entries.map((e) => ({ ...e, id: String(e._id) })),
  };
}