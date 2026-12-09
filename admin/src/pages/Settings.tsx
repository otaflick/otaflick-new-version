import { FormEvent, useEffect, useState } from 'react';
import { api, formatNaira } from '../api';

interface Settings {
  freeFeePercent: number;
  proFeePercent: number;
  proFeeCap: number;
  proPrice1Month: number;
  proPrice6Months: number;
  proPrice12Months: number;
  referralCommissionPercent: number;
  courtFeePercent: number;
  defaultInspectionHours: number;
  minTransactionAmount: number;
  riskHighValueThreshold: number;
}

const FIELDS: [keyof Settings, string][] = [
  ['freeFeePercent', 'Free plan fee %'],
  ['proFeePercent', 'Pro plan fee %'],
  ['proFeeCap', 'Pro fee cap per transaction (₦)'],
  ['proPrice1Month', 'Pro price — 1 month (₦)'],
  ['proPrice6Months', 'Pro price — 6 months (₦)'],
  ['proPrice12Months', 'Pro price — 12 months (₦)'],
  ['referralCommissionPercent', 'Referral commission (% of first subscription)'],
  ['courtFeePercent', 'Online court fee (% of transaction, paid by each party)'],
  ['defaultInspectionHours', 'Default inspection period (hours)'],
  ['minTransactionAmount', 'Minimum transaction amount (₦)'],
  ['riskHighValueThreshold', 'High-value risk threshold (₦)'],
];

export default function Settings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [form, setForm] = useState<Settings | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ settings: Settings }>('/admin/settings')
      .then((d) => {
        setSettings(d.settings);
        setForm(d.settings);
      })
      .catch((e) => setError(e.message));
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const d = await api<{ settings: Settings }>('/admin/settings', {
        method: 'PUT',
        body: form,
      });
      setSettings(d.settings);
      setForm(d.settings);
      setMessage('Settings saved — change recorded in the audit log.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (error && !settings) {
    return <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>;
  }

  if (!form) {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        Loading settings…
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-900">Settings</h1>
      <p className="mt-1 text-sm text-slate-500">
        Platform-wide configuration. Changes are audited.
      </p>

      {message && (
        <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p>
      )}
      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <form onSubmit={save} className="mt-6 max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="space-y-4">
          {FIELDS.map(([key, label]) => (
            <label key={key} className="block text-sm font-medium text-slate-600">
              {label}
              <input
                type="number"
                step="any"
                className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: Number(e.target.value) })}
              />
            </label>
          ))}
        </div>

        <button
          disabled={busy}
          className="mt-6 rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-400 disabled:opacity-50"
        >
          {busy ? 'Saving…' : 'Save Settings'}
        </button>
      </form>

      {settings && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-navy-900">Current values</h2>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            {FIELDS.map(([key, label]) => (
              <div key={key} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <dt className="text-slate-500">{label}</dt>
                <dd className="font-semibold text-navy-900">
                  {key.includes('Amount') || key.includes('Price') || key.includes('Threshold') || key.includes('Cap')
                    ? formatNaira(settings[key])
                    : settings[key]}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
