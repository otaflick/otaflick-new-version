import { useEffect, useState } from 'react';
import AppLayout from '../../components/AppLayout';
import { api, formatDateTime } from '../../api';

interface WalletEntry {
  id: string;
  type: 'INIT' | 'CREDIT' | 'DEBIT';
  amount: number;
  balanceAfter: number;
  description?: string;
  reference?: string;
  createdAt: string;
  byAdmin?: boolean;
}

interface WalletData {
  balance: number;
  entries: WalletEntry[];
}

export default function Wallet() {
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [filter, setFilter] = useState<'all' | 'CREDIT' | 'DEBIT'>('all');
  const [requesting, setRequesting] = useState(false);

  function load() {
    api<WalletData>('/transactions/wallet').then(setWallet).catch((e) => setError(e.message));
  }
  useEffect(load, []);

  async function requestPayout() {
    if (!wallet || wallet.balance <= 0) return;
    setRequesting(true); setError(''); setSuccess('');
    try {
      await api('/transactions/wallet/payout-request', { method: 'POST', body: { amount: wallet.balance } });
      setSuccess('Payout request submitted. Admin processes daily by 11:00 AM.');
      load();
    } catch (err: any) { setError(err.message); }
    finally { setRequesting(false); }
  }

  const filtered = wallet?.entries?.filter((e) => filter === 'all' || e.type === filter) || [];
  const totalCredits = wallet?.entries?.filter((e) => e.type === 'CREDIT').reduce((s, e) => s + e.amount, 0) || 0;
  const totalDebits = wallet?.entries?.filter((e) => e.type === 'DEBIT').reduce((s, e) => s + e.amount, 0) || 0;

  return (
    <AppLayout>
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Wallet</h1>
        <p className="mt-1 text-sm text-slate-500">Your Otaflick balance — funds held securely in escrow until delivery.</p>
        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        {success && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{success}</p>}
        <div className="mt-6 rounded-3xl bg-gradient-to-br from-brand-600 via-brand-500 to-accent-500 p-7 text-white shadow-xl shadow-brand-600/20 ring-1 ring-brand-600/30">
          <p className="text-sm font-medium text-navy-200">Available Balance</p>
          <p className="mt-2 text-4xl font-bold">₦{(wallet?.balance ?? 0).toLocaleString('en-NG')}</p>
          <div className="mt-4 flex gap-6 text-sm">
            <div><p className="text-navy-300">Total Credits</p><p className="font-semibold text-emerald-300">+₦{totalCredits.toLocaleString('en-NG')}</p></div>
            <div><p className="text-navy-300">Total Debits</p><p className="font-semibold text-red-300">-₦{totalDebits.toLocaleString('en-NG')}</p></div>
          </div>
          <button disabled={requesting || (wallet?.balance ?? 0) <= 0} onClick={requestPayout} className="mt-4 w-full rounded-lg bg-emerald-400 py-2.5 text-sm font-semibold text-navy-900 transition hover:bg-emerald-300 disabled:opacity-50">
            {requesting ? 'Submitting…' : 'Request Payout'}
          </button>
          <p className="mt-2 text-center text-xs text-navy-300">Admin processes payouts daily by 11:00 AM</p>
        </div>
        <div className="mt-6 flex gap-2">
          {(['all', 'CREDIT', 'DEBIT'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-4 py-2 text-sm font-medium transition ${filter === f ? 'bg-navy-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300'}`}>
              {f === 'all' ? 'All' : f === 'CREDIT' ? 'Credits' : 'Debits'}
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="grid grid-cols-12 gap-2 border-b border-slate-100 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <div className="col-span-2">Date</div><div className="col-span-1">Type</div><div className="col-span-5">Description</div><div className="col-span-2 text-right">Amount</div><div className="col-span-2 text-right">Balance</div>
          </div>
          {filtered.length === 0 && <div className="px-4 py-12 text-center text-sm text-slate-400">No wallet transactions yet.</div>}
          {filtered.map((e) => (
            <div key={e.id} className="grid grid-cols-12 gap-2 border-b border-slate-50 px-4 py-3 text-sm last:border-0">
              <div className="col-span-2 text-xs text-slate-500">{formatDateTime(e.createdAt)}</div>
              <div className="col-span-1"><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${e.type === 'CREDIT' ? 'bg-emerald-50 text-emerald-700' : e.type === 'INIT' ? 'bg-slate-100 text-slate-600' : 'bg-red-50 text-red-700'}`}>{e.type === 'CREDIT' ? 'CR' : e.type === 'INIT' ? 'INIT' : 'DR'}</span></div>
              <div className="col-span-5 truncate text-slate-700" title={e.description}>{e.description || '—'}{e.reference && <span className="ml-1 text-xs text-slate-400">({e.reference})</span>}</div>
              <div className={`col-span-2 text-right font-semibold ${e.type === 'CREDIT' ? 'text-emerald-600' : e.type === 'INIT' ? 'text-slate-400' : 'text-red-600'}`}>{e.type === 'CREDIT' ? '+' : e.type === 'INIT' ? '' : '-'}₦{e.amount.toLocaleString('en-NG')}</div>
              <div className="col-span-2 text-right text-slate-500">₦{(e.balanceAfter || 0).toLocaleString('en-NG')}</div>
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
