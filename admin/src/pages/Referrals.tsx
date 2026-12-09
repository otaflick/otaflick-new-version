import { useEffect, useState } from 'react';
import { api, formatNaira, formatDateTime } from '../api';

interface Referrer {
  id: string;
  name: string;
  email: string;
  referralCode: string;
  totalReferrals: number;
  referralEarnings: number;
  plan: string;
  createdAt: string;
}

interface ReferralRow {
  id: string;
  code: string;
  plan?: string;
  amountPaid: number;
  commission: number;
  createdAt: string;
  referrer?: { name: string; email: string } | null;
  subscriber?: { name: string; email: string } | null;
}

interface ReferralData {
  totals: { referrers: number; referrals: number; commissionsPaid: number };
  users: Referrer[];
  referrals: ReferralRow[];
}

export default function Referrals() {
  const [data, setData] = useState<ReferralData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api<ReferralData>('/admin/referrals')
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const topReferrers = (data?.users || [])
    .filter((u) => (u.totalReferrals || 0) > 0)
    .slice(0, 10);

  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-900">Referrals</h1>
      <p className="mt-1 text-sm text-slate-500">
        Every user has a referral code and earns a percentage of a referred user&apos;s first
        PRO subscription — credited to their wallet.
      </p>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      {/* Summary */}
      {data && (
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            ['Active referrers', data.totals.referrers],
            ['Total referrals', data.totals.referrals],
            ['Commissions paid', formatNaira(data.totals.commissionsPaid)],
          ].map(([label, value]) => (
            <div key={label as string} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-1 text-2xl font-bold text-navy-900">{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Top referrers */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-bold text-navy-900">Top referrers</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3 text-right">Referrals</th>
                <th className="px-4 py-3 text-right">Earnings</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>
              ) : topReferrers.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">No referrals yet.</td></tr>
              ) : (
                topReferrers.map((u) => (
                  <tr key={u.id} className="border-t border-slate-100">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy-900">{u.name}</p>
                      <p className="text-xs text-slate-400">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-xs font-bold text-navy-900">{u.referralCode}</span>
                    </td>
                    <td className="px-4 py-3 text-right">{u.totalReferrals}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-600">{formatNaira(u.referralEarnings)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent referral events */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-bold text-navy-900">Recent referral rewards</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Referrer</th>
                <th className="px-4 py-3">Subscribed user</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3 text-right">Amount paid</th>
                <th className="px-4 py-3 text-right">Commission</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {(data?.referrals || []).length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No referral rewards yet.</td></tr>
              ) : (
                (data?.referrals || []).map((r) => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy-900">{r.referrer?.name || '—'}</p>
                      <p className="font-mono text-xs text-slate-400">{r.code}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-navy-900">{r.subscriber?.name || '—'}</p>
                      <p className="text-xs text-slate-400">{r.subscriber?.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs uppercase text-slate-500">{r.plan || '—'}</td>
                    <td className="px-4 py-3 text-right">{formatNaira(r.amountPaid)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-600">{formatNaira(r.commission)}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{formatDateTime(r.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
