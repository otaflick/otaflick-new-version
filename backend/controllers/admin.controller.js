import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import Dispute from '../models/Dispute.js';
import LedgerEntry from '../models/LedgerEntry.js';
import AuditLog from '../models/AuditLog.js';
import Settings from '../models/Settings.js';
import Referral from '../models/Referral.js';
import { httpError } from '../utils/helpers.js';
import { assertTransition, TRANSACTION_TRANSITIONS, MILESTONE_TRANSITIONS } from '../services/stateMachine.service.js';
import { recordLedger, logActivity, logAudit } from '../services/record.service.js';
import { releaseMilestone } from '../services/release.service.js';
import { notifyDisputeResolved, notifyDisputeMessage, notifyTransactionFunded, notifyPayoutReleased, notifyCourtEscalation } from '../services/email.service.js';
import { emitToUsers, emitToUser } from '../services/socket.service.js';
import PayoutRequest from '../models/PayoutRequest.js';

// GET /api/admin/overview
// Dashboard metrics — including net contribution, not just gross revenue.
export async function overview(_req, res) {
  const [transactions, users, disputes, ledger] = await Promise.all([
    Transaction.find().lean(),
    User.countDocuments(),
    Dispute.countDocuments({ status: { $ne: 'RESOLVED' } }),
    LedgerEntry.find().lean(),
  ]);

  const sum = (fn) => transactions.reduce((a, t) => a + (fn(t) ? t.totalAmount : 0), 0);
  const feeSum = transactions.reduce((a, t) => a + (t.platformFee || 0), 0);
  const ledgerSum = (type) => ledger.filter((e) => e.type === type).reduce((a, e) => a + e.amount, 0);

  const proUsers = await User.countDocuments({ plan: 'pro' });
  const activeUsers = await User.countDocuments({ role: 'user' });

  res.json({
    overview: {
      totalVolume: sum(() => true),
      platformRevenue: feeSum,
      activeProtected: transactions.filter((t) => !['RELEASED', 'REFUNDED', 'DECLINED', 'CANCELLED'].includes(t.status)).length,
      pendingFunding: sum((t) => t.status === 'AWAITING_FUNDING'),
      pendingReleases: transactions.reduce((a, t) => a + t.milestones.filter((m) => m.status === 'RELEASE_PENDING').length, 0),
      disputedAmount: sum((t) => ['DISPUTED', 'UNDER_REVIEW', 'RESOLUTION'].includes(t.status)),
      refundedAmount: ledgerSum('REFUND'),
      paymentCosts: ledgerSum('PROCESSING_COST'),
      netContribution: feeSum - ledgerSum('REFUND') - ledgerSum('PROCESSING_COST'),
      highRisk: 0, // populated by the risk engine later
      activeUsers,
      proUsers,
      openDisputes: disputes,
    },
  });
}

// GET /api/admin/transactions
export async function listTransactions(req, res) {
  const { status, q } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (q) filter.$or = [{ ref: new RegExp(q, 'i') }, { title: new RegExp(q, 'i') }, { 'parties.email': new RegExp(q, 'i') }];
  const transactions = await Transaction.find(filter).sort({ createdAt: -1 }).limit(200).lean();
  res.json({ transactions });
}

// GET /api/admin/payouts — list pending payout requests
export async function listPayouts(_req, res) {
  const payouts = await PayoutRequest.find().sort({ createdAt: -1 }).populate('user', 'name email').lean();
  res.json({ payouts });
}

