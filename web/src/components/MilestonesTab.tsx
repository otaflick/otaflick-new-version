import StatusBadge from './StatusBadge';
import MilestoneActions from './MilestoneActions';
import { formatNaira } from '../api';

export default function MilestonesTab({ tx, amBuyer, amSeller, onChanged, onDisputeOpened }) {
  return (
    <div className="space-y-4">
      {tx.milestones.map((m) => (
        <div key={m.index} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-xs font-bold text-white">M{m.index}</span>
              <div>
                <h3 className="font-bold text-navy-900">{m.name}</h3>
                {m.description && <p className="text-xs text-slate-500">{m.description}</p>}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold text-navy-900">{formatNaira(m.amount)}</span>
              <StatusBadge status={m.status} />
            </div>
          </div>
          {m.dueDate && <p className="mt-2 text-xs text-slate-400">Due: {new Date(m.dueDate).toLocaleDateString()}</p>}
          {m.submission?.submittedAt && (
            <div className="mt-3 rounded-xl bg-slate-50 p-4 text-sm">
              <p className="text-xs font-semibold text-slate-500">SUBMITTED {new Date(m.submission.submittedAt).toLocaleString()}</p>
              <p className="mt-1 text-slate-700">{m.submission.message}</p>
              {m.submission.links?.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {m.submission.links.map((l) => (
                    <li key={l}><a href={l} target="_blank" rel="noreferrer" className="text-brand-500 hover:underline">{l}</a></li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <div className="mt-4">
            <MilestoneActions tx={tx} milestone={m} amBuyer={amBuyer} amSeller={amSeller} onChanged={onChanged} onDisputeOpened={onDisputeOpened} />
          </div>
        </div>
      ))}
    </div>
  );
}
