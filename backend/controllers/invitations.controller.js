import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import { httpError } from '../utils/helpers.js';

// The counterparty is the party the creator did NOT create.
// Pre-acceptance the counterparty has accepted=false and user=null;
// post-accept it has user=<ObjectId> and accepted=true.
function counterpartyParty(tx) {
  return tx.parties.find((p) => p.accepted === false || !p.user);
}

// GET /api/invitations/:ref
// Public invitation view — works even if the recipient has no account yet.
export async function getInvitation(req, res) {
  const tx = await Transaction.findOne({ ref: req.params.ref })
    .populate('parties.user', 'name email')
    .lean();
  if (!tx) throw httpError(404, 'Invitation not found');
  const creator = tx.parties[0];
  const counterparty = tx.parties[1];
  res.json({
    invitation: {
      ref: tx.ref,
      title: tx.title,
      description: tx.description,
      type: tx.type,
      totalAmount: tx.totalAmount,
      currency: tx.currency,
      platformFee: tx.platformFee,
      status: tx.status,
      deadline: tx.deadline,
      inspectionHours: tx.inspectionHours,
      acceptanceCriteria: tx.acceptanceCriteria,
      creatorName: creator?.name || creator?.email,
      creatorEmail: creator?.email,
      counterparty: { name: counterparty?.name, email: counterparty?.email, accepted: counterparty?.accepted },
      milestones: tx.milestones.map((m) => ({ index: m.index, name: m.name, amount: m.amount, dueDate: m.dueDate })),
    },
  });
}

// POST /api/invitations/:ref/accept
// Accept an invitation. Works for both authenticated users and guests.
// For guests, an account is auto-created from the invited email.
export async function acceptInvitation(req, res) {
  const tx = await Transaction.findOne({ ref: req.params.ref });
  if (!tx) throw httpError(404, 'Invitation not found');
  if (tx.status !== 'INVITED') throw httpError(409, `This invitation is no longer pending (status: ${tx.status})`);

  const party = counterpartyParty(tx);
  if (!party) throw httpError(403, 'No counterparty slot found on this transaction');
  if (party.accepted) throw httpError(409, 'This invitation has already been accepted');

  let userId = req.user?._id;
  let userName = req.user?.name;

  // Creator can never accept their own invitation.
  if (userId && String(tx.creator) === String(userId)) {
    throw httpError(403, 'You created this transaction — you cannot accept your own invitation');
  }

  // Guest acceptance — create account from the invited email
  if (!userId) {
    const email = party.email;
    if (!email) throw httpError(400, 'Counterparty email not found');
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name: party.name || email.split('@')[0],
        email,
        password: req.body.password || Math.random().toString(36).slice(-12),
        role: 'user',
      });
    }
    userId = user._id;
    userName = user.name;
  } else {
    // Logged-in acceptance is only valid for the invited email address.
    const invitedEmail = String(party.email || '').toLowerCase();
    const viewerEmail = String(req.user.email || '').toLowerCase();
    const alreadyLinked = String(party.user || '') === String(userId);
    if (!alreadyLinked && invitedEmail && viewerEmail && invitedEmail !== viewerEmail) {
      throw httpError(403, `This invitation was sent to ${invitedEmail}. Log in with that email to accept it.`);
    }
  }

  party.user = userId;
  party.name = userName;
  party.hasAccount = true;
  party.accepted = true;
  tx.status = 'AWAITING_FUNDING';
  await tx.save();
  res.json({ transaction: tx });
}

// POST /api/invitations/:ref/decline
export async function declineInvitation(req, res) {
  const tx = await Transaction.findOne({ ref: req.params.ref });
  if (!tx) throw httpError(404, 'Invitation not found');
  if (tx.status !== 'INVITED') throw httpError(409, 'This invitation is no longer pending');

    const party = tx.parties.find((p) => p.role === 'seller' || !p.user || p.accepted === false);
  if (!party) throw httpError(403, 'No counterparty slot found');
  if (!req.body.reason) throw httpError(400, 'A decline reason is required');

  party.declineReason = req.body.reason;
  tx.status = 'DECLINED';
  await tx.save();
  res.json({ transaction: tx });
}