// POST /api/admin/payouts/:id/process — admin marks a payout as paid (out-of-band bank transfer)
export async function processPayout(req, res) {
  const payout = await PayoutRequest.findById(req.params.id);
  if (!payout) throw httpError(404, 'Payout request not found');
  if (payout.status !== 'PENDING') throw httpError(409, `Payout already ${payout.status.toLowerCase()}`);

  // Debit the user's wallet
  const { debitWallet } = await import('../services/wallet.service.js');
  await debitWallet(payout.user, payout.amount, {
    reference: `PAYOUT-${payout._id}`,
    description: `Payout processed by admin`,
    adminId: req.user._id,
  });

  payout.status = 'PAID';
  payout.processedBy = req.user._id;
  payout.processedAt = new Date();
  payout.note = req.body.note || 'Paid via bank transfer';
  await payout.save();

  await logAudit({
    actor: req.user._id, actorEmail: req.user.email, action: 'PAYOUT_PROCESSED',
    target: payout.user.toString(), reason: payout.note, meta: { amount: payout.amount },
  });

  // Notify user
  emitToUser(payout.user, 'payout:processed', { amount: payout.amount, reference: payout.reference, at: new Date() });

  res.json({ payout, message: `Payout of ₦${payout.amount.toLocaleString('en-NG')} processed.` });
}

// GET /api/admin/users
export async function listUsers(_req, res) {
  const users = await User.find().sort({ createdAt: -1 }).limit(200).lean();
  res.json({
    users: users.map((u) => ({
      id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role,
      plan: u.plan, createdAt: u.createdAt, identityVerified: u.identityVerified,
      walletBalance: u.walletBalance || 0,
    })),
  });
}

// GET /api/admin/users/:id/wallet — balance + wallet history
export async function userWallet(req, res) {
  const { getWallet } = await import('../services/wallet.service.js');
  res.json(await getWallet(req.params.id));
}

// POST /api/admin/users/:id/payout — pay a user's wallet balance out to them
// (bank transfer done out-of-band by admin; debited from the wallet, audited).
export async function payoutUser(req, res) {
  const { amount, note } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found');
  const value = Number(amount);
  if (!value || value <= 0) throw httpError(400, 'A positive payout amount is required');

  const { debitWallet } = await import('../services/wallet.service.js');
  const reference = `PAYOUT-${user._id}-${Date.now()}`;
  const balance = await debitWallet(user._id, value, {
    reference,
    description: note ? `Payout to user — ${note}` : 'Payout to user',
    adminId: req.user._id,
  });
  await logAudit({
    actor: req.user._id, actorEmail: req.user.email, action: 'WALLET_PAYOUT',
    target: user.email, reason: note, meta: { amount: value, reference, balance },
  });
  res.json({ balance, amount: value, reference, message: `Payout of ₦${value.toLocaleString('en-NG')} recorded — wallet balance ₦${balance.toLocaleString('en-NG')}` });
}

// Helper: build a unified thread from party responses + admin messages
function withThread(dispute) {
  const d = dispute.toObject ? dispute.toObject() : dispute;
  const partyMsgs = (d.responses || []).map((r) => ({ ...r, sender: r.byName || 'Party', role: 'party' }));
  const adminMsgs = (d.adminMessages || []).map((m) => ({ ...m, sender: m.byName || 'Otaflick Admin', role: 'admin' }));
  return { ...d, thread: [...partyMsgs, ...adminMsgs].sort((a, b) => new Date(a.at) - new Date(b.at)) };
}

// GET /api/admin/disputes
export async function listDisputes(_req, res) {
  const disputes = await Dispute.find().sort({ createdAt: -1 }).limit(200).lean();
  const txs = await Transaction.find({ ref: { $in: disputes.map((d) => d.transactionRef) } })
    .select('ref title totalAmount platformFee currency status parties milestones')
    .populate('parties.user', 'name email walletBalance')
    .lean();
  const txMap = Object.fromEntries(txs.map((t) => [String(t.ref), t]));
  res.json({
    disputes: disputes.map((d) => {
      const tx = txMap[String(d.transactionRef)];
      const buyer = tx?.parties?.find((p) => p.role === 'buyer');
      const seller = tx?.parties?.find((p) => p.role === 'seller');
      return {
        ...d,
        thread: [
          ...(d.responses || []).map((r) => ({ ...r, sender: r.byName || 'Party', role: 'party' })),
          ...(d.adminMessages || []).map((m) => ({ ...m, sender: m.byName || 'Otaflick Admin', role: 'admin' })),
        ].sort((a, b) => new Date(a.at) - new Date(b.at)),
        transaction: tx ? {
          title: tx.title,
          totalAmount: tx.totalAmount,
          platformFee: tx.platformFee,
          currency: tx.currency,
          status: tx.status,
          milestones: tx.milestones || [],
          buyerWalletBalance: buyer?.user?.walletBalance ?? null,
          sellerWalletBalance: seller?.user?.walletBalance ?? null,
          buyer: buyer ? { name: buyer.name, email: buyer.email, user: buyer.user } : null,
          seller: seller ? { name: seller.name, email: seller.email, user: seller.user } : null,
        } : null,
      };
    }),
  });
}

