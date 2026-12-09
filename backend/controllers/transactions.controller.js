import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import Message from '../models/Message.js';
import Dispute from '../models/Dispute.js';
import Payment from '../models/Payment.js';
import LedgerEntry from '../models/LedgerEntry.js';
import ActivityEvent from '../models/ActivityEvent.js';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { httpError } from '../utils/helpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
import { calculateFees, getSettings } from '../services/fee.service.js';
import { getPaymentService } from '../services/payment.service.js';
import { assertTransition, TRANSACTION_TRANSITIONS, MILESTONE_TRANSITIONS } from '../services/stateMachine.service.js';
import { logActivity } from '../services/record.service.js';
import { releaseMilestone } from '../services/release.service.js';
import { processWebhook, fundTransactionFromPayment } from '../services/webhook.service.js';
import {
  notifyTransactionCreated, notifyTransactionFunded,
  notifyDisputeOpened, notifyDisputeResolved, notifyAdminDispute,
} from '../services/email.service.js';

const genRef = () => 'OTF-' + crypto.randomBytes(4).toString('hex').toUpperCase(); // 8 hex chars ≈ 4.3B combos

export async function getTransactionForUser(ref, user) {
  const tx = await Transaction.findOne({ ref });
  if (!tx) throw httpError(404, 'Transaction not found');
  if (user.role !== 'admin' && !tx.partyFor(user._id)) {
    throw httpError(403, 'You do not have access to this transaction');
  }
  return tx;
}

function pickMilestone(tx, index) {
  const idx = Number(index);
  return tx.milestones.find((m) => (index ? m.index === idx : m.index === 1));
}

// ---------------------------------------------------------------------------
// Create + list + detail
// ---------------------------------------------------------------------------

// POST /api/transactions
export async function create(req, res) {
  const {
    type, title, description, totalAmount, counterparty, milestones,
    inspectionHours, deadline, acceptanceCriteria, creatorRole,
  } = req.body;

  if (!['product', 'service'].includes(type)) throw httpError(400, 'Transaction type must be product or service');
  if (!title || !title.trim()) throw httpError(400, 'Transaction title is required');
  const amount = Number(totalAmount);
  if (!amount || amount <= 0) throw httpError(400, 'A valid transaction amount is required');
  if (!counterparty?.email) throw httpError(400, 'Counterparty email is required');

  const settings = await getSettings();
  if (amount < settings.minTransactionAmount) {
    throw httpError(400, `Minimum transaction amount is ${settings.currency} ${settings.minTransactionAmount.toLocaleString()}`);
  }

  const ms = Array.isArray(milestones) && milestones.length
    ? milestones
    : [{ name: title.trim(), amount, dueDate: deadline }];
  const msSum = ms.reduce((a, m) => a + Number(m.amount || 0), 0);
  if (Math.abs(msSum - amount) > 0.01) {
    throw httpError(400, 'Milestone amounts must add up to the transaction total');
  }

  const counterpartyEmail = String(counterparty.email).toLowerCase();
  if (counterpartyEmail === req.user.email) throw httpError(400, 'You cannot transact with yourself');
  const counterpartyUser = await User.findOne({ email: counterpartyEmail });

  const fees = await calculateFees(amount, req.user.plan);
  const buyerRole = creatorRole === 'buyer' ? 'buyer' : 'seller';

  const tx = await Transaction.create({
    ref: genRef(),
    creator: req.user._id,
    type,
    title: title.trim(),
    description,
    currency: fees.currency,
    totalAmount: amount,
    platformFee: fees.platformFee,
    platformFeePercent: fees.platformFeePercent,
    status: 'INVITED',
    inspectionHours: inspectionHours || settings.defaultInspectionHours,
    deadline,
    acceptanceCriteria,
    parties: [
      {
        user: req.user._id, role: buyerRole, name: req.user.name,
        email: req.user.email, accepted: true,
      },
      {
        user: counterpartyUser?._id || null,
        role: buyerRole === 'buyer' ? 'seller' : 'buyer',
        name: counterparty.name,
        email: counterpartyEmail,
        phone: counterparty.phone,
        hasAccount: Boolean(counterpartyUser),
      },
    ],
    milestones: ms.map((m, i) => ({
      index: i + 1,
      name: m.name,
      description: m.description,
      amount: Number(m.amount),
      dueDate: m.dueDate,
      status: 'AWAITING_FUNDING',
    })),
  });

  await logActivity({ transactionRef: tx.ref, type: 'TRANSACTION_CREATED', actor: req.user._id, actorName: req.user.name, message: 'Transaction created' });
  await logActivity({ transactionRef: tx.ref, type: 'COUNTERPARTY_INVITED', actor: req.user._id, actorName: req.user.name, message: `Invitation sent to ${counterpartyEmail}` });
  notifyTransactionCreated({ to: counterpartyEmail, ref: tx.ref, title: tx.title, counterpartyName: req.user.name, role: buyerRole === 'buyer' ? 'seller' : 'buyer', amount: tx.totalAmount, platformFee: tx.platformFee }).catch(() => {});
  res.status(201).json({ transaction: tx });
}

