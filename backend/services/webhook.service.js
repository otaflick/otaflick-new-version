import Payment from '../models/Payment.js';
import Transaction from '../models/Transaction.js';
import { assertTransition, TRANSACTION_TRANSITIONS, MILESTONE_TRANSITIONS } from './stateMachine.service.js';
import { recordLedger, logActivity } from './record.service.js';
import { getPaymentService } from './payment.service.js';
import { notifyTransactionFunded } from './email.service.js';

export async function processWebhook(payload, signature, rawBody) {
  const provider = await getPaymentService();
  if (!provider.verifyWebhookSignature(rawBody, signature)) {
    throw Object.assign(new Error('Invalid webhook signature'), { status: 401 });
  }
  // Supported events: generic "payment.success", Paystack "charge.success".
  const supportedEvents = ['payment.success', 'charge.success'];
  if (!supportedEvents.includes(payload.event)) {
    return { received: true, ignored: true };
  }

  // Paystack/mock send reference; keep payment_id fallback for safety.
  const reference = payload.reference || payload.data?.reference || payload.payment_id;
  const payment = await Payment.findOne({
    $or: [{ reference }, { providerRef: reference }],
  });
  if (!payment) throw Object.assign(new Error('Unknown payment reference'), { status: 404 });

  const eventId = payload.eventId || payload.data?.id || reference;
  if (payment.providerEventIds.includes(String(eventId))) {
    return { received: true, duplicate: true };
  }
  payment.providerEventIds.push(String(eventId));

  if (payment.status === 'SUCCESSFUL') {
    await payment.save();
    return { received: true, duplicate: true };
  }

  await markPaymentSuccessful(payment);
  return { received: true };
}

// Shared transition: payment SUCCESSFUL → fund transaction or complete
// subscription. Used by both the provider webhook and the server-side
// verification endpoint (which makes payments work even when the provider
// cannot reach our webhook — e.g. localhost development).
export async function markPaymentSuccessful(payment) {
  if (payment.status !== 'SUCCESSFUL') {
    payment.status = 'SUCCESSFUL';
    payment.paidAt = new Date();
    await payment.save();
  }

  // Subscription payments (PRO plan upgrade) complete the plan upgrade
  // instead of funding a transaction.
  if (payment.purpose === 'subscription' || String(payment.reference).startsWith('SUB-')) {
    return { completed: 'subscription', user: await completeSubscriptionUpgrade(payment) };
  }
  const tx = await fundTransactionFromPayment(payment);
  return { completed: 'transaction', transaction: tx };
}

// Server-side verification fallback: asks the provider for the payment
// status and, if paid, processes it exactly like a verified webhook.
// Idempotent — safe to call repeatedly (e.g. the return page polling).
export async function verifyAndProcessPayment(reference) {
  const provider = await getPaymentService();
  const payment = await Payment.findOne({
    $or: [{ reference }, { providerRef: reference }],
  });
  if (!payment) throw Object.assign(new Error('Unknown payment reference'), { status: 404 });

  if (payment.status === 'SUCCESSFUL') {
    return { status: 'SUCCESSFUL', alreadyProcessed: true, payment };
  }

  const verification = await provider.verifyPayment(payment.providerRef || payment.reference);
  if (verification.status !== 'SUCCESSFUL') {
    return { status: verification.status || 'PENDING', payment };
  }

  const eventId = `verify_${payment.reference}_${verification.providerRef || ''}`;
  if (!payment.providerEventIds.includes(eventId)) {
    payment.providerEventIds.push(eventId);
  }
  const result = await markPaymentSuccessful(payment);
  return { status: 'SUCCESSFUL', ...result, payment };
}

