import { formatNaira, formatDateTime } from '../api';

export function OverviewPanel({ tx, amBuyer }) {
  const buyer = tx.parties?.find((p) => p.role === 'buyer');
  const seller = tx.parties?.find((p) => p.role === 'seller');
  const released = tx.milestones.filter((m) => m.status === 'RELEASED').length;
  const progress = tx.milestones.length ? (released / tx.milestones.length) * 100 : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
        <h2 className="font-bold text-navy-900">Progress</h2>
        <div className="mt-3 h-3 rounded-full bg-slate-100">
          <div className="h-3 rounded-full bg-gradient-to-r from-brand-500 to-accent-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-sm text-slate-500">{released} of {tx.milestones.length} milestones released</p>

        <h2 className="mt-6 font-bold text-navy-900">Description</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{tx.description || '—'}</p>

        {tx.funding?.paidAt && (
          <>
            <h2 className="mt-6 font-bold text-navy-900">Funding</h2>
            <p className="mt-2 text-sm text-slate-600">
              Funded {formatDateTime(tx.funding.paidAt)} via {tx.funding.provider} ({tx.funding.reference})
            </p>
          </>
        )}
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xs font-semibold text-slate-400">CLIENT / BUYER</h2>
          <p className="mt-1 font-semibold text-navy-900">{buyer?.name}</p>
          <p className="text-xs text-slate-500">{buyer?.email}</p>
          <h2 className="mt-4 text-xs font-semibold text-slate-400">PROVIDER / SELLER</h2>
          <p className="mt-1 font-semibold text-navy-900">{seller?.name}</p>
          <p className="text-xs text-slate-500">{seller?.email}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-sm">
          <div className="flex justify-between"><span className="text-slate-500">Created</span><span>{formatDateTime(tx.createdAt)}</span></div>
          <div className="mt-2 flex justify-between"><span className="text-slate-500">Deadline</span><span>{tx.deadline ? new Date(tx.deadline).toLocaleDateString() : '—'}</span></div>
          <div className="mt-2 flex justify-between"><span className="text-slate-500">Inspection</span><span>{tx.inspectionHours} hours</span></div>
          <div className="mt-2 flex justify-between"><span className="text-slate-500">Currency</span><span>{tx.currency}</span></div>
        </div>
        {amBuyer && (
          <div className="rounded-2xl bg-amber-50 p-4 text-xs text-amber-700">
            <strong>What happens next?</strong> Once a milestone is submitted, review it during the inspection period: Approve → Release, request a revision, or open a dispute.
          </div>
        )}
      </div>
    </div>
  );
}

export function AgreementPanel({ tx }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="font-bold text-navy-900">Agreement</h2>
      <dl className="mt-4 space-y-3 text-sm">
        <div><dt className="text-xs font-semibold text-slate-400">TRANSACTION TITLE</dt><dd className="mt-1">{tx.title}</dd></div>
        <div><dt className="text-xs font-semibold text-slate-400">DESCRIPTION / REQUIREMENTS</dt><dd className="mt-1 whitespace-pre-wrap">{tx.description || '—'}</dd></div>
        <div><dt className="text-xs font-semibold text-slate-400">ACCEPTANCE CRITERIA</dt><dd className="mt-1 whitespace-pre-wrap">{tx.acceptanceCriteria || '—'}</dd></div>
        <div><dt className="text-xs font-semibold text-slate-400">TOTAL AMOUNT</dt><dd className="mt-1">{formatNaira(tx.totalAmount)} {tx.currency}</dd></div>
        <div><dt className="text-xs font-semibold text-slate-400">PLATFORM FEE</dt><dd className="mt-1">{formatNaira(tx.platformFee)} ({tx.platformFeePercent}%)</dd></div>
        <div><dt className="text-xs font-semibold text-slate-400">INSPECTION PERIOD</dt><dd className="mt-1">{tx.inspectionHours} hours after submission</dd></div>
        <div><dt className="text-xs font-semibold text-slate-400">DEADLINE</dt><dd className="mt-1">{tx.deadline ? new Date(tx.deadline).toLocaleDateString() : '—'}</dd></div>
      </dl>
      <p className="mt-4 text-xs text-slate-400">
        These terms are stored with the transaction and preserved for the audit trail. Changes require explicit approval from both parties.
      </p>
    </div>
  );
}
