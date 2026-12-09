import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AppLayout from '../../components/AppLayout';
import { useAuth } from '../../context/AuthContext';
import { api, formatDateTime, formatNaira } from '../../api';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [saved, setSaved] = useState(searchParams.get('upgraded') === '1');
  const [upgrading, setUpgrading] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [phoneCode, setPhoneCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [idType, setIdType] = useState('NIN');
  const [idNumber, setIdNumber] = useState('');
  // Payout bank account (verified via Paystack)
  const [banks, setBanks] = useState<any[]>([]);
  const [bankCode, setBankCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [resolvedName, setResolvedName] = useState('');
  const [payoutAccount, setPayoutAccount] = useState<any>(null);
  const [showBankForm, setShowBankForm] = useState(false);
  const [bankVerifying, setBankVerifying] = useState(false);
  const [bankSaving, setBankSaving] = useState(false);
  const [bankError, setBankError] = useState('');
  const [bankSaved, setBankSaved] = useState('');
  // PRO pricing, referral code & refer-a-friend stats
  const [pricing, setPricing] = useState<any>(null);
  const [wallet, setWallet] = useState<any>(null);
  const [duration, setDuration] = useState('1month');
  const [referralCode, setReferralCode] = useState('');
  const [codeChecking, setCodeChecking] = useState(false);
  const [codeValid, setCodeValid] = useState(false);
  const [codeInfo, setCodeInfo] = useState<any>(null);
  const [codeError, setCodeError] = useState('');
  const [myReferral, setMyReferral] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  const TIERS = [
    { id: '1month', label: '1 month', price: pricing?.proPrice1Month ?? 1000 },
    { id: '6months', label: '6 months', price: pricing?.proPrice6Months ?? 4000 },
    { id: '12months', label: '12 months', price: pricing?.proPrice12Months ?? 7000 },
  ];
  const selectedTier = TIERS.find((t) => t.id === duration) || TIERS[0];

  // Returning from the payment provider after a PRO upgrade — refresh the
  // user so the new plan shows, and clean the query string.
  useEffect(() => {
    if (searchParams.get('upgraded') === '1') {
      refreshUser();
      setSearchParams({}, { replace: true });
    }
  }, []);

  // Load the saved payout account, the Paystack bank list, and public pricing.
  useEffect(() => {
    api('/payments/bank-account').then((d: any) => setPayoutAccount(d.payoutAccount)).catch(() => {});
    api('/payments/banks').then((d: any) => setBanks(d.banks || [])).catch(() => {});
    api('/settings/public').then((d: any) => setPricing(d.pricing)).catch(() => {});
    api('/transactions/wallet').then((d: any) => setWallet(d)).catch(() => {});
    api('/referrals/me').then((d: any) => setMyReferral(d.referral)).catch(() => {});
  }, []);

  async function resolveAccount() {
    setBankVerifying(true);
    setBankError('');
    try {
      const d = await api('/payments/bank/resolve', {
        method: 'POST',
        body: { accountNumber, bankCode },
      });
      setResolvedName(d.account.account_name);
    } catch (err: any) {
      setBankError(err.message);
    } finally {
      setBankVerifying(false);
    }
  }

  async function saveAccount() {
    setBankSaving(true);
    setBankError('');
    try {
      const bankName = banks.find((b: any) => b.code === bankCode)?.name || '';
      const d = await api('/payments/bank-account', {
        method: 'POST',
        body: { accountNumber, bankCode, bankName },
      });
      setPayoutAccount(d.payoutAccount);
      setBankSaved(d.message || 'Payout account verified and saved');
      setResolvedName('');
      setAccountNumber('');
      setShowBankForm(false);
    } catch (err: any) {
      setBankError(err.message);
    } finally {
      setBankSaving(false);
    }
  }

  if (!user) return null;

  async function upgrade() {
    setUpgrading(true);
    setError('');
    try {
      const d = await api('/subscriptions/upgrade', {
        method: 'POST',
        body: { plan: 'pro', duration, referralCode: codeValid ? referralCode.trim() : undefined },
      });
      if (d.checkoutUrl) {
        window.location.href = d.checkoutUrl;
      } else {
        await refreshUser();
        setSaved(true);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUpgrading(false);
    }
  }

  async function checkReferral() {
    if (!referralCode.trim()) return;
    setCodeChecking(true);
    setCodeError('');
    setCodeValid(false);
    setCodeInfo(null);
    try {
      const d = await api(`/settings/referrals/check?code=${encodeURIComponent(referralCode.trim())}`);
      if (d.valid) {
        setCodeValid(true);
        setCodeInfo(d);
      } else {
        setCodeError(d.message || 'This code is invalid or inactive.');
      }
    } catch (err: any) {
      setCodeError(err.message);
    } finally {
      setCodeChecking(false);
    }
  }

  // Email: request token, then confirm (token is returned in dev; in
  // production the confirm link arrives by email).
  async function verifyEmail() {
    setVerifying('email');
    setError('');
    setNotice('');
    try {
      const d = await api('/subscriptions/verify-email', { method: 'POST' });
      if (d.token) {
        await api(`/subscriptions/verify-email/${d.token}`);
        await refreshUser();
        setNotice('Email verified successfully!');
      } else {
        setNotice('Verification email sent — check your inbox.');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setVerifying(null);
    }
  }

  // Phone: send 6-digit code, then confirm it.
  async function sendPhoneCode() {
    setVerifying('phone');
    setError('');
    setNotice('');
    try {
      const d = await api('/subscriptions/verify-phone', { method: 'POST' });
      setCodeSent(true);
      setNotice(d.code ? `Verification code sent: ${d.code} (sandbox)` : 'Verification code sent.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setVerifying(null);
    }
  }

  async function confirmPhone() {
    setVerifying('phone');
    setError('');
    try {
      await api('/subscriptions/verify-phone/confirm', { method: 'POST', body: { code: phoneCode } });
      await refreshUser();
      setCodeSent(false);
      setPhoneCode('');
      setNotice('Phone verified successfully!');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setVerifying(null);
    }
  }

  function copyReferralCode() {
    if (!myReferral?.code) return;
    navigator.clipboard?.writeText(myReferral.code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  }

  // Identity: submit ID details.
  async function verifyIdentity() {
    setVerifying('identity');
    setError('');
    try {
      await api('/subscriptions/verify-identity', { method: 'POST', body: { idType, idNumber } });
      await refreshUser();
      setIdNumber('');
      setNotice('Identity verified successfully!');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setVerifying(null);
    }
  }

  return (
    <AppLayout>
      <h1 className="text-2xl font-bold text-navy-900">Profile</h1>
      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-navy-900">Personal information</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Name</dt><dd className="font-medium">{user.name}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Email</dt><dd className="font-medium">{user.email}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Phone</dt><dd className="font-medium">{user.phone || '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Member since</dt><dd className="font-medium">{formatDateTime(user.createdAt)}</dd></div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-navy-900">Verification</h2>
          {notice && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice}</p>}
          <ul className="mt-4 space-y-4 text-sm">
            <li className="flex items-center justify-between gap-3">
              <span className="text-slate-600">Email verification</span>
              {user.emailVerified ? (
                <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset bg-emerald-50 text-emerald-700 ring-emerald-200">✓ Verified</span>
              ) : (
                <button onClick={verifyEmail} disabled={verifying === 'email'}
                  className="rounded-lg bg-navy-900 px-3 py-1 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-50">
                  {verifying === 'email' ? 'Sending…' : 'Verify now'}
                </button>
              )}
            </li>
            <li className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-600">Phone verification</span>
                {user.phoneVerified ? (
                  <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset bg-emerald-50 text-emerald-700 ring-emerald-200">✓ Verified</span>
                ) : !codeSent ? (
                  <button onClick={sendPhoneCode} disabled={verifying === 'phone'}
                    className="rounded-lg bg-navy-900 px-3 py-1 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-50">
                    {verifying === 'phone' ? 'Sending…' : 'Send code'}
                  </button>
                ) : null}
              </div>
              {codeSent && !user.phoneVerified && (
                <div className="flex gap-2">
                  <input
                    className="w-32 rounded-lg border border-slate-200 px-3 py-1.5 text-sm tracking-widest focus:border-brand-500 focus:outline-none"
                    placeholder="6-digit code" maxLength={6} value={phoneCode}
                    onChange={(e) => setPhoneCode(e.target.value.replace(/\D/g, ''))}
                  />
                  <button onClick={confirmPhone} disabled={verifying === 'phone' || phoneCode.length !== 6}
                    className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-400 disabled:opacity-50">
                    Confirm
                  </button>
                </div>
              )}
            </li>
            <li className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-600">Identity verification</span>
                {user.identityVerified ? (
                  <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset bg-emerald-50 text-emerald-700 ring-emerald-200">✓ Verified</span>
                ) : null}
              </div>
              {!user.identityVerified && (
                <div className="flex flex-wrap gap-2">
                  <select value={idType} onChange={(e) => setIdType(e.target.value)}
                    className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm">
                    <option>NIN</option>
                    <option>Passport</option>
                    <option>Driver&apos;s License</option>
                    <option>Voter&apos;s Card</option>
                  </select>
                  <input
                    className="w-40 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
                    placeholder="ID number" value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                  />
                  <button onClick={verifyIdentity} disabled={verifying === 'identity' || !idNumber.trim()}
                    className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-50">
                    {verifying === 'identity' ? 'Submitting…' : 'Submit'}
                  </button>
                </div>
              )}
            </li>
          </ul>
          <p className="mt-4 text-xs text-slate-400">Verification unlocks higher transaction limits and payout capability.</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-navy-900">Subscription</h2>
          <div className="mt-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Current plan</p>
              <p className="text-lg font-bold text-navy-900">
                {user.plan === 'pro'
                  ? `PRO — ${pricing?.proFeePercent ?? 3}% platform fee`
                  : `FREE — ${pricing?.freeFeePercent ?? 5}% platform fee`}
              </p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
              user.plan === 'pro' ? 'bg-brand-500/10 text-brand-500 ring-brand-500/30' : 'bg-slate-100 text-slate-500 ring-slate-200'
            }`}>
              {user.plan.toUpperCase()}
            </span>
          </div>
          {user.plan === 'free' && (
            <div className="mt-4">
              <p className="text-sm text-slate-600">
                Upgrade to PRO for a {pricing?.proFeePercent ?? 3}% platform fee (capped at {formatNaira(pricing?.proFeeCap ?? 4500)} per transaction), priority support and higher limits.
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {TIERS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDuration(t.id)}
                    className={`rounded-xl border p-3 text-center transition ${
                      duration === t.id
                        ? 'border-brand-500 bg-brand-500/5 ring-1 ring-brand-500'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-bold text-navy-900">{t.label}</p>
                    <p className="mt-1 text-sm font-extrabold text-navy-900">{formatNaira(t.price)}</p>
                  </button>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  value={referralCode}
                  onChange={(e) => {
                    setReferralCode(e.target.value.toUpperCase());
                    setCodeValid(false);
                    setCodeInfo(null);
                    setCodeError('');
                  }}
                  placeholder="Referral code (optional, e.g. OTF-6F3A2B)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-mono uppercase placeholder:normal-case focus:border-brand-500 focus:outline-none"
                />
                <button
                  onClick={checkReferral}
                  disabled={codeChecking || !referralCode.trim()}
                  className="shrink-0 rounded-xl border border-navy-900 px-4 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-50"
                >
                  {codeChecking ? 'Checking…' : 'Validate'}
                </button>
              </div>
              {codeValid && codeInfo && (
                <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                  ✓ Valid code — {codeInfo.referrer?.name || 'Your referrer'} earns {pricing?.referralCommissionPercent ?? 40}% when you subscribe
                </p>
              )}
              {codeError && (
                <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{codeError}</p>
              )}
              <button
                onClick={upgrade}
                disabled={upgrading}
                className="mt-3 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-400 disabled:opacity-50"
              >
                {upgrading
                  ? 'Redirecting…'
                  : `Upgrade to PRO — ${formatNaira(selectedTier.price)}`}
              </button>
              {saved && <p className="mt-2 text-sm text-emerald-600">Upgraded successfully!</p>}
            </div>
          )}
          {user.subscriptionExpiry && user.plan === 'pro' && (
            <p className="mt-3 text-xs text-slate-400">Renews: {formatDateTime(user.subscriptionExpiry)}</p>
          )}
        </div>

        <div className="rounded-2xl border border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-navy-900">Bank / payout information</h2>
          {bankSaved && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{bankSaved}</p>}
          {payoutAccount ? (
            <div className="mt-4">
              <div className="rounded-xl bg-slate-50 p-4 text-sm">
                <p className="font-semibold text-navy-900">{payoutAccount.accountName}</p>
                <p className="text-slate-500">{payoutAccount.bankName} · {payoutAccount.accountNumber}</p>
                <p className="mt-1 text-xs text-emerald-600">✓ Verified via Paystack</p>
              </div>
              <button onClick={() => setShowBankForm((v: boolean) => !v)} className="mt-3 text-sm font-semibold text-brand-500 hover:underline">
                {showBankForm ? 'Cancel' : 'Change account'}
              </button>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-500">
              Add a verified bank account to receive payouts. Verification is done through Paystack.
            </p>
          )}

          {(showBankForm || !payoutAccount) && (
            <div className="mt-4 space-y-3">
              <select value={bankCode} onChange={(e) => setBankCode(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none">
                <option value="">Select your bank…</option>
                {banks.map((b: any) => <option key={b.code} value={b.code}>{b.name}</option>)}
              </select>
              <input
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
                placeholder="Account number" maxLength={10} value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
              />
              {resolvedName && (
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                  ✓ {resolvedName}
                </p>
              )}
              {bankError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{bankError}</p>}
              <div className="flex gap-2">
                {!resolvedName ? (
                  <button onClick={resolveAccount} disabled={!bankCode || accountNumber.length < 10 || bankVerifying}
                    className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-50">
                    {bankVerifying ? 'Verifying…' : 'Verify account'}
                  </button>
                ) : (
                  <button onClick={saveAccount} disabled={bankSaving}
                    className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-400 disabled:opacity-50">
                    {bankSaving ? 'Saving…' : 'Save payout account'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-navy-900">Refer &amp; Earn</h2>
          <p className="mt-1 text-xs text-slate-400">
            Earn {pricing?.referralCommissionPercent ?? 40}% of your referrals&apos; first PRO subscription — paid straight to your wallet.
          </p>
          {myReferral?.code ? (
            <>
              <div className="mt-4 flex items-center gap-2">
                <code className="flex-1 rounded-xl bg-slate-100 px-4 py-3 text-center font-mono text-lg font-bold tracking-widest text-navy-900">
                  {myReferral.code}
                </code>
                <button
                  onClick={copyReferralCode}
                  className="shrink-0 rounded-xl bg-navy-900 px-4 py-3 text-sm font-semibold text-white hover:bg-navy-800"
                >
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-4 text-center">
                  <p className="text-2xl font-bold text-navy-900">{myReferral.totalReferrals || 0}</p>
                  <p className="text-xs text-slate-500">Referrals</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4 text-center">
                  <p className="text-2xl font-bold text-emerald-600">{formatNaira(myReferral.earnings || 0)}</p>
                  <p className="text-xs text-slate-500">Total earned</p>
                </div>
              </div>
              {myReferral.referrals?.length > 0 && (
                <div className="mt-4 space-y-2">
                  {myReferral.referrals.slice(0, 5).map((r: any) => (
                    <div key={r.id} className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">{r.plan || 'PRO'} subscription</span>
                      <span className="font-semibold text-emerald-600">+{formatNaira(r.commission)}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="mt-4 text-sm text-slate-500">Loading your referral code…</p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-navy-900">Wallet</h2>
          <p className="mt-1 text-xs text-slate-400">Your Otaflick balance</p>
          <p className="mt-3 text-3xl font-bold text-navy-900">₦{(wallet?.balance ?? 0).toLocaleString('en-NG')}</p>
          <p className="mt-1 text-xs text-slate-400">
            {wallet?.entries?.length ? `${wallet.entries.length} recent transaction${wallet.entries.length > 1 ? 's' : ''}` : 'No wallet activity yet'}
          </p>
          {wallet?.entries?.length > 0 && (
            <div className="mt-4 space-y-2">
              {wallet.entries.slice(0, 5).map((e: any, i: number) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 truncate max-w-[60%]">{e.description || e.type}</span>
                  <span className={`font-semibold ${e.type === 'CREDIT' ? 'text-emerald-600' : 'text-red-500'}`}>
                    {e.type === 'CREDIT' ? '+' : '-'}₦{Number(e.amount).toLocaleString('en-NG')}
                  </span>
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-slate-400">
            Funds are credited here when an admin releases a milestone (after dispute resolution if any). Payouts to your bank account are initiated by admin.
          </p>
        </div>
      </div>
    </AppLayout>
  );
}
