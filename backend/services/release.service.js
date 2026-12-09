import { getPaymentService } from './payment.service.js';
import { assertTransition, TRANSACTION_TRANSITIONS, MILESTONE_TRANSITIONS } from './stateMachine.service.js';
import { recordLedger, logActivity } from './record.service.js';

// Release conditions are checked server-side. Otaflick holds no wallet at the
// provider level: when a milestone is released, the seller's PLATFORM WALLET is
// credited. Payouts from the wallet to the seller's bank account are processed
// by admin (fully audited).
export async function releaseMilestone(tx, milestone, actor) {
  assertTransition(MILESTONE_TRANSITIONS, milestone.status, 'RELEASED');

  const Transaction = (await import('../models/Transaction.js')).default;
  await tx.populate('parties.user', 'name email walletBalance');
  const sellerParty = tx.parties.find((p) => p.role === 'seller');

  milestone.status = 'RELEASED';
  milestone.releasedAt = new Date();
  await tx.save();

  await recordLedger({
    transactionRef: tx.ref,
    type: 'RELEASE',
    amount: milestone.amount,
    currency: tx.currency,
    direction: 'DEBIT',
    reference: `${tx.ref}-M${milestone.index}`,
    meta: { milestone: milestone.index },
  });

  // Successful transaction → credit the seller's platform wallet.
  if (sellerParty?.user?._id) {
    const { creditWallet } = await import('./wallet.service.js');
    const balance = await creditWallet(sellerParty.user._id, milestone.amount, {
      reference: `${tx.ref}-M${milestone.index}`,
      description: `Milestone ${milestone.index} released — ${tx.title}`,
    });
    await logActivity({
      transactionRef: tx.ref,
      type: 'PAYOUT_CONFIRMED',
      actor: actor?._id || null,
      actorName: actor?.name || null,
      message: `Milestone ${milestone.index} released — ${tx.currency} ${milestone.amount.toLocaleString()} credited to seller wallet (balance: ${tx.currency} ${balance.toLocaleString()})`,
      meta: { milestone: milestone.index, walletBalance: balance },
    });
  }

  // Transaction becomes RELEASED only when every milestone has been released.
  const allReleased = tx.milestones.every((m) => m.status === 'RELEASED' || m.status === 'REFUNDED' || m.status === 'CANCELLED');
  const anyReleased = tx.milestones.some((m) => m.status === 'RELEASED');
  if (allReleased && canGo(tx.status, 'RELEASED')) {
    tx.status = 'RELEASED';
    await tx.save();
    await logActivity({ transactionRef: tx.ref, type: 'TRANSACTION_RELEASED', message: 'All milestones released — transaction completed' });
  } else if (anyReleased && tx.status !== 'PARTIALLY_RELEASED' && canGo(tx.status, 'PARTIALLY_RELEASED')) {
    tx.status = 'PARTIALLY_RELEASED';
    await tx.save();
  }
  return tx;
}

function canGo(from, to) {
  return TRANSACTION_TRANSITIONS[from]?.includes(to);
}