// POST /api/admin/disputes/:id/message
// Admin posting on the dispute thread — request more evidence, ask a question,
// or state a decision. Shown to both parties and emailed to them.
export async function disputeMessage(req, res) {
  const { kind, message } = req.body;
  if (!['EVIDENCE_REQUEST', 'QUESTION', 'DECISION'].includes(kind)) {
    throw httpError(400, 'Invalid message kind — use EVIDENCE_REQUEST, QUESTION or DECISION');
  }
  if (!message || !String(message).trim()) throw httpError(400, 'A message is required');

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) throw httpError(404, 'Dispute not found');
  const tx = await Transaction.findOne({ ref: dispute.transactionRef });
  if (!tx) throw httpError(404, 'Transaction not found');

  dispute.adminMessages.push({
    by: req.user._id, byName: req.user.name, kind, message: String(message).trim(),
  });
  if (kind === 'EVIDENCE_REQUEST' && dispute.status !== 'RESOLVED' && dispute.status !== 'ONLINE_COURT') {
    dispute.status = 'EVIDENCE_COLLECTION';
  }
  await dispute.save();

  await logActivity({
    transactionRef: tx.ref, type: 'DISPUTE_MESSAGE',
    actor: req.user._id, actorName: req.user.name,
    message: `Admin ${kind.replaceAll('_', ' ').toLowerCase()} posted on dispute: ${String(message).trim()}`,
    meta: { disputeId: dispute._id, kind },
  });
  await logAudit({
    actor: req.user._id, actorEmail: req.user.email, action: 'DISPUTE_MESSAGE',
    target: tx.ref, reason: String(message).trim(), meta: { disputeId: dispute._id, kind },
  });

  for (const party of tx.parties) {
    const email = party.email || party.user?.email;
    if (email) {
      notifyDisputeMessage({ to: email, ref: tx.ref, title: tx.title, fromName: req.user.name, kind, message: String(message).trim() }).catch(() => {});
    }
  }

  // Real-time notification to both parties
  const partyUserIds = tx.parties.map(p => p.user).filter(Boolean);
  emitToUsers(partyUserIds, 'dispute:message', {
    transactionRef: tx.ref,
    disputeId: dispute._id,
    fromName: req.user.name,
    role: 'admin',
    kind,
    message: String(message).trim(),
    at: new Date(),
  });

  res.json({ dispute: withThread(dispute) });
}

