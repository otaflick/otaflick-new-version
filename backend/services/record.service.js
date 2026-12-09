import LedgerEntry from '../models/LedgerEntry.js';
import ActivityEvent from '../models/ActivityEvent.js';
import AuditLog from '../models/AuditLog.js';

// Every financial event is recorded as an immutable ledger entry.
export async function recordLedger({ transactionRef, type, amount, currency = 'NGN', direction, reference, relatedPayment, meta }) {
  return LedgerEntry.create({
    transactionRef, type, amount, currency, direction, reference, relatedPayment, meta,
  });
}

export async function logActivity({ transactionRef, type, actor = null, actorName = null, message, meta }) {
  return ActivityEvent.create({ transactionRef, type, actor, actorName, message, meta });
}

export async function logAudit({ actor, actorEmail, action, target, reason, meta }) {
  return AuditLog.create({ actor, actorEmail, action, target, reason, meta });
}