// GET /api/transactions
export async function list(req, res) {
  const transactions = await Transaction.find({ 'parties.user': req.user._id })
    .sort({ updatedAt: -1 })
    .lean();
  res.json({ transactions });
}

// GET /api/transactions/:ref
export async function detail(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  await tx.populate('parties.user', 'name email identityVerified');
  res.json({ transaction: tx });
}

// ---------------------------------------------------------------------------
// Invitation actions (authenticated counterparty)
// ---------------------------------------------------------------------------

// POST /api/transactions/:ref/accept
export async function accept(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  const party = tx.partyFor(req.user._id);
  if (!party || party.accepted) throw httpError(403, 'You cannot accept this transaction');
  if (tx.status !== 'INVITED') throw httpError(409, `Invitation is no longer pending (status: ${tx.status})`);

  party.accepted = true;
  assertTransition(TRANSACTION_TRANSITIONS, tx.status, 'ACCEPTED');
  tx.status = 'ACCEPTED';
  assertTransition(TRANSACTION_TRANSITIONS, 'ACCEPTED', 'AWAITING_FUNDING');
  tx.status = 'AWAITING_FUNDING';
  await tx.save();
  await logActivity({ transactionRef: tx.ref, type: 'INVITATION_ACCEPTED', actor: req.user._id, actorName: req.user.name, message: `${req.user.name} accepted the transaction` });
  res.json({ transaction: tx });
}

// POST /api/transactions/:ref/decline
export async function decline(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  const party = tx.partyFor(req.user._id);
  if (!party || party.accepted) throw httpError(403, 'You cannot decline this transaction');
  if (tx.status !== 'INVITED') throw httpError(409, 'Invitation is no longer pending');
  if (!req.body.reason) throw httpError(400, 'A decline reason is required');

  party.declineReason = req.body.reason;
  assertTransition(TRANSACTION_TRANSITIONS, tx.status, 'DECLINED');
  tx.status = 'DECLINED';
  await tx.save();
  await logActivity({ transactionRef: tx.ref, type: 'INVITATION_DECLINED', actor: req.user._id, actorName: req.user.name, message: `${req.user.name} declined the transaction (${req.body.reason})` });
  res.json({ transaction: tx });
}

// ---------------------------------------------------------------------------
// Funding
// ---------------------------------------------------------------------------

// POST /api/transactions/:ref/fund
export async function fund(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  const buyer = tx.buyer();
  if (!buyer || String(buyer.user) !== String(req.user._id)) {
    throw httpError(403, 'Only the buyer/client can fund this transaction');
  }
  if (tx.status !== 'AWAITING_FUNDING') {
    throw httpError(409, `Transaction is not awaiting funding (status: ${tx.status})`);
  }

  const settings = await getSettings();
  const requested = req.body.provider;
  const supported = settings.supportedPaymentProviders || ['paystack'];
  const providerName = requested && supported.includes(requested)
    ? requested
    : process.env.PAYMENT_PROVIDER || settings.activePaymentProvider;
  const provider = await getPaymentService(providerName);
  const totalDue = tx.totalAmount + tx.platformFee;
  const reference = `PAY-${tx.ref}-${Date.now()}`;
  // Real provider only — NO mock/simulated checkout. If the provider cannot
  // initialize a genuine payment, surface the error rather than falling back.
  const init = await provider.initializePayment({
    reference, amount: totalDue, currency: tx.currency, email: req.user.email,
  });
  await Payment.create({
    reference, transactionRef: tx.ref, user: req.user._id,
    amount: totalDue, currency: tx.currency, provider: init.provider,
    providerRef: init.providerRef, status: 'INITIALIZED',
  });
  await logActivity({
    transactionRef: tx.ref, type: 'ESCROW_FUNDED',
    actor: req.user._id, actorName: req.user.name,
    message: `Escrow funded (${tx.currency} ${totalDue.toLocaleString()}) — held securely until delivery`,
  });
  res.json({ reference, checkoutUrl: init.checkoutUrl, amount: totalDue, currency: tx.currency });
}

