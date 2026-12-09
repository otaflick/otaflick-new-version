import { useEffect, useState } from 'react';
import { api, formatNaira, formatDateTime } from '../api';

interface Payout {
  _id: string;
  id: string;
  amount: number;
  status: string;
  note?: string;
  createdAt: string;
  user?: { name?: string; email?: string };
}

export default function Payouts() {
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  function load() {
    api<{ payouts: Payout[] }>('/admin/payouts').then((d) => setPayouts(d.payouts)).catch((e) => setError(e.message));
  }
  useEffect(load, []);

  async function process(id: string, note: string) {
    setBusy(id); setError(''); setMessage('');
    try {
      await api(`/admin/payouts/${id}/process`, { method: 'POST', body: { note } });
      setMessage('Payout processed — user wallet debited.');
      load();
    } catch (err: any) { setError(err.message); }
    finally { setBusy(''); }
  }

  const pending = payouts.filter((p) => p.status === 'PENDING');
  const processed = payouts.filter((p) => p.status === 'PAID');

  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-900">Payouts</h1>
      <p className="mt-1 text-sm text-slate-500">
        Users request payouts from their wallet. Process daily by 11:00 AM via bank transfer, then mark as paid here.
      </p>

      {message && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p>}
      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      {/* Pending */}
      <div className="mt-6">
        <h2 className="font-bold text-navy-900">Pending ({pending.length})</h2>
        <div className="mt-3 space-y-3">
          {pending.length === 0 && <p className="text-sm text-slate-400">No pending payouts.</p>}
          {pending.map((p) => (
            <div key={p._id} className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-navy-900">{p.user?.name || p.user?.email || 'Unknown user'}</p>
                  <p className="text-xs text-slate-500">{formatDateTime(p.createdAt)}</p>
                </div>
                <p className="text-xl font-bold text-navy-900">{formatNaira(p.amount)}</p>
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  id={`note-${p._id}`}
                  placeholder="Bank transfer reference (e.g. UBA-12345)"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
                <button
                  disabled={busy === p._id}
                  onClick={() => {
                    const note = (document.getElementById(`note-${p._id}`) as HTMLInputElement)?.value || 'Paid via bank transfer';
                    process(p._id, note);
                  }}
                  className="shrink-0 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {busy === p._id ? 'Processing…' : 'Mark Paid'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Processed */}
      <div className="mt-8">
        <h2 className="font-bold text-navy-900">Processed ({processed.length})</h2>
        <div className="mt-3 space-y-2">
          {processed.length === 0 && <p className="text-sm text-slate-400">No processed payouts yet.</p>}
          {processed.map((p) => (
            <div key={p._id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-sm">
              <div>
                <p className="font-medium text-navy-900">{p.user?.name || p.user?.email}</p>
                <p className="text-xs text-slate-400">{p.note || '—'} · {formatDateTime(p.createdAt)}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-emerald-600">{formatNaira(p.amount)}</p>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">PAID</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}