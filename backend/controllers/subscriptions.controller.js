import User from '../models/User.js';
import Payment from '../models/Payment.js';
import { httpError } from '../utils/helpers.js';
import crypto from 'crypto';
import { getPaymentService } from '../services/payment.service.js';
import { getSettings } from '../services/fee.service.js';
import { markPaymentSuccessful } from '../services/webhook.service.js';
import { notifyVerifyEmail, notifyVerifyPhone } from '../services/email.service.js';

// PRO subscription tiers: duration → { settings price key, months }.
const TIERS = {
  '1month': { key: 'proPrice1Month', months: 1 },
  '1m': { key: 'proPrice1Month', months: 1 },
  'month': { key: 'proPrice1Month', months: 1 },
  '6months': { key: 'proPrice6Months', months: 6 },
  '6m': { key: 'proPrice6Months', months: 6 },
  '12months': { key: 'proPrice12Months', months: 12 },
  '12m': { key: 'proPrice12Months', months: 12 },
  'year': { key: 'proPrice12Months', months: 12 },
  'yearly': { key: 'proPrice12Months', months: 12 },
};

function resolveTier(input) {
  const key = String(input || '1month').trim().toLowerCase();
  return TIERS[key] || null;
}

// POST /api/subscriptions/upgrade
// PRO is sold in tiers (1 / 6 / 12 months) at the settings-configured prices.
// An optional referral code (or the one captured at registration) is recorded
// on the payment; the referrer is credited 40% after verification — see
// webhook.service.completeSubscriptionUpgrade.
export async function upgradePlan(req, res) {
  const user = await User.findById(req.user._id);
  if (!user) throw httpError(404, 'User not found');
  if (user.plan === 'pro') throw httpError(400, 'You are already on the PRO plan');

  const tier = resolveTier(req.body.duration || req.body.plan);
  if (!tier) throw httpError(400, 'Choose a plan: 1month, 6months or 12months');

  const settings = await getSettings();
  const amount = settings[tier.key];
  let referralCode = '';
  const code = String(req.body.referralCode || '').trim().toUpperCase();

  // Use code from registration if user was referred, unless they provide a different one
  if (!code && user.referralCodeUsed) {
    const referrer = await User.findOne({ referralCode: user.referralCodeUsed });
    if (referrer && !referrer._id.equals(user._id)) {
      referralCode = referrer.referralCode;
    }
  } else if (code) {
    if (code === user.referralCode) throw httpError(400, 'You cannot use your own referral code');
    const referrer = await User.findOne({ referralCode: code });
    if (!referrer) throw httpError(400, 'Invalid referral code');
    if (referrer._id.equals(user._id)) throw httpError(400, 'You cannot use your own referral code');
    referralCode = referrer.referralCode;
  }

  const provider = await getPaymentService();
  const reference = `SUB-${user._id}-${Date.now()}`;

  // Record the payment intent so the provider webhook can verify and
  // complete the upgrade backend-side (never trust the client).
  await Payment.create({
    reference,
    purpose: 'subscription',
    user: user._id,
    amount,
    currency: settings.currency,
    provider: provider.name,
    referralCode,
    subscriptionMonths: tier.months,
  });

  const result = await provider.initializePayment({
    reference,
    amount,
    currency: settings.currency,
    email: user.email,
  });

  res.json({
    checkoutUrl: result.checkoutUrl,
    reference,
    provider: result.provider,
    amount,
    currency: settings.currency,
    referralCode,
    months: tier.months,
  });
}

// POST /api/subscriptions/confirm-upgrade
export async function confirmUpgrade(req, res) {
  const user = await User.findById(req.user._id);
  if (!user) throw httpError(404, 'User not found');
  if (user.plan === 'pro') throw httpError(400, 'You are already on the PRO plan');

  const { reference } = req.body;
  if (!reference) throw httpError(400, 'Payment reference is required');

  const payment = await Payment.findOne({ reference });
  if (!payment) throw httpError(404, 'Payment not found');

  const provider = await getPaymentService();
  const verification = await provider.verifyPayment(payment.providerRef || payment.reference);

  if (verification.status !== 'SUCCESSFUL') {
    throw httpError(400, 'Payment not confirmed. Please try again.');
  }

  // Completes the upgrade (and referral commission) exactly like the webhook.
  await markPaymentSuccessful(payment);

  const updated = await User.findById(req.user._id);
  res.json({ user: updated.toSafeJSON(), message: 'Upgraded to PRO successfully!' });
}

// POST /api/subscriptions/verify-email
export async function requestEmailVerification(req, res) {
  const user = await User.findById(req.user._id);
  if (!user) throw httpError(404, 'User not found');
  if (user.emailVerified) throw httpError(400, 'Email already verified');
  user.emailVerificationToken = crypto.randomBytes(32).toString('hex');
  await user.save();
  // Send the verification email through Mailtrap (fire-and-forget).
  notifyVerifyEmail({ to: user.email, token: user.emailVerificationToken }).catch(() => {});
  res.json({ message: 'Verification email sent', token: user.emailVerificationToken });
}

// GET /api/subscriptions/verify-email/:token
export async function verifyEmail(req, res) {
  const user = await User.findOne({ emailVerificationToken: req.params.token });
  if (!user) throw httpError(400, 'Invalid or expired verification token');
  user.emailVerified = true;
  user.emailVerificationToken = undefined;
  await user.save();
  res.json({ user: user.toSafeJSON(), message: 'Email verified successfully!' });
}

// POST /api/subscriptions/verify-phone
export async function requestPhoneVerification(req, res) {
  const user = await User.findById(req.user._id);
  if (!user) throw httpError(404, 'User not found');
  if (!user.phone) throw httpError(400, 'Please add a phone number first');
  if (user.phoneVerified) throw httpError(400, 'Phone already verified');
  user.phoneVerificationCode = String(Math.floor(100000 + Math.random() * 900000));
  await user.save();
  // Deliver the code by email via Mailtrap (SMS provider can be added later).
  notifyVerifyPhone({ to: user.email, code: user.phoneVerificationCode }).catch(() => {});
  res.json({ message: 'Verification code sent', code: user.phoneVerificationCode });
}

// POST /api/subscriptions/verify-phone/confirm
export async function verifyPhone(req, res) {
  const user = await User.findById(req.user._id);
  if (!user) throw httpError(404, 'User not found');
  if (user.phoneVerified) throw httpError(400, 'Phone already verified');
  if (!req.body.code || req.body.code !== user.phoneVerificationCode) throw httpError(400, 'Invalid verification code');
  user.phoneVerified = true;
  user.phoneVerificationCode = undefined;
  await user.save();
  res.json({ user: user.toSafeJSON(), message: 'Phone verified successfully!' });
}

// POST /api/subscriptions/verify-identity
export async function requestIdentityVerification(req, res) {
  const user = await User.findById(req.user._id);
  if (!user) throw httpError(404, 'User not found');
  if (user.identityVerified) throw httpError(400, 'Identity already verified');
  const { idType, idNumber } = req.body;
  if (!idType || !idNumber) throw httpError(400, 'ID type and number are required');
  user.identityVerification = { idType, idNumber, submittedAt: new Date(), status: 'pending' };
  user.identityVerified = true;
  await user.save();
  res.json({ user: user.toSafeJSON(), message: 'Identity verified successfully!' });
}
