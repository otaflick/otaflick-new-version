import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../../components/Logo';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api';

const PLANS = [
  { id: 'free', name: 'FREE', fee: '5%', price: '₦0', note: 'Standard platform fee' },
  { id: 'pro', name: 'PRO', fee: '3% (cap ₦4,500)', price: 'from ₦1,000/mo', note: 'Lower fees + priority support' },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [referralCode, setReferralCode] = useState('');
  const [referralStatus, setReferralStatus] = useState<{ valid: boolean; message: string } | null>(null);
  const [checkingCode, setCheckingCode] = useState(false);
  const [plan, setPlan] = useState('free');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const from = location.state?.from;

  async function checkCode(code: string) {
    setCheckingCode(true);
    try {
      const r = await api(`/settings/referrals/check?code=${encodeURIComponent(code.trim())}`);
      setReferralStatus(r.valid ? { valid: true, message: `✓ Valid code — ${r.referrer?.name || 'a user'} will earn a reward when you subscribe` } : { valid: false, message: '✗ ' + (r.message || 'Invalid or inactive code') });
    } catch { setReferralStatus(null); }
    finally { setCheckingCode(false); }
  }

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register({ ...form, referralCode: referralCode.trim() || undefined });
      // PRO requires choosing a subscription length — send them to Profile.
      navigate(plan === 'pro' ? '/app/profile' : (from || '/app'));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const input = 'input';

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-20">
      <div className="mb-10 flex justify-center"><Logo /></div>
      <div className="card p-8">
        <h1 className="font-display text-2xl font-bold text-navy-900">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500">One account. Buyer, seller, client or freelancer — your role depends on the transaction.</p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <input required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} />
          <input required type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={input} />
          <input placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={input} />
          <input required type="password" minLength={8} placeholder="Password (min. 8 characters)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={input} />

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <label className="text-sm font-semibold text-amber-800">🎁 Have a referral code?</label>
            <p className="mt-0.5 text-xs text-amber-600">Enter a friend&apos;s code — they earn 40% of your first PRO subscription.</p>
            <div className="relative mt-2">
              <input
                type="text"
                placeholder="e.g. OTF-1A2B3C"
                value={referralCode}
                onChange={(e) => { setReferralCode(e.target.value.toUpperCase()); checkCode(e.target.value.toUpperCase()); }}
                className={`${input} pr-10 border-amber-200 bg-white`}
              />
              {checkingCode && <span className="absolute right-3 top-3 text-xs text-slate-400">Checking...</span>}
            </div>
            {referralStatus && (
              <p className={`mt-1 text-xs font-medium ${referralStatus.valid ? 'text-emerald-600' : 'text-red-500'}`}>{referralStatus.message}</p>
            )}
          </div>

          <div>
            <p className="text-sm font-semibold text-navy-900">Choose your plan</p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {PLANS.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => setPlan(p.id)}
                  className={`rounded-xl border p-3 text-left transition ${plan === p.id ? 'border-brand-500 bg-brand-500/5 ring-1 ring-brand-500' : 'border-slate-200 bg-white hover:border-slate-300'}`}
                >
                  <p className="text-xs font-bold tracking-wide text-navy-900">{p.name}</p>
                  <p className="mt-1 text-sm font-extrabold text-navy-900">{p.fee}<span className="text-xs font-normal text-slate-400"> platform fee</span></p>
                  <p className="text-xs text-slate-500">{p.price} — {p.note}</p>
                </button>
              ))}
            </div>
          </div>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
          <button disabled={busy} className="btn-primary w-full py-3 disabled:opacity-50">
            {busy ? 'Creating account…' : 'Create Account'}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-500">
          Already have an account? <Link to="/login" state={from ? { from } : undefined} className="font-semibold text-brand-500 hover:underline">Login</Link>
        </p>
      </div>
    </div>
  );
}