// POST /api/admin/disputes/:id/collect-fee
// Collect a party's online-court fee from their platform wallet.
export async function collectCourtFee(req, res) {
  const { userId } = req.body;
  if (!userId) throw httpError(400, 'userId is required');

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) throw httpError(404, 'Dispute not found');
  if (dispute.status !== 'ONLINE_COURT' || !dispute.court?.feePerParty) {
    throw httpError(409, 'This dispute is not in ONLINE_COURT with fees due');
  }
  if (dispute.court.feesPaid?.some((f) => String(f.party) === String(userId))) {
    throw httpError(409, 'This party has already paid their court fee');
  }

  const { debitWallet } = await import('../services/wallet.service.js');
  const reference = `COURTFEE-${dispute._id}-${Date.now()}`;
  const balance = await debitWallet(userId, dispute.court.feePerParty, {
    reference,
    description: `Online court fee — dispute on ${dispute.transactionRef}`,
    adminId: req.user._id,
  });
  dispute.court.feesPaid.push({ party: userId, at: new Date(), reference });
  await dispute.save();

  await logAudit({
    actor: req.user._id, actorEmail: req.user.email, action: 'COURT_FEE_COLLECTED',
    target: dispute.transactionRef, meta: { disputeId: dispute._id, userId, amount: dispute.court.feePerParty, balance },
  });

  res.json({ dispute: withThread(dispute), collected: dispute.court.feePerParty, walletBalance: balance });
}

function canGo(from, to) {
  const map = { DISPUTED: ['UNDER_REVIEW'], UNDER_REVIEW: ['RESOLUTION'], RESOLUTION: ['RELEASED', 'PARTIALLY_RELEASED', 'REFUNDED'] };
  return map[from]?.includes(to);
}

// POST /api/admin/disputes/:id/resolve
// Admin dispute resolution. Every resolution requires a reason and is audited.
// The admin's action is also posted to the dispute thread (visible to both
// parties): evidence requests, decisions and refunds all show there.
export async function resolveDispute(req, res) {
  const { resolution, reason, amount } = req.body;
  if (!['RELEASE', 'PARTIAL_RELEASE', 'REFUND', 'REQUEST_MORE_EVIDENCE'].includes(resolution)) {
    throw httpError(400, 'Invalid resolution type');
  }
  if (!reason) throw httpError(400, 'A resolution reason is required');

  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) throw httpError(404, 'Dispute not found');
  const tx = await Transaction.findOne({ ref: dispute.transactionRef });
  if (!tx) throw httpError(404, 'Transaction not found');

  if (resolution === 'REQUEST_MORE_EVIDENCE') {
    dispute.status = 'EVIDENCE_COLLECTION';
    dispute.resolution = { type: resolution, reason, by: req.user._id, at: new Date() };
    dispute.adminMessages.push({
      by: req.user._id, byName: req.user.name, kind: 'EVIDENCE_REQUEST', message: reason,
    });
    await dispute.save();
  } else if (resolution === 'REFUND') {
    dispute.status = 'RESOLVED';
    dispute.resolution = { type: resolution, amount: amount ?? tx.totalAmount, reason, by: req.user._id, at: new Date() };
    dispute.adminMessages.push({
      by: req.user._id, byName: req.user.name, kind: 'DECISION', message: `REFUND — ${reason}`,
    });
    // Refunds land in the buyer's platform wallet (admin pays out from there).
    await tx.populate('parties.user', 'name email walletBalance');
    const buyerParty = tx.parties.find((p) => p.role === 'buyer');
    let refundedTotal = 0;
    for (const m of tx.milestones) {
      if (['DISPUTED', 'UNDER_REVIEW', 'FUNDED', 'IN_PROGRESS', 'SUBMITTED', 'INSPECTION', 'AWAITING_FUNDING'].includes(m.status)) {
        m.status = 'REFUNDED';
        refundedTotal += m.amount;
        await recordLedger({
          transactionRef: tx.ref, type: 'REFUND', amount: m.amount, currency: tx.currency,
          direction: 'DEBIT', reference: dispute._id.toString(), meta: { milestone: m.index, reason },
        });
      }
    }
    if (canGo(tx.status, 'RESOLUTION')) tx.status = 'RESOLUTION';
    tx.status = 'REFUNDED';
    await tx.save();
    if (refundedTotal > 0 && buyerParty?.user?._id) {
      const { creditWallet } = await import('../services/wallet.service.js');
      const balance = await creditWallet(buyerParty.user._id, refundedTotal, {
        reference: dispute._id.toString(),
        description: `Refund — ${tx.title} (${reason})`,
      });
      await logActivity({
        transactionRef: tx.ref, type: 'REFUND_PROCESSED',
        actor: req.user._id, actorName: req.user.name,
        message: `Refund of ${tx.currency} ${refundedTotal.toLocaleString()} credited to buyer wallet (balance: ${tx.currency} ${balance.toLocaleString()})`,
        meta: { manual: true, walletBalance: balance },
      });
    }
  } else {
    // RELEASE / PARTIAL_RELEASE — run the normal release flow per milestone
    // (which credits the seller's wallet).
    dispute.status = 'RESOLVED';
    dispute.resolution = { type: resolution, amount: amount ?? null, reason, by: req.user._id, at: new Date() };
    dispute.adminMessages.push({
      by: req.user._id, byName: req.user.name, kind: 'DECISION', message: `${resolution} — ${reason}`,
    });
    for (const m of tx.milestones) {
      if (['DISPUTED', 'UNDER_REVIEW'].includes(m.status)) {
        assertTransition(MILESTONE_TRANSITIONS, m.status, 'RELEASE_PENDING');
        m.status = 'RELEASE_PENDING';
      }
      if (m.status === 'RELEASE_PENDING') {
        await releaseMilestone(tx, m, req.user);
      }
    }
    await tx.save();
  }

  // Email both parties (evidence requests get their own notice).
  const recipientEmails = tx.parties.map((p) => p.email || p.user?.email).filter(Boolean);
  for (const email of recipientEmails) {
    if (resolution === 'REQUEST_MORE_EVIDENCE') {
      notifyDisputeMessage({ to: email, ref: tx.ref, title: tx.title, fromName: req.user.name, kind: 'EVIDENCE_REQUEST', message: reason }).catch(() => {});
    } else {
      notifyDisputeResolved({ to: email, ref: tx.ref, title: tx.title, resolution: `${resolution} — ${reason}` }).catch(() => {});
    }
  }

  await logActivity({
    transactionRef: tx.ref, type: 'DISPUTE_RESOLVED',
    actor: req.user._id, actorName: req.user.name,
    message: `Dispute resolved (${resolution}) — ${reason}`,
  });
  await logAudit({
    actor: req.user._id, actorEmail: req.user.email, action: 'DISPUTE_RESOLVED',
    target: tx.ref, reason, meta: { resolution, disputeId: dispute._id },
  });

  // Real-time notification to both parties about the resolution
  const partyUserIds = tx.parties.map(p => p.user).filter(Boolean);
  emitToUsers(partyUserIds, 'dispute:resolved', {
    transactionRef: tx.ref,
    disputeId: dispute._id,
    resolution,
    reason,
    byName: req.user.name,
    at: new Date(),
  });

  res.json({ dispute: withThread(dispute), transaction: tx });
}



