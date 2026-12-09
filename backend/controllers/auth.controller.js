import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { httpError, genUniqueReferralCode } from '../utils/helpers.js';
import { getWalletBalance } from '../services/wallet.service.js';

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET || 'dev-secret', {
    expiresIn: '7d',
  });
}

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, phone, password, referralCode } = req.body;
  if (!name || !email || !password) throw httpError(400, 'Name, email and password are required');
  if (password.length < 8) throw httpError(400, 'Password must be at least 8 characters');
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw httpError(409, 'An account with this email already exists');
  const passwordHash = await bcrypt.hash(password, 12);

  // Validate referral code if provided — codes belong to normal users.
  let referredBy = null;
  let codeUsed = null;
  if (referralCode && String(referralCode).trim()) {
    const code = String(referralCode).trim().toUpperCase();
    const referrer = await User.findOne({ referralCode: code });
    if (referrer) {
      referredBy = referrer._id;
      codeUsed = referrer.referralCode;
    }
    // Invalid codes are silently ignored (user can still register)
  }

  const user = await User.create({
    name, email: email.toLowerCase(), phone, passwordHash,
    referredBy, referralCodeUsed: codeUsed,
    referralCode: await genUniqueReferralCode(User),
  });
  // Create wallet entry for the new user (initial 0 balance — wallet history starts here)
  try {
    const { default: WalletEntry } = await import('../models/WalletEntry.js');
    await WalletEntry.create({ user: user._id, type: 'INIT', amount: 0, balanceAfter: 0, reference: 'WALLET-INIT', description: 'Wallet created' });
  } catch {}
  // Send welcome email
  try {
    const { notifyWelcome } = await import('../services/email.service.js');
    notifyWelcome({ to: user.email, name: user.name }).catch(() => {});
  } catch {}
  const walletBalance = await getWalletBalance(user._id);
  res.status(201).json({ token: signToken(user), user: { ...user.toSafeJSON(), walletBalance } });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase() });
  if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
    throw httpError(401, 'Invalid email or password');
  }
  const walletBalance = await getWalletBalance(user._id);
  res.json({ token: signToken(user), user: { ...user.toSafeJSON(), walletBalance } });
}

// GET /api/auth/me
export async function me(req, res) {
  const walletBalance = await getWalletBalance(req.user._id);
  // Backfill a referral code for accounts created before codes existed.
  if (!req.user.referralCode) {
    req.user.referralCode = await genUniqueReferralCode(User);
    await req.user.save();
  }
  res.json({ user: { ...req.user.toSafeJSON(), walletBalance } });
}
