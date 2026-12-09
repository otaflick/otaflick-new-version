import Payment from '../models/Payment.js';
import User from '../models/User.js';
import { processWebhook, verifyAndProcessPayment } from '../services/webhook.service.js';
import { getPaymentService } from '../services/payment.service.js';
import { httpError } from '../utils/helpers.js';
import { logAudit } from '../services/record.service.js';

// POST /api/payments/webhook
// Provider webhook. Raw body is required for signature verification.
// Flow: verify signature → validate event → idempotency → update payment →
// update transaction → record events → 200.
export async function webhook(req, res) {
  let payload;
  try {
    payload = JSON.parse(req.body.toString('utf8'));
  } catch {
    throw httpError(400, 'Invalid webhook payload');
  }
  const signature =
    req.headers['x-otaflick-signature'] ||
    req.headers['x-paystack-signature'];
  const result = await processWebhook(payload, signature, req.body);
  res.json(result);
}

// POST /api/payments/mock/:reference/confirm
// DEV ONLY — simulated provider checkout confirmation for the mock provider.
// In production the real provider calls /webhook instead.
export async function mockConfirm(req, res) {
  const provider = await getPaymentService();
  if (provider.name !== 'mock') throw httpError(404, 'Not available');
  const payment = await Payment.findOne({ reference: req.params.reference });
  if (!payment) throw httpError(404, 'Payment not found');
  const payload = {
    event: 'payment.success',
    reference: payment.reference,
    eventId: `evt_mock_${payment.reference}`,
    amount: payment.amount,
  };
  const { raw, signature } = provider.buildWebhook(payload);
  const result = await processWebhook(payload, signature, raw);
  res.json(result);
}


// GET /api/payments/:reference
export async function getPayment(req, res) {
  const payment = await Payment.findOne({
    $or: [{ reference: req.params.reference }, { providerRef: req.params.reference }],
  }).lean();
  if (!payment) throw httpError(404, 'Payment not found');
  res.json({ payment });
}

// POST /api/payments/:reference/verify
// Server-side verification fallback — asks the provider for the payment
// status and processes it like a verified webhook if paid. This makes
// payments complete even when the provider cannot reach our webhook URL
// (e.g. localhost development). Idempotent.
export async function verifyPayment(req, res) {
  const payment = await Payment.findOne({
    $or: [{ reference: req.params.reference }, { providerRef: req.params.reference }],
  });
  if (!payment) throw httpError(404, 'Payment not found');
  // Only the payer (or an admin) may trigger verification.
  if (String(payment.user) !== String(req.user._id) && req.user.role !== 'admin') {
    throw httpError(403, 'You do not have access to this payment');
  }
  const result = await verifyAndProcessPayment(req.params.reference);
  res.json({
    status: result.status,
    completed: result.completed || null,
    payment: result.payment,
    transaction: result.transaction || null,
  });
}

// ---------------------------------------------------------------------------
// Payout accounts — bank accounts verified & stored via Paystack
// ---------------------------------------------------------------------------

// GET /api/payments/banks — list of supported banks (for the dropdown)
export async function listBanks(_req, res) {
  const provider = await getPaymentService();
  if (provider.name !== 'paystack') throw httpError(400, 'Bank verification requires the Paystack provider');
  const banks = await provider.listBanks();
  res.json({ banks });
}

// POST /api/payments/bank/resolve — verify an account number before saving
export async function resolveBankAccount(req, res) {
  const { accountNumber, bankCode } = req.body;
  if (!accountNumber || !bankCode) throw httpError(400, 'Account number and bank are required');
  const provider = await getPaymentService();
  if (provider.name !== 'paystack') throw httpError(400, 'Bank verification requires the Paystack provider');
  const account = await provider.resolveAccountNumber(accountNumber, bankCode);
  res.json({ account });
}

// POST /api/payments/bank-account — verify + save the user's payout account
export async function saveBankAccount(req, res) {
  const { accountNumber, bankCode, bankName } = req.body;
  if (!accountNumber || !bankCode) throw httpError(400, 'Account number and bank are required');
  const provider = await getPaymentService();
  if (provider.name !== 'paystack') throw httpError(400, 'Bank verification requires the Paystack provider');

  // 1) Verify the account exists with Paystack (returns the account name).
  const account = await provider.resolveAccountNumber(accountNumber, bankCode);
  // 2) Create a transfer recipient for payouts.
  const recipient = await provider.createTransferRecipient({
    type: 'nuban',
    name: account.account_name,
    accountNumber,
    bankCode,
    email: req.user.email,
  });

  const user = await User.findById(req.user._id);
  if (!user) throw httpError(404, 'User not found');
  user.payoutAccount = {
    bankName: bankName || account.bank_name,
    bankCode,
    accountNumber,
    accountName: account.account_name,
    recipientCode: recipient.recipient_code,
    verifiedAt: new Date(),
  };
  await user.save();
  await logAudit({
    actor: req.user._id, actorEmail: req.user.email, action: 'PAYOUT_ACCOUNT_SAVED',
    target: 'self', meta: { bankName: user.payoutAccount.bankName },
  });
  res.json({ payoutAccount: user.payoutAccount, message: 'Payout account verified and saved' });
}

// GET /api/payments/bank-account
export async function getBankAccount(req, res) {
  const user = await User.findById(req.user._id).select('payoutAccount').lean();
  res.json({ payoutAccount: user?.payoutAccount || null });
}
