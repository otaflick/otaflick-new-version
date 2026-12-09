import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Logo from '../../components/Logo';
import { api, formatNaira } from '../../api';

// Landing page for the payment provider's post-payment redirect.
// Shows the verified payment status.
export default function PaymentReturn() {
  const [params] = useSearchParams();
  const reference =
    params.get('reference') || params.get('ref') || params.get('reference1') || params.get('payment_id');
  const [payment, setPayment] = useState<any>(null);
  const [error, setError] = useState('');
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');

  useEffect(() => {
    if (!reference) {
      setState('error');
      setError('No payment reference found in the return URL.');
      return;
    }
    let attempts = 0;
    const verify = async () => {
      try {
        // Server-side verification: asks the provider for the payment status
        // and funds the transaction / upgrades the plan if paid.
        const d = await api(`/payments/${reference}/verify`, { method: 'POST' });
        if (d.status === 'SUCCESSFUL') {
          setPayment(d.payment);
          setState('ok');
        } else if (attempts < 4) {
          attempts += 1;
          setTimeout(verify, 3000 * attempts);
        } else {
          setPayment(d.payment);
          setState('ok');
        }
      } catch (e: any) {
        setState('error');
        setError(e.message);
      }
    };
    verify();
  }, [reference]);

  const successful = payment?.status === 'SUCCESSFUL';
  const isSubscription = String(payment?.reference || '').startsWith('SUB-');

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 px-4">
      <Logo />
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        {state === 'loading' && <p className="text-slate-500">Checking payment status…</p>}

        {state === 'error' && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-2xl">✕</div>
            <h1 className="mt-4 text-xl font-bold text-navy-900">Payment not found</h1>
            <p className="mt-2 text-sm text-slate-500">{error}</p>
          </>
        )}

        {state === 'ok' && (
          <>
            <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl ${successful ? 'bg-emerald-100' : 'bg-amber-100'}`}>
              {successful ? '✓' : '⏳'}
            </div>
            <h1 className="mt-4 text-xl font-bold text-navy-900">
              {successful ? 'Payment confirmed' : 'Payment pending'}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              {successful
                ? 'Your payment has been verified and processed.'
                : 'Your payment is still being confirmed. This page will not auto-update — check back shortly.'}
            </p>
            <dl className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-left text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Reference</dt><dd className="font-mono text-xs">{payment.reference}</dd></div>
              {payment.transactionRef && (
                <div className="flex justify-between"><dt className="text-slate-500">Transaction</dt><dd className="font-semibold">{payment.transactionRef}</dd></div>
              )}
              {payment.amount != null && (
                <div className="flex justify-between"><dt className="text-slate-500">Amount</dt><dd className="font-semibold">{formatNaira(payment.amount)}</dd></div>
              )}
              <div className="flex justify-between"><dt className="text-slate-500">Status</dt><dd className="font-semibold capitalize">{payment.status.toLowerCase()}</dd></div>
            </dl>
          </>
        )}

        <Link
          to={isSubscription ? '/app/profile' : '/app/transactions'}
          className="mt-6 inline-block rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-400"
        >
          {isSubscription ? 'Go to Profile' : 'Go to Transactions'}
        </Link>
      </div>
    </div>
  );
}