// GET /api/admin/audit-logs
export async function auditLogs(_req, res) {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(200).lean();
  res.json({ logs });
}

// GET /api/admin/settings
export async function getSettings(_req, res) {
  res.json({ settings: await Settings.getGlobal() });
}

// PUT /api/admin/settings
export async function updateSettings(req, res) {
  const settings = await Settings.getGlobal();
  const allowed = [
    'freeFeePercent', 'proFeePercent', 'proFeeCap',
    'proPrice1Month', 'proPrice6Months', 'proPrice12Months',
    'referralCommissionPercent', 'courtFeePercent', 'defaultInspectionHours',
    'minTransactionAmount', 'newAccountTransactionLimit', 'riskHighValueThreshold',
    'activePaymentProvider', 'supportedPaymentProviders',
  ];
  for (const key of allowed) {
    if (req.body[key] !== undefined) settings[key] = req.body[key];
  }
  await settings.save();
  await logAudit({
    actor: req.user._id, actorEmail: req.user.email, action: 'SETTINGS_UPDATED',
    target: 'global', meta: req.body,
  });
  res.json({ settings });
}

// ---------------------------------------------------------------------------
// Referral overview — every user has a referral code; referrers earn a
// percentage of a referred user's first subscription payment.
// ---------------------------------------------------------------------------

