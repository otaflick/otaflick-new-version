import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Logo from '../../components/Logo';
import { api } from '../../api';

// Confirms an email verification token from the Mailtrap email link.
export default function VerifyEmail() {
  const { token } = useParams();
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    api(`/subscriptions/verify-email/${token}`)
      .then((d: any) => {
        setState('ok');
        setMessage(d.message || 'Email verified successfully!');
      })
      .catch((e: any) => {
        setState('error');
        setMessage(e.message);
      });
  }, [token]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 px-4">
      <Logo />
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        {state === 'loading' && <p className="text-slate-500">Verifying your email…</p>}
        {state === 'ok' && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl">✓</div>
            <h1 className="mt-4 text-xl font-bold text-navy-900">Email verified</h1>
            <p className="mt-2 text-sm text-slate-500">{message}</p>
          </>
        )}
        {state === 'error' && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-2xl">✕</div>
            <h1 className="mt-4 text-xl font-bold text-navy-900">Verification failed</h1>
            <p className="mt-2 text-sm text-slate-500">{message}</p>
          </>
        )}
        <Link to="/app/profile" className="mt-6 inline-block rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-400">
          Go to Profile
        </Link>
      </div>
    </div>
  );
}
