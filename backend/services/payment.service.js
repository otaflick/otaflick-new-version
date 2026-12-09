import 'dotenv/config';
import crypto from 'crypto';
import Payment from '../models/Payment.js';
import Transaction from '../models/Transaction.js';
import { assertTransition, TRANSACTION_TRANSITIONS, MILESTONE_TRANSITIONS } from './stateMachine.service.js';
import { recordLedger, logActivity } from './record.service.js';
import Settings from '../models/Settings.js';

// Builds a readable string from an arbitrary provider error payload so we
// never surface "[object Object]" — instead we mirror exactly what the
// provider's API responded with.
function readable(data) {
  if (data == null) return 'empty response';
  if (typeof data === 'string') return data || 'empty response';
  if (typeof data === 'object') {
    const msg = data.message ?? data.error ?? data.errors ?? data.response_description ?? data;
    if (typeof msg === 'string') return msg;
    try { return JSON.stringify(msg); } catch { return String(msg); }
  }
  return String(data);
}

class PaystackProvider {
  constructor() {
    this.name = 'paystack';
    this.secretKey = process.env.PAYSTACK_SECRET_KEY || '';
    this.baseUrl = 'https://api.paystack.co';
  }

  async initializePayment({ reference, amount, currency, email }) {
    if (!this.secretKey) throw Object.assign(new Error('Paystack secret key not configured'), { status: 500 });
    const res = await fetch(`${this.baseUrl}/transaction/initialize`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.secretKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        amount: Math.round(amount * 100),
        reference,
        currency: currency || 'NGN',
        callback_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/payment/callback`
      }),
    });
    const data = await res.json();
    if (!data.status) throw Object.assign(new Error(data.message || 'Paystack init failed'), { status: 400 });
    return {
      provider: this.name,
      reference,
      checkoutUrl: data.data.authorization_url,
      providerRef: data.data.reference
    };
  }

  async verifyPayment(reference) {
    if (!this.secretKey) throw Object.assign(new Error('Paystack secret key not configured'), { status: 500 });
    const res = await fetch(`${this.baseUrl}/transaction/verify/${reference}`, {
      headers: { Authorization: `Bearer ${this.secretKey}` }
    });
    const data = await res.json();
    if (!data.status) throw Object.assign(new Error(data.message || 'Verification failed'), { status: 400 });
    return {
      status: data.data.status === 'success' ? 'SUCCESSFUL' : 'FAILED',
      amount: data.data.amount / 100,
      providerRef: data.data.reference,
      paidAt: data.data.paid_at
    };
  }

  verifyWebhookSignature(rawBody, signature) {
    const hash = crypto.createHmac('sha512', this.secretKey).update(rawBody).digest('hex');
    try {
      return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(signature || '', 'utf8'));
    } catch {
      return false;
    }
  }

  buildWebhook(payload) {
    const raw = JSON.stringify(payload);
    return {
      raw,
      signature: crypto.createHmac('sha512', this.secretKey).update(raw).digest('hex')
    };
  }

  async listBanks() {
    const res = await fetch(`${this.baseUrl}/bank?currency=NGN`, {
      headers: { Authorization: `Bearer ${this.secretKey}` }
    });
    const data = await res.json();
    if (!data.status) throw Object.assign(new Error(data.message || 'Could not list banks'), { status: 502 });
    return data.data.map((b) => ({ name: b.name, code: b.code }));
  }

  async resolveAccountNumber(accountNumber, bankCode) {
    const res = await fetch(
      `${this.baseUrl}/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`,
      { headers: { Authorization: `Bearer ${this.secretKey}` } }
    );
    const data = await res.json();
    if (!data.status) throw Object.assign(new Error(data.message || 'Account verification failed'), { status: 400 });
    return { account_name: data.data.account_name, bank_name: data.data.bank_name };
  }

  async createTransferRecipient({ type, name, accountNumber, bankCode, email }) {
    const res = await fetch(`${this.baseUrl}/transferrecipient`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.secretKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type,
        name,
        account_number: accountNumber,
        bank_code: bankCode,
        email,
        currency: 'NGN'
      }),
    });
    const data = await res.json();
    if (!data.status) throw Object.assign(new Error(data.message || 'Could not create payout recipient'), { status: 400 });
    return { recipient_code: data.data.recipient_code, details: data.data.details };
  }

  async requestPayout({ reference, amount, currency, recipient }) {
    if (!recipient) throw Object.assign(new Error('Seller has no verified payout account — payouts require a verified bank account'), { status: 400 });
    const res = await fetch(`${this.baseUrl}/transfer`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.secretKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: 'balance',
        amount: Math.round(amount * 100),
        recipient,
        reason: `Otaflick payout ${reference}`,
        reference,
        currency: currency || 'NGN'
      }),
    });
    const data = await res.json();
    if (!data.status) throw Object.assign(new Error(data.message || 'Payout transfer failed'), { status: 502 });
    return {
      payoutReference: reference,
      transferCode: data.data.transfer_code,
      provider: this.name,
      status: 'PENDING'
    };
  }

  async confirmPayout(payoutReference) {
    try {
      const res = await fetch(`${this.baseUrl}/transfer/verify/${encodeURIComponent(payoutReference)}`, {
        headers: { Authorization: `Bearer ${this.secretKey}` }
      });
      const data = await res.json();
      if (data.status && ['success', 'ongoing'].includes(data.data?.status)) {
        return { payoutReference, status: 'CONFIRMED' };
      }
      return { payoutReference, status: 'PENDING' };
    } catch {
      return { payoutReference, status: 'PENDING' };
    }
  }
}

class MockProvider {
  constructor() {
    this.name = 'mock';
    this.secret = process.env.PAYMENT_SECRET || 'mock_webhook_secret';
  }

  async initializePayment({ reference, amount, currency, email }) {
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    return {
      provider: this.name,
      reference,
      checkoutUrl: `${clientUrl}/mock-pay/${reference}`
    };
  }

  async verifyPayment(reference) {
    const payment = await Payment.findOne({ reference }).lean();
    return {
      status: payment?.status === 'SUCCESSFUL' ? 'SUCCESSFUL' : 'PENDING',
      amount: payment?.amount || 0
    };
  }

  async requestPayout({ reference, amount, currency }) {
    return {
      payoutReference: `PO-${reference}`,
      provider: this.name,
      status: 'PENDING'
    };
  }

  async confirmPayout(payoutReference) {
    return { payoutReference, status: 'CONFIRMED' };
  }

  verifyWebhookSignature(rawBody, signature) {
    const hash = crypto.createHmac('sha512', this.secret).update(rawBody).digest('hex');
    try {
      return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(signature || '', 'utf8'));
    } catch {
      return false;
    }
  }

  buildWebhook(payload) {
    const raw = JSON.stringify(payload);
    return {
      raw,
      signature: crypto.createHmac('sha512', this.secret).update(raw).digest('hex')
    };
  }
}

const providerInstances = {
  mock: null,
  paystack: null,
};

function getProviderInstance(name) {
  if (!providerInstances[name]) {
    switch (name) {
      case 'mock':
        providerInstances[name] = new MockProvider();
        break;
      case 'paystack':
        providerInstances[name] = new PaystackProvider();
        break;
      default:
        throw new Error(`Unknown provider: ${name}`);
    }
  }
  return providerInstances[name];
}

export async function getPaymentService(preferred) {
  const settings = await Settings.getGlobal();
  const name = preferred || process.env.PAYMENT_PROVIDER || settings.activePaymentProvider || 'paystack';
  const provider = getProviderInstance(name);
  if (!provider) throw Object.assign(new Error(`Unknown payment provider: ${name}`), { status: 500 });
  return provider;
}

export async function processWebhook(payload, signature, rawBody) {
  const provider = await getPaymentService();
  if (!provider.verifyWebhookSignature(rawBody, signature)) {
    throw Object.assign(new Error('Invalid webhook signature'), { status: 401 });
  }
  const reference = payload.reference || payload.data?.reference;
  if (!reference) return { received: true, ignored: true };

  const payment = await Payment.findOne({ reference });
  if (!payment) throw Object.assign(new Error('Unknown payment reference'), { status: 404 });

  const eventId = payload.eventId || payload.event || reference;
  if (payment.providerEventIds.includes(eventId)) return { received: true, duplicate: true };

  const verification = await provider.verifyPayment(reference);
  if (verification.status !== 'SUCCESSFUL') {
    payment.status = 'FAILED';
    await payment.save();
    return { received: true, ignored: true, reason: 'Payment not confirmed by provider' };
  }

  payment.providerEventIds.push(eventId);
  if (payment.status === 'SUCCESSFUL') {
    await payment.save();
    return { received: true, duplicate: true };
  }

  payment.status = 'SUCCESSFUL';
  payment.paidAt = verification.paidAt ? new Date(verification.paidAt) : new Date();
  await payment.save();

  await fundTransactionFromPayment(payment);
  return { received: true };
}

export async function fundTransactionFromPayment(payment) {
  const tx = await Transaction.findOne({ ref: payment.transactionRef });
  if (!tx) throw Object.assign(new Error('Transaction not found for payment'), { status: 404 });

  if (['FUNDED', 'IN_PROGRESS', 'SUBMITTED', 'INSPECTION', 'RELEASE_PENDING', 'RELEASED'].includes(tx.status)) {
    return tx;
  }
  assertTransition(TRANSACTION_TRANSITIONS, tx.status, 'FUNDED');

  tx.status = 'FUNDED';
  tx.funding = {
    provider: payment.provider,
    reference: payment.reference,
    paidAt: payment.paidAt || new Date()
  };
  for (const m of tx.milestones) {
    if (m.status === 'AWAITING_FUNDING' || m.status === 'PENDING') {
      assertTransition(MILESTONE_TRANSITIONS, m.status, 'FUNDED');
      m.status = 'FUNDED';
      m.fundedAt = new Date();
    }
  }
  await tx.save();

  await recordLedger({
    transactionRef: tx.ref,
    type: 'FUNDING',
    amount: payment.amount,
    currency: payment.currency,
    direction: 'CREDIT',
    reference: payment.reference,
    relatedPayment: payment.reference,
  });
  await recordLedger({
    transactionRef: tx.ref,
    type: 'PLATFORM_FEE',
    amount: tx.platformFee,
    currency: tx.currency,
    direction: 'DEBIT',
    reference: payment.reference,
    relatedPayment: payment.reference,
    meta: { percent: tx.platformFeePercent },
  });
  await logActivity({
    transactionRef: tx.ref,
    type: 'ESCROW_FUNDED',
    message: `Payment verified via ${payment.provider} — escrow funded (${tx.currency} ${payment.amount.toLocaleString()})`,
  });

  // Debit the buyer's wallet for the total amount due (escrow funding).
  const buyerParty = tx.parties.find((p) => p.role === 'buyer');
  if (buyerParty?.user) {
    const { debitWallet } = await import('./wallet.service.js');
    const totalDue = tx.totalAmount + tx.platformFee;
    const balance = await debitWallet(buyerParty.user, totalDue, {
      reference: payment.reference,
      description: `Payment for transaction ${tx.ref} — ${tx.title}`,
    });
    await logActivity({
      transactionRef: tx.ref,
      type: 'WALLET_DEBIT',
      message: `Buyer wallet debited ₦${totalDue.toLocaleString()} for funding (balance: ₦${balance.toLocaleString()})`,
      meta: { walletBalance: balance },
    });
  }

  return tx;
}