// GET /api/admin/referrals
export async function listReferrals(_req, res) {
  const [users, referrals] = await Promise.all([
    User.find({ referralCode: { $exists: true, $nin: [null, ''] } })
      .select('name email referralCode totalReferrals referralEarnings plan createdAt')
      .sort({ referralEarnings: -1, totalReferrals: -1 })
      .limit(500)
      .lean(),
    Referral.find().sort({ createdAt: -1 }).limit(500).lean(),
  ]);

  const userMap = new Map(users.map((u) => [String(u._id), u]));
  const nameOf = (id) => {
    const u = userMap.get(String(id));
    return u ? { name: u.name, email: u.email } : null;
  };

  res.json({
    totals: {
      referrers: users.filter((u) => (u.totalReferrals || 0) > 0).length,
      referrals: referrals.length,
      commissionsPaid: referrals.reduce((a, r) => a + (r.commission || 0), 0),
    },
    users: users.map((u) => ({ ...u, id: String(u._id) })),
    referrals: referrals.map((r) => ({
      ...r,
      id: String(r._id),
      referrer: nameOf(r.referrer),
      subscriber: nameOf(r.user),
    })),
  });
}

// ---------------------------------------------------------------------------
// Admin money controls — Otaflick holds no wallet, so the actual movement of
// money happens out-of-band (bank transfer, cash, etc.). These endpoints let
// the admin record those settlements on the platform, fully audited.
// ---------------------------------------------------------------------------

// POST /api/admin/transactions/:ref/mark-paid
// Admin confirms the buyer's payment was received out-of-band. The transaction
// becomes FUNDED with the same downstream effects as a verified provider payment.
export async function markPaid(req, res) {
  const tx = await Transaction.findOne({ ref: req.params.ref });
  if (!tx) throw httpError(404, 'Transaction not found');
  if (tx.status !== 'AWAITING_FUNDING') {
    throw httpError(409, `Only AWAITING_FUNDING transactions can be marked paid (status: ${tx.status})`);
  }
  assertTransition(TRANSACTION_TRANSITIONS, tx.status, 'FUNDED');
  tx.status = 'FUNDED';
  tx.funding = { provider: 'manual', reference: `MANUAL-${tx.ref}-${Date.now()}`, paidAt: new Date() };
  for (const m of tx.milestones) {
    if (m.status === 'PENDING' || m.status === 'AWAITING_FUNDING') {
      m.status = 'FUNDED';
      m.fundedAt = new Date();
    }
  }
  await tx.save();

  const totalDue = tx.totalAmount + tx.platformFee;
  await recordLedger({
    transactionRef: tx.ref, type: 'FUNDING', amount: totalDue, currency: tx.currency,
    direction: 'CREDIT', reference: tx.funding.reference, meta: { manual: true },
  });
  await recordLedger({
    transactionRef: tx.ref, type: 'PLATFORM_FEE', amount: tx.platformFee, currency: tx.currency,
    direction: 'DEBIT', reference: tx.funding.reference, meta: { manual: true, percent: tx.platformFeePercent },
  });
  await logActivity({
    transactionRef: tx.ref, type: 'ESCROW_FUNDED',
    actor: req.user._id, actorName: req.user.name,
    message: `Admin confirmed payment received — escrow funded (${tx.currency} ${totalDue.toLocaleString()})`,
    meta: { manual: true },
  });
  // Debit the buyer's wallet for the total amount due (escrow funding).
  const buyerParty = tx.parties.find((p) => p.role === 'buyer');
  if (buyerParty?.user) {
    const { debitWallet, getWalletBalance } = await import('../services/wallet.service.js');
    const balance = await debitWallet(buyerParty.user, totalDue, {
      reference: tx.funding.reference,
      description: `Payment for transaction ${tx.ref} — ${tx.title}`,
      adminId: req.user._id,
    });
    await logActivity({
      transactionRef: tx.ref, type: 'WALLET_DEBIT',
      actor: req.user._id, actorName: req.user.name,
      message: `Buyer wallet debited ₦${totalDue.toLocaleString()} for funding (balance: ₦${balance.toLocaleString()})`,
      meta: { walletBalance: balance },
    });
    // Real-time wallet update to buyer
    emitToUser(buyerParty.user, 'wallet:updated', {
      balance: await getWalletBalance(buyerParty.user),
      reason: `Payment for ${tx.ref}`,
    });
  }

  await logAudit({
    actor: req.user._id, actorEmail: req.user.email, action: 'ADMIN_MARK_PAID',
    target: tx.ref, meta: { totalDue },
  });
  const seller = tx.parties.find((p) => p.role === 'seller');
  if (seller?.email) {
    notifyTransactionFunded({ to: seller.email, ref: tx.ref, title: tx.title, amount: tx.totalAmount }).catch(() => {});
  }

  // Real-time notification to both parties
  const partyUserIds = tx.parties.map(p => p.user).filter(Boolean);
  emitToUsers(partyUserIds, 'transaction:funded', {
    transactionRef: tx.ref,
    status: tx.status,
    byName: req.user.name,
    at: new Date(),
  });

  res.json({ transaction: tx });
}

