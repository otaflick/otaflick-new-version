import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/AppLayout';
import TransactionCard from '../../components/TransactionCard';
import { api, formatNaira } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    api('/transactions').then((d) => setTransactions(d.transactions)).catch(() => {});
  }, []);

  const me = user?.name?.split(' ')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const active = transactions.filter((t) => !['RELEASED', 'REFUNDED', 'DECLINED', 'CANCELLED'].includes(t.status));
  const awaitingAction = transactions.filter((t) => ['INVITED', 'AWAITING_FUNDING', 'INSPECTION', 'SUBMITTED'].includes(t.status));
  const completed = transactions.filter((t) => ['RELEASED', 'REFUNDED'].includes(t.status));
  const protectedAmount = transactions
    .filter((t) => ['FUNDED', 'IN_PROGRESS', 'SUBMITTED', 'INSPECTION', 'APPROVED', 'RELEASE_PENDING', 'DISPUTED', 'UNDER_REVIEW'].includes(t.status))
    .reduce((a, t) => a + t.totalAmount, 0);

  return (
    <AppLayout>
      {/* Welcome banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-500 to-accent-500 p-8 text-white shadow-xl shadow-brand-600/20">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/15 blur-3xl" />
        <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-navy-950/15 blur-2xl" />
        <div className="relative">
          <p className="text-sm font-medium text-brand-100">{greeting}</p>
          <h1 className="mt-1 text-3xl font-bold">{me}</h1>
          <p className="mt-2 max-w-md text-sm text-slate-300">
            {protectedAmount > 0
              ? `You have ${formatNaira(protectedAmount)} protected in active transactions.`
              : 'Start your first transaction to protect your trade.'}
          </p>
          <Link
            to="/app/transactions/new"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-500 px-5 py-2.5 text-sm font-semibold shadow-lg shadow-blue-500/25 transition hover:bg-blue-400"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            New Transaction
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Protected', formatNaira(protectedAmount), 'bg-emerald-50 text-emerald-700 border-emerald-200'],
          ['Active', active.length, 'bg-blue-50 text-blue-700 border-blue-200'],
          ['Action needed', awaitingAction.length, 'bg-amber-50 text-amber-700 border-amber-200'],
          ['Completed', completed.length, 'bg-slate-50 text-slate-700 border-slate-200'],
        ].map(([label, value, colors]) => (
          <div key={label} className={`rounded-xl border p-5 ${colors}`}>
            <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</p>
            <p className="mt-1 text-2xl font-extrabold">{value}</p>
          </div>
        ))}
      </div>

      {/* Recent transactions */}
      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-lg font-bold text-navy-900">Recent transactions</h2>
        <Link to="/app/transactions" className="text-sm font-semibold text-blue-600 hover:underline">View all →</Link>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {transactions.slice(0, 6).map((tx) => (
          <TransactionCard key={tx.ref} tx={tx} />
        ))}
      </div>
      {transactions.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 p-12 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-navy-900/5">
            <svg className="h-8 w-8 text-navy-900/40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          </div>
          <p className="font-medium text-slate-600">No transactions yet</p>
          <p className="mt-1 text-sm text-slate-400">Create your first transaction to get started.</p>
          <Link to="/app/transactions/new" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800">
            + Create Transaction
          </Link>
        </div>
      )}
    </AppLayout>
  );
}