// ---------------------------------------------------------------------------
// Fulfillment: submit / approve / revision / release
// ---------------------------------------------------------------------------

// POST /api/transactions/:ref/submit
export async function submitMilestone(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  const party = tx.partyFor(req.user._id);
  if (!party || party.role !== 'seller') throw httpError(403, 'Only the seller/provider can submit work');

  const milestone = pickMilestone(tx, req.body.milestoneIndex);
  if (!milestone) throw httpError(404, 'Milestone not found');
  if (!['FUNDED', 'IN_PROGRESS'].includes(milestone.status)) {
    throw httpError(409, `Milestone is not active (status: ${milestone.status})`);
  }
  if (!req.body.message) throw httpError(400, 'A submission message is required');
  // Disputed milestones must not freeze unrelated milestones (Rule 4 / 96).
  if (!['FUNDED', 'IN_PROGRESS', 'SUBMITTED', 'INSPECTION', 'DISPUTED', 'PARTIALLY_RELEASED'].includes(tx.status)) {
    throw httpError(409, `Transaction is not active (status: ${tx.status})`);
  }

  milestone.submission = {
    message: req.body.message,
    links: req.body.links || [],
    files: req.body.files || [],
    submittedAt: new Date(),
  };
  assertTransition(MILESTONE_TRANSITIONS, milestone.status, 'SUBMITTED');
  milestone.status = 'SUBMITTED';
  assertTransition(MILESTONE_TRANSITIONS, 'SUBMITTED', 'INSPECTION');
  milestone.status = 'INSPECTION';
  // Transaction-level status only advances from active pre-release states.
  // When some milestones are already released (PARTIALLY_RELEASED), the
  // milestone-level states are authoritative.
  if (['FUNDED', 'IN_PROGRESS'].includes(tx.status)) {
    assertTransition(TRANSACTION_TRANSITIONS, tx.status, 'SUBMITTED');
    tx.status = 'SUBMITTED';
    assertTransition(TRANSACTION_TRANSITIONS, 'SUBMITTED', 'INSPECTION');
    tx.status = 'INSPECTION';
  }
  await tx.save();

  await logActivity({
    transactionRef: tx.ref, type: 'MILESTONE_SUBMITTED',
    actor: req.user._id, actorName: req.user.name,
    message: `Milestone ${milestone.index} submitted for inspection`,
    meta: { submission: req.body.message },
  });
  res.json({ transaction: tx });
}

// POST /api/transactions/:ref/approve
export async function approveMilestone(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  const party = tx.partyFor(req.user._id);
  if (!party || party.role !== 'buyer') throw httpError(403, 'Only the buyer/client can approve a milestone');

  const milestone = pickMilestone(tx, req.body.milestoneIndex);
  if (!milestone) throw httpError(404, 'Milestone not found');
  if (!['SUBMITTED', 'INSPECTION'].includes(milestone.status)) {
    throw httpError(409, `Milestone is not awaiting approval (status: ${milestone.status})`);
  }

  assertTransition(MILESTONE_TRANSITIONS, milestone.status, 'APPROVED');
  milestone.status = 'APPROVED';
  milestone.approvals.push({ by: req.user._id, at: new Date() });
  assertTransition(MILESTONE_TRANSITIONS, 'APPROVED', 'RELEASE_PENDING');
  milestone.status = 'RELEASE_PENDING';
  if (['SUBMITTED', 'INSPECTION'].includes(tx.status)) {
    assertTransition(TRANSACTION_TRANSITIONS, tx.status, 'APPROVED');
    tx.status = 'APPROVED';
    assertTransition(TRANSACTION_TRANSITIONS, 'APPROVED', 'RELEASE_PENDING');
    tx.status = 'RELEASE_PENDING';
  }
  await tx.save();

  await logActivity({
    transactionRef: tx.ref, type: 'MILESTONE_APPROVED',
    actor: req.user._id, actorName: req.user.name,
    message: `Milestone ${milestone.index} approved — eligible for release`,
  });
  res.json({ transaction: tx });
}