// POST /api/admin/transactions/:ref/cancel
// Force-cancel a transaction — only from states the state machine allows
// (INVITED / ACCEPTED / AWAITING_FUNDING). Funded transactions must be refunded
// through a dispute resolution instead.
export async function cancelTransaction(req, res) {
  const tx = await Transaction.findOne({ ref: req.params.ref });
  if (!tx) throw httpError(404, 'Transaction not found');
  if (!TRANSACTION_TRANSITIONS[tx.status]?.includes('CANCELLED')) {
    throw httpError(409, `Transaction cannot be cancelled from status ${tx.status} — funded transactions must be refunded via a dispute resolution instead.`);
  }
  tx.status = 'CANCELLED';
  for (const m of tx.milestones) {
    if (m.status === 'PENDING' || m.status === 'AWAITING_FUNDING') {
      m.status = 'CANCELLED';
    }
  }
  await tx.save();
  await logActivity({
    transactionRef: tx.ref, type: 'TRANSACTION_CANCELLED',
    actor: req.user._id, actorName: req.user.name,
    message: 'Transaction force-cancelled by admin',
  });
  await logAudit({
    actor: req.user._id, actorEmail: req.user.email, action: 'ADMIN_FORCE_CANCEL',
    target: tx.ref,
  });

  // Real-time notification to both parties
  const partyUserIds = tx.parties.map(p => p.user).filter(Boolean);
  emitToUsers(partyUserIds, 'transaction:cancelled', {
    transactionRef: tx.ref,
    status: tx.status,
    byName: req.user.name,
    at: new Date(),
  });

  res.json({ transaction: tx });
}

// Milestone states from which the admin may manually release funds.
const MANUAL_RELEASABLE = ['FUNDED', 'IN_PROGRESS', 'SUBMITTED', 'INSPECTION', 'APPROVED', 'RELEASE_PENDING', 'DISPUTED', 'UNDER_REVIEW'];

