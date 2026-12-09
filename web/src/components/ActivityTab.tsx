import { useEffect, useState } from 'react';
import { api, formatDateTime } from '../api';

const EVENT_ICONS = {
  TRANSACTION_CREATED: '📝', COUNTERPARTY_INVITED: '✉️', INVITATION_ACCEPTED: '🤝',
  INVITATION_DECLINED: '✖️', PAYMENT_INITIALIZED: '💳', ESCROW_FUNDED: '🔒',
  MILESTONE_SUBMITTED: '📦', MILESTONE_APPROVED: '✅', REVISION_REQUESTED: '🔁',
  PAYOUT_REQUESTED: '🏦', PAYOUT_CONFIRMED: '💸', MILESTONE_RELEASED: '🔓',
  TRANSACTION_RELEASED: '🎉', DISPUTE_OPENED: '⚠️', DISPUTE_RESPONSE: '🗣️',
  DISPUTE_RESOLVED: '⚖️',
};

const EVENT_LABELS = {
  TRANSACTION_CREATED: 'Transaction created', COUNTERPARTY_INVITED: 'Counterparty invited', INVITATION_ACCEPTED: 'Invitation accepted',
  INVITATION_DECLINED: 'Invitation declined', PAYMENT_INITIALIZED: 'Payment initialized', ESCROW_FUNDED: 'Escrow funded',
  MILESTONE_SUBMITTED: 'Milestone submitted', MILESTONE_APPROVED: 'Milestone approved', REVISION_REQUESTED: 'Revision requested',
  PAYOUT_REQUESTED: 'Payout requested', PAYOUT_CONFIRMED: 'Payout confirmed', MILESTONE_RELEASED: 'Milestone released',
  TRANSACTION_RELEASED: 'Transaction released', DISPUTE_OPENED: 'Dispute opened', DISPUTE_RESPONSE: 'Dispute response',
  DISPUTE_RESOLVED: 'Dispute resolved',
};

export default function ActivityTab({ txRef }) {
  const [activity, setActivity] = useState([]);

  useEffect(() => {
    api(`/transactions/${txRef}/activity`).then((d) => setActivity(d.activity)).catch(() => {});
  }, [txRef]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="font-bold text-navy-900">Activity timeline</h2>
      <p className="text-xs text-slate-400">Every important transaction event is recorded here.</p>
      <div className="mt-6 space-y-0">
        {activity.map((a, i) => (
          <div key={a._id} className="relative flex gap-4 pb-6 last:pb-0">
            {i < activity.length - 1 && <div className="absolute left-[15px] top-8 h-full w-px bg-slate-200" />}
            <span className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm">
              {EVENT_ICONS[a.type] || '•'}
            </span>
            <div>
              <p className="text-sm font-medium text-navy-900">{a.message}</p>
              <p className="mt-0.5 text-xs text-slate-400">
                {formatDateTime(a.createdAt)}{a.actorName ? ` · ${a.actorName}` : ''}
              </p>
            </div>
          </div>
        ))}
        {activity.length === 0 && <p className="py-8 text-center text-sm text-slate-400">No activity yet.</p>}
      </div>
    </div>
  );
}