// POST /api/transactions/:ref/revision
export async function requestRevision(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  const party = tx.partyFor(req.user._id);
  if (!party || party.role !== 'buyer') throw httpError(403, 'Only the buyer/client can request a revision');
  if (!req.body.message) throw httpError(400, 'Please describe the revision you need');

  const milestone = pickMilestone(tx, req.body.milestoneIndex);
  if (!milestone) throw httpError(404, 'Milestone not found');
  if (!['SUBMITTED', 'INSPECTION'].includes(milestone.status)) {
    throw httpError(409, `Milestone is not under inspection (status: ${milestone.status})`);
  }

  assertTransition(MILESTONE_TRANSITIONS, milestone.status, 'IN_PROGRESS');
  milestone.status = 'IN_PROGRESS';
  if (['SUBMITTED', 'INSPECTION'].includes(tx.status)) {
    assertTransition(TRANSACTION_TRANSITIONS, tx.status, 'IN_PROGRESS');
    tx.status = 'IN_PROGRESS';
  }
  await tx.save();

  await logActivity({
    transactionRef: tx.ref, type: 'REVISION_REQUESTED',
    actor: req.user._id, actorName: req.user.name,
    message: `Revision requested on Milestone ${milestone.index}: ${req.body.message}`,
  });
  res.json({ transaction: tx });
}


// ---------------------------------------------------------------------------
// Disputes
// ---------------------------------------------------------------------------

// POST /api/transactions/:ref/dispute
export async function openDispute(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  if (!tx.partyFor(req.user._id)) throw httpError(403, 'Only transaction parties can open a dispute');
  if (!req.body.reason) throw httpError(400, 'A dispute reason is required');
  if (!req.body.description) throw httpError(400, 'Please explain the issue');

  const milestone = req.body.milestoneIndex
    ? tx.milestones.find((m) => m.index === Number(req.body.milestoneIndex))
    : tx.milestones.find((m) => ['SUBMITTED', 'INSPECTION'].includes(m.status));

  const dispute = await Dispute.create({
    transactionRef: tx.ref,
    milestoneIndex: milestone?.index ?? null,
    openedBy: req.user._id,
    openedByName: req.user.name,
    reason: req.body.reason,
    description: req.body.description,
    evidence: req.body.evidence || [],
    status: 'OPENED',
  });

  if (milestone && ['SUBMITTED', 'INSPECTION', 'RELEASE_PENDING', 'APPROVED'].includes(milestone.status)) {
    assertTransition(MILESTONE_TRANSITIONS, milestone.status, 'DISPUTED');
    milestone.status = 'DISPUTED';
  }
  if (['SUBMITTED', 'INSPECTION', 'IN_PROGRESS', 'APPROVED', 'RELEASE_PENDING'].includes(tx.status)) {
    assertTransition(TRANSACTION_TRANSITIONS, tx.status, 'DISPUTED');
    tx.status = 'DISPUTED';
  }
  await tx.save();

  await logActivity({
    transactionRef: tx.ref, type: 'DISPUTE_OPENED',
    actor: req.user._id, actorName: req.user.name,
    message: `Dispute opened by ${req.user.name} — reason: ${req.body.reason}`,
  });
  // Email counterparty and admin about dispute
  const counterparty = tx.parties.find(p => String(p.user._id) !== String(req.user._id));
  if (counterparty?.user) {
    notifyDisputeOpened({ to: counterparty.user.email, ref: tx.ref, title: tx.title, reason: req.body.reason }).catch(() => {});
  }
  notifyAdminDispute({ ref: tx.ref, title: tx.title, reason: req.body.reason }).catch(() => {});
  res.status(201).json({ dispute, transaction: tx });
}


