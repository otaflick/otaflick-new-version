import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { formatNaira, timeAgo } from '../api';

export default function TransactionCard({ tx }) {
  const names = [...new Set((tx.parties || []).map((p) => p.name).filter(Boolean))];
  return (
    <Link
      to={`/app/transactions/${tx.ref}`}
      className="block rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-400 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-navy-900">{tx.title}</h3>
          <p className="mt-0.5 text-sm text-slate-500">{names.join(' ↔ ')}</p>
        </div>
        <StatusBadge status={tx.status} />
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-lg font-bold text-navy-900">{formatNaira(tx.totalAmount)}</span>
        <span className="text-xs text-slate-400">Last activity: {timeAgo(tx.updatedAt)}</span>
      </div>
    </Link>
  );
}
