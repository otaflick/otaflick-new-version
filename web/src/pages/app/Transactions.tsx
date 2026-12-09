import { useEffect, useState } from 'react';
import AppLayout from '../../components/AppLayout';
import TransactionCard from '../../components/TransactionCard';
import { api } from '../../api';

const TABS = ['All', 'Active', 'Awaiting Action', 'Completed', 'Disputed'];

const ACTIVE = ['ACCEPTED', 'AWAITING_FUNDING', 'FUNDED', 'IN_PROGRESS', 'SUBMITTED', 'INSPECTION', 'APPROVED', 'RELEASE_PENDING'];
const DISPUTED = ['DISPUTED', 'UNDER_REVIEW', 'RESOLUTION'];
const COMPLETED = ['RELEASED', 'REFUNDED'];

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [tab, setTab] = useState('All');

  useEffect(() => {
    api('/transactions').then((d) => setTransactions(d.transactions)).catch(() => {});
  }, []);

  const filtered = transactions.filter((tx) => {
    if (tab === 'All') return true;
    if (tab === 'Active') return ACTIVE.includes(tx.status);
    if (tab === 'Awaiting Action') return ['INVITED', 'AWAITING_FUNDING', 'SUBMITTED', 'INSPECTION'].includes(tx.status);
    if (tab === 'Completed') return COMPLETED.includes(tx.status);
    if (tab === 'Disputed') return DISPUTED.includes(tx.status);
    return true;
  });

  return (
    <AppLayout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-navy-900">Transactions</h1>
      </div>
      <div className="mt-6 flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === t ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {filtered.map((tx) => (
          <TransactionCard key={tx.ref} tx={tx} />
        ))}
      </div>
      {filtered.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-500">
          No transactions in this tab.
        </div>
      )}
    </AppLayout>
  );
}
