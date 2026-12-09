import { useEffect, useState } from 'react';
import { api, formatNaira } from '../api';

interface Overview {
  totalVolume: number;
  platformRevenue: number;
  activeProtected: number;
  pendingFunding: number;
  pendingReleases: number;
  disputedAmount: number;
  refundedAmount: number;
  netContribution: number;
  openDisputes: number;
  activeUsers: number;
  proUsers: number;
}

const CARDS: [keyof Overview, string][] = [
  ['totalVolume', 'Total Volume'],
  ['platformRevenue', 'Platform Revenue'],
  ['activeProtected', 'Active Protected'],
  ['pendingFunding', 'Pending Funding'],
  ['pendingReleases', 'Pending Releases'],
  ['disputedAmount', 'Disputed Amount'],
  ['refundedAmount', 'Refunded Amount'],
  ['netContribution', 'Net Contribution'],
  ['openDisputes', 'Open Disputes'],
  ['activeUsers', 'Users'],
  ['proUsers', 'Pro Users'],
];

const MONEY_KEYS = new Set(['totalVolume', 'platformRevenue', 'pendingFunding', 'disputedAmount', 'refundedAmount', 'netContribution']);

export default function Dashboard() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<{ overview: Overview }>('/admin/overview')
      .then((d) => setOverview(d.overview))
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>;
  }

  if (!overview) {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        Loading overview…
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-900">Overview</h1>
      <p className="mt-1 text-sm text-slate-500">Platform health at a glance.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CARDS.map(([key, label]) => (
          <div key={key} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-xl font-extrabold text-navy-900">
              {MONEY_KEYS.has(key) ? formatNaira(overview[key]) : String(overview[key])}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