// Marks the user PRO after the subscription payment has been verified
// backend-side via the provider webhook. Extends subscriptionExpiry by the
// purchased tier (payment.subscriptionMonths). When the payment carried a
// referral code, the referrer earns referralCommissionPercent of the amount —
// but only on the user's FIRST subscription payment (idempotent — guarded by
// the user already being PRO and by prior successful subscription payments).
export async function completeSubscriptionUpgrade(payment) {
  const User = (await import('../models/User.js')).default;
  const user = await User.findById(payment.user);
  if (!user) throw Object.assign(new Error('User not found for subscription payment'), { status: 404 });
  if (user.plan === 'pro') return user; // idempotent

  const months = payment.subscriptionMonths || 12;
  const base = user.subscriptionExpiry && user.subscriptionExpiry > new Date()
    ? user.subscriptionExpiry
    : new Date();
  const expiry = new Date(base);
  expiry.setMonth(expiry.getMonth() + months);
  user.plan = 'pro';
  user.subscriptionStatus = 'active';
  user.subscriptionStart = user.subscriptionStart || new Date();
  user.subscriptionExpiry = expiry;
  await user.save();

  if (payment.referralCode) {
    try {
      const Referral = (await import('../models/Referral.js')).default;
      const Settings = (await import('../models/Settings.js')).default;

      // Commission is earned once — on the referred user's first subscription.
      const priorSubscriptions = await Payment.countDocuments({
        user: user._id,
        purpose: 'subscription',
        status: 'SUCCESSFUL',
        _id: { $ne: payment._id },
      });
      if (priorSubscriptions === 0) {
        const referrer = await User.findOne({ referralCode: payment.referralCode });
        if (referrer && !referrer._id.equals(user._id)) {
          const settings = await Settings.getGlobal();
          const percent = settings.referralCommissionPercent ?? 40;
          const commission = Math.round((payment.amount * percent) / 100);
          if (commission > 0) {
            const { creditWallet } = await import('./wallet.service.js');
            await creditWallet(referrer._id, commission, {
              reference: payment.reference,
              description: `Referral reward — ${user.name} subscribed to PRO`,
            });
            referrer.totalReferrals = (referrer.totalReferrals || 0) + 1;
            referrer.referralEarnings = (referrer.referralEarnings || 0) + commission;
            await referrer.save();
            await Referral.create({
              referrer: referrer._id,
              code: referrer.referralCode,
              user: user._id,
              paymentReference: payment.reference,
              plan: payment.subscriptionMonths ? `${payment.subscriptionMonths}mo` : undefined,
              amountPaid: payment.amount,
              commission,
            });
          }
        }
      }
    } catch (err) {
      // Referral recording must never block a completed upgrade.
      console.error('[referral] Failed to record referral commission:', err.message);
    }
  }
  return user;
}

export async function fundTransactionFromPayment(payment) {
  const tx = await Transaction.findOne({ ref: payment.transactionRef });
  if (!tx) throw Object.assign(new Error('Transaction not found for payment'), { status: 404 });

  if (['FUNDED', 'IN_PROGRESS', 'SUBMITTED', 'INSPECTION', 'RELEASE_PENDING', 'RELEASED'].includes(tx.status)) {
    return tx;
  }
  assertTransition(TRANSACTION_TRANSITIONS, tx.status, 'FUNDED');

  tx.status = 'FUNDED';
  tx.funding = { provider: payment.provider, reference: payment.reference, paidAt: payment.paidAt || new Date() };
  for (const m of tx.milestones) {
    if (m.status === 'AWAITING_FUNDING' || m.status === 'PENDING') {
      assertTransition(MILESTONE_TRANSITIONS, m.status, 'FUNDED');
      m.status = 'FUNDED';
      m.fundedAt = new Date();
    }
  }
  await tx.save();

  await recordLedger({
    transactionRef: tx.ref, type: 'FUNDING', amount: payment.amount, currency: payment.currency,
    direction: 'CREDIT', reference: payment.reference, relatedPayment: payment.reference,
  });
  await recordLedger({
    transactionRef: tx.ref, type: 'PLATFORM_FEE', amount: tx.platformFee, currency: tx.currency,
    direction: 'DEBIT', reference: payment.reference, relatedPayment: payment.reference,
    meta: { percent: tx.platformFeePercent },
  });
  await logActivity({
    transactionRef: tx.ref, type: 'ESCROW_FUNDED',
    message: `Payment verified — escrow funded (${tx.currency} ${payment.amount.toLocaleString()})`,
  });

  // Email seller that escrow has been funded
  const seller = tx.parties.find(p => p.role === 'seller');
  if (seller?.email) {
    notifyTransactionFunded({ to: seller.email, ref: tx.ref, title: tx.title, amount: tx.totalAmount }).catch(() => {});
  }
  return tx;
}