// POST /api/admin/transactions/:ref/manual-release
// After reviewing a job (and any evidence), the admin pays the seller
// out-of-band and records the payout here. Releases the given milestone (or
// every active milestone when none is specified) as RELEASED — no provider
// payout call is made — with a mandatory payment reference, ledger entries,
// audit log and emails to both parties.
export async function manualRelease(req, res) {
  const note = String(req.body.note || '').trim();
  if (!note) throw httpError(400, 'A payment reference/note is required (e.g. bank transfer reference)');

  const tx = await Transaction.findOne({ ref: req.params.ref });
  if (!tx) throw httpError(404, 'Transaction not found');

  const targets = req.body.milestoneIndex
    ? tx.milestones.filter((m) => m.index === Number(req.body.milestoneIndex))
    : tx.milestones.filter((m) => MANUAL_RELEASABLE.includes(m.status));
  if (targets.length === 0) {
    throw httpError(400, req.body.milestoneIndex
      ? `Milestone ${req.body.milestoneIndex} not found or not in a fundable state`
      : 'No active milestones to release — already released, refunded or unfunded');
  }
  for (const m of targets) {
    if (!MANUAL_RELEASABLE.includes(m.status)) {
      throw httpError(409, `Milestone ${m.index} is ${m.status} — it cannot be released`);
    }
  }

  await tx.populate('parties.user', 'name email');
  const totalReleased = targets.reduce((a, m) => a + m.amount, 0);
  for (const m of targets) {
    // Admin override (audited): no provider payout call — the admin moved the
    // money out-of-band and is recording it here.
    m.status = 'RELEASED';
    m.releasedAt = new Date();
    await recordLedger({
      transactionRef: tx.ref, type: 'RELEASE', amount: m.amount, currency: tx.currency,
      direction: 'DEBIT', reference: `MANUAL-${tx.ref}-M${m.index}-${Date.now()}`,
      meta: { milestone: m.index, manual: true, note },
    });
    await logActivity({
      transactionRef: tx.ref, type: 'PAYOUT_CONFIRMED',
      actor: req.user._id, actorName: req.user.name,
      message: `Admin manually released Milestone ${m.index} (${tx.currency} ${m.amount.toLocaleString()}) — payment ref: ${note}`,
      meta: { manual: true, note },
    });
  }
  const allReleased = tx.milestones.every((m) => ['RELEASED', 'REFUNDED', 'CANCELLED'].includes(m.status));
  tx.status = allReleased ? 'RELEASED' : 'PARTIALLY_RELEASED';
  await tx.save();

  // Manual release credits the seller's wallet — admin pays out from there.
  const sellerParty = tx.parties.find((p) => p.role === 'seller');
  if (sellerParty?.user?._id) {
    const { creditWallet } = await import('../services/wallet.service.js');
    const balance = await creditWallet(sellerParty.user._id, totalReleased, {
      reference: `MANUAL-${tx.ref}`,
      description: `Admin release — ${tx.title} (${note})`,
    });
    await logActivity({
      transactionRef: tx.ref, type: 'WALLET_CREDITED',
      actor: req.user._id, actorName: req.user.name,
      message: `${tx.currency} ${totalReleased.toLocaleString()} credited to seller wallet (balance: ${tx.currency} ${balance.toLocaleString()})`,
      meta: { manual: true, walletBalance: balance },
    });
  }

  await logAudit({
    actor: req.user._id, actorEmail: req.user.email, action: 'ADMIN_MANUAL_RELEASE',
    target: tx.ref, reason: note, meta: { milestones: targets.map((m) => m.index), amount: totalReleased },
  });
  for (const party of tx.parties) {
    const email = party.email || party.user?.email;
    if (email) {
      notifyPayoutReleased({ to: email, ref: tx.ref, title: tx.title, amount: totalReleased, note }).catch(() => {});
    }
  }

  // Real-time notification to both parties about the payout
  const partyUserIds = tx.parties.map(p => p.user).filter(Boolean);
  emitToUsers(partyUserIds, 'payout:released', {
    transactionRef: tx.ref,
    amount: totalReleased,
    currency: tx.currency,
    note,
    byName: req.user.name,
    at: new Date(),
  });
  // Also notify the seller specifically about wallet credit
  if (sellerParty?.user?._id) {
    emitToUser(sellerParty.user._id, 'wallet:updated', {
      balance: await import('../services/wallet.service.js').then(m => m.getWalletBalance(sellerParty.user._id)),
      reason: `Payout for ${tx.ref}`,
    });
  }

  res.json({ transaction: tx });
}

