import { useEffect, useState } from 'react';
import { api, formatNaira, formatDateTime } from '../api';

interface TxParty {
  email: string;
  role: string;
}

interface AdminTransaction {
  _id: string;
  ref: string;
  title: string;
  amount: number;
  status: string;
  parties: TxParty[];
  createdAt: string;
}

export default function Transactions() {
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function load() {
    api<{ transactions: AdminTransaction[] }>('/admin/transactions')
      .then((d) => setTransactions(d.transactions))
      .catch((e) => setError(e.message));
  }

  useEffect(load, []);

  const filtered = transactions.filter(
    (t) =>
      !query ||
      [t.ref, t.title, ...(t.parties || []).map((p) => p.email)]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  async function markPaid(ref: string) {
    setError('');
    setMessage('');
    try {
      await api(`/admin/transactions/${ref}/mark-paid`, { method: 'POST' });
      setMessage(`Marked ${ref} as funded.`);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  // Manual payout — Otaflick holds no wallet, so after reviewing the job the
  // admin pays the seller out-of-band and records it here (audited).
  async function fundSeller(ref: string) {
    const note = window.prompt(
      `Payment reference / note for ${ref} (e.g. bank transfer reference).\n` +
      'This releases ALL active milestones to the seller and is recorded in the ledger and audit log.'
    );
    if (note === null) return; // cancelled
    if (!note.trim()) {
      setError('A payment reference/note is required to release funds.');
      return;
    }
    setError('');
    setMessage('');
    try {
      await api(`/admin/transactions/${ref}/manual-release`, {
        method: 'POST',
        body: { note: note.trim() },
      });
      setMessage(`Funds released for ${ref} — seller payout recorded.`);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function forceCancel(ref: string) {
    setError('');
    setMessage('');
    try {
      await api(`/admin/transactions/${ref}/cancel`, { method: 'POST' });
      setMessage(`Cancelled ${ref}.`);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-900">Transactions</h1>
      <p className="mt-1 text-sm text-slate-500">Search and manage all platform transactions.</p>

      <div className="mt-6">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by ref, title, or email…"
          className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
        />
      </div>

      {message && (
        <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p>
      )}
      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Ref</th>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Parties</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  No transactions found.
                </td>
              </tr>
            )}
            {filtered.map((t) => (
              <tr key={t._id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs text-navy-900">{t.ref}</td>
                <td className="px-4 py-3 text-slate-700">{t.title}</td>
                <td className="px-4 py-3 font-semibold text-navy-900">{formatNaira(t.amount)}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    {t.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">
                  {(t.parties || []).map((p) => p.email).join(', ')}
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(t.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    {t.status === 'AWAITING_FUNDING' && (
                      <button
                        onClick={() => markPaid(t.ref)}
                        className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100"
                      >
                        Mark paid
                      </button>
                    )}
                    {['FUNDED', 'IN_PROGRESS', 'SUBMITTED', 'INSPECTION', 'APPROVED', 'RELEASE_PENDING', 'DISPUTED', 'UNDER_REVIEW', 'PARTIALLY_RELEASED'].includes(t.status) && (
                      <button
                        onClick={() => fundSeller(t.ref)}
                        className="rounded-lg bg-navy-900 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-navy-800"
                        title="Record an out-of-band payout to the seller after review"
                      >
                        Fund seller
                      </button>
                    )}
                    <button
                      onClick={() => forceCancel(t.ref)}
                      className="rounded-lg bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 ring-1 ring-red-200 transition hover:bg-red-100"
                    >
                      Cancel
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