// POST /api/transactions/:ref/dispute/upload
// Upload an image as dispute evidence to Cloudflare R2.
// multer middleware is attached in the route definition.
export async function uploadDisputeEvidence(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  if (!tx.partyFor(req.user._id)) throw httpError(403, 'Only transaction parties can upload evidence');
  const dispute = await Dispute.findOne({ transactionRef: tx.ref }).sort({ createdAt: -1 });
  if (!dispute) throw httpError(404, 'No dispute on this transaction');
  if (!req.file) throw httpError(400, 'No file uploaded');

  // Upload to Cloudflare R2
  const { uploadToR2 } = await import('../middlewares/upload.js');
  const url = await uploadToR2(req.file);

  // Append to the most recent party response, or create a new one
  const lastResponse = dispute.responses[dispute.responses.length - 1];
  if (lastResponse && String(lastResponse.by) === String(req.user._id)) {
    lastResponse.evidence = [...(lastResponse.evidence || []), url];
  } else {
    dispute.responses.push({
      by: req.user._id, byName: req.user.name,
      message: '[uploaded evidence]', evidence: [url],
    });
  }
  await dispute.save();

  await logActivity({
    transactionRef: tx.ref, type: 'DISPUTE_EVIDENCE',
    actor: req.user._id, actorName: req.user.name,
    message: `${req.user.name} uploaded dispute evidence`,
  });
  res.status(201).json({ url });
}

// POST /api/transactions/:ref/dispute/respond
export async function respondToDispute(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  if (!tx.partyFor(req.user._id)) throw httpError(403, 'Only transaction parties can respond');
  const dispute = await Dispute.findOne({ transactionRef: tx.ref, status: { $ne: 'RESOLVED' } }).sort({ createdAt: -1 });
  if (!dispute) throw httpError(404, 'No open dispute on this transaction');
  if (!req.body.message) throw httpError(400, 'A response message is required');

  dispute.responses.push({ by: req.user._id, byName: req.user.name, message: req.body.message, evidence: req.body.evidence || [] });
  if (dispute.status === 'OPENED') dispute.status = 'EVIDENCE_COLLECTION';
  await dispute.save();
  await logActivity({
    transactionRef: tx.ref, type: 'DISPUTE_RESPONSE',
    actor: req.user._id, actorName: req.user.name,
    message: `${req.user.name} responded to the dispute`,
  });
  res.json({ dispute });
}

// GET /api/wallet
// Get the current user's wallet balance + recent entries.
export async function getWallet(req, res) {
  const { getWallet } = await import('../services/wallet.service.js');
  const wallet = await getWallet(req.user._id);
  res.json(wallet);
}

// POST /api/wallet/payout-request
// User requests a payout of their wallet balance. Admin processes daily by 11AM.
export async function requestPayout(req, res) {
  const { default: PayoutRequest } = await import('../models/PayoutRequest.js');
  const amount = Number(req.body.amount);
  if (!amount || amount <= 0) throw httpError(400, 'A positive payout amount is required');

  const { getWalletBalance } = await import('../services/wallet.service.js');
  const balance = await getWalletBalance(req.user._id);
  if (amount > balance) throw httpError(400, `Insufficient balance — ₦${balance.toLocaleString('en-NG')} available`);

  const payout = await PayoutRequest.create({
    user: req.user._id, amount, status: 'PENDING',
  });
  await logActivity({
    transactionRef: 'WALLET', type: 'PAYOUT_REQUESTED',
    actor: req.user._id, actorName: req.user.name,
    message: `Payout requested: ₦${amount.toLocaleString('en-NG')}`,
  });
  res.status(201).json({ payout, message: 'Payout request submitted. Admin processes daily by 11:00 AM.' });
}

// GET /api/transactions/:ref/dispute
export async function listDisputes(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  const disputes = await Dispute.find({ transactionRef: tx.ref }).sort({ createdAt: -1 }).lean();
  // Build a merged thread (responses + adminMessages) so users see admin
  // decisions and evidence requests directly on the dispute page — not just
  // in the activity feed.
  res.json({
    disputes: disputes.map((d) => {
      const partyMsgs = (d.responses || []).map((r) => ({
        ...r, byName: r.byName || 'Party', role: 'party',
      }));
      const adminMsgs = (d.adminMessages || []).map((m) => ({
        ...m, byName: m.byName || 'Otaflick Admin', role: 'admin',
      }));
      return {
        ...d,
        thread: [...partyMsgs, ...adminMsgs].sort((a, b) => new Date(a.at) - new Date(b.at)),
        transaction: {
          title: tx.title,
          totalAmount: tx.totalAmount,
          platformFee: tx.platformFee,
          currency: tx.currency,
          status: tx.status,
          buyer: tx.parties?.find((p) => p.role === 'buyer'),
          seller: tx.parties?.find((p) => p.role === 'seller'),
        },
      };
    }),
  });
}

// POST /api/transactions/:ref/dispute/appeal
// A party who disagrees with the admin's resolution can escalate to the Otaflick
// online court. Both parties must pay a court fee (set in Settings.courtFeePercent)
// before the hearing. The court's binding decision is implemented by Otaflick.
export async function appealToCourt(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  if (!tx.partyFor(req.user._id)) throw httpError(403, 'Only transaction parties can appeal');

  const dispute = await Dispute.findOne({ transactionRef: tx.ref }).sort({ createdAt: -1 });
  if (!dispute) throw httpError(404, 'No dispute on this transaction');
  if (dispute.status !== 'RESOLVED') {
    throw httpError(409, 'You can only appeal a resolved dispute');
  }
  if (dispute.status === 'ONLINE_COURT') {
    throw httpError(409, 'This dispute is already in online court');
  }
  if (!dispute.resolution) {
    throw httpError(409, 'No resolution has been made yet');
  }

  const settings = await getSettings();
  const feePercent = settings.courtFeePercent || 5;
  const feePerParty = Math.round((tx.totalAmount * feePercent) / 100);

  dispute.status = 'ONLINE_COURT';
  dispute.court = {
    appealedBy: req.user._id,
    appealedByName: req.user.name,
    message: req.body.message || 'I disagree with the resolution',
    feePerParty,
    feesPaid: [],
    escalatedAt: new Date(),
  };
  await dispute.save();

  await logActivity({
    transactionRef: tx.ref, type: 'DISPUTE_APPEALED',
    actor: req.user._id, actorName: req.user.name,
    message: `${req.user.name} escalated dispute to online court (fee per party: ₦${feePerParty.toLocaleString()})`,
    meta: { courtFeePercent: feePercent, feePerParty },
  });

  // Email both parties about the escalation
  const { notifyCourtEscalation } = await import('../services/email.service.js');
  for (const party of tx.parties) {
    const email = party.email || party.user?.email;
    if (email) {
      notifyCourtEscalation({ to: email, ref: tx.ref, title: tx.title, appealedByName: req.user.name, feePerParty }).catch(() => {});
    }
  }

  res.json({ dispute, courtFeePerParty: feePercent });
}

// ---------------------------------------------------------------------------
// Communication + records
// ---------------------------------------------------------------------------

// GET /api/transactions/:ref/messages
export async function listMessages(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  const messages = await Message.find({ transactionRef: tx.ref }).sort({ createdAt: 1 }).lean();
  res.json({ messages });
}

// POST /api/transactions/:ref/messages
export async function sendMessage(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  if (!tx.partyFor(req.user._id)) throw httpError(403, 'Only transaction parties can send messages');
  if (!req.body.body || !req.body.body.trim()) throw httpError(400, 'Message cannot be empty');
  const message = await Message.create({
    transactionRef: tx.ref,
    sender: req.user._id,
    senderName: req.user.name,
    body: req.body.body.trim(),
    attachments: req.body.attachments || [],
  });
  res.status(201).json({ message });
}

// GET /api/transactions/:ref/activity
export async function listActivity(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  const activity = await ActivityEvent.find({ transactionRef: tx.ref }).sort({ createdAt: 1 }).lean();
  res.json({ activity });
}

// GET /api/transactions/:ref/ledger
export async function listLedger(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  const entries = await LedgerEntry.find({ transactionRef: tx.ref }).sort({ createdAt: 1 }).lean();
  res.json({ entries });
}

// POST /api/transactions/:ref/release
export async function release(req, res) {
  const tx = await getTransactionForUser(req.params.ref, req.user);
  if (!tx.partyFor(req.user._id)) throw httpError(403, 'Only transaction parties can request release');
  const milestone = pickMilestone(tx, req.body.milestoneIndex);
  if (!milestone) throw httpError(404, 'Milestone not found');
  if (milestone.status !== 'RELEASE_PENDING') {
    throw httpError(409, `Milestone is not eligible for release (status: ${milestone.status})`);
  }
  const updated = await releaseMilestone(tx, milestone, req.user);
  await updated.populate('parties.user', 'name email identityVerified');
  res.json({ transaction: updated });
}
