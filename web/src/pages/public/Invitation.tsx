import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Logo from '../../components/Logo';
import StatusBadge from '../../components/StatusBadge';
import { api, formatNaira } from '../../api';
import { useAuth } from '../../context/AuthContext';

const DECLINE_REASONS = ['Price', 'Terms', 'Deadline', 'Requirements', 'Other'];

export default function Invitation() {
  const { ref } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [invitation, setInvitation] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showDecline, setShowDecline] = useState(false);
  const [reason, setReason] = useState('');

  useEffect(() => {
    api(`/invitations/${ref}`)
      .then((d: any) => setInvitation(d.invitation))
      .catch((e: any) => setError(e.message));
  }, [ref]);

  async function act(action: string, body: Record<string, unknown> = {}) {
    setBusy(true);
    setError('');
    try {
      await api(`/invitations/${ref}/${action}`, { method: 'POST', body });
      navigate(user ? `/app/transactions/${ref}` : '/login', {
        state: user ? undefined : { message: 'Account created! Log in to view your transaction.' },
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (error && !invitation) {
    const notFound = /not found|404/i.test(error);
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <Logo />
        {notFound ? (
          <>
            <h2 className="mt-4 text-xl font-bold text-navy-900">Transaction not found</h2>
            <p className="max-w-sm text-slate-500">
              This invitation link is invalid or the transaction no longer exists.
              Please ask the sender to create a new transaction.
            </p>
          </>
        ) : (
          <p className="text-slate-500">{error}</p>
        )}
        <Link to="/" className="mt-4 text-sm font-semibold text-brand-500 hover:underline">
          Go to Otaflick home
        </Link>
      </div>
    );
  }
  if (!invitation) return <div className="flex min-h-screen items-center justify-center text-slate-400">Loading…</div>;

  const pending = invitation.status === 'INVITED';
  const isCreator = Boolean(user && invitation.creatorEmail && user.email === invitation.creatorEmail);
  const isRecipient = Boolean(user && invitation.counterparty?.email && user.email === invitation.counterparty.email);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-4"><Logo /></div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm text-slate-500">
            <strong className="text-navy-900">{invitation.creatorName}</strong> wants to transact with you.
          </p>
          <div className="mt-4 flex items-center justify-between">
            <h1 className="text-2xl font-bold text-navy-900">{invitation.title}</h1>
            <StatusBadge status={invitation.status} />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-navy-900">{formatNaira(invitation.totalAmount)}</p>
          {invitation.description && <p className="mt-3 whitespace-pre-wrap text-slate-600">{invitation.description}</p>}

          <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-slate-500">Milestones</dt>
              <dd className="font-semibold text-navy-900">{invitation.milestones?.length ?? 0}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-slate-500">Delivery deadline</dt>
              <dd className="font-semibold text-navy-900">
                {invitation.deadline ? new Date(invitation.deadline).toLocaleDateString() : '—'}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-slate-500">Inspection window</dt>
              <dd className="font-semibold text-navy-900">{invitation.inspectionHours} hours</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-slate-500">Platform fee</dt>
              <dd className="font-semibold text-navy-900">{formatNaira(invitation.platformFee)}</dd>
            </div>
          </dl>
          {invitation.milestones?.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-semibold text-slate-500">MILESTONES</h2>
              <div className="mt-2 space-y-2">
                {invitation.milestones.map((m: any) => (
                  <div key={m.index} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
                    <span className="font-medium text-navy-900">M{m.index} — {m.name}</span>
                    <span className="font-semibold">{formatNaira(m.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

          {pending ? (
            isCreator ? (
              <div className="mt-6 rounded-xl border border-brand-500/30 bg-brand-500/5 p-4">
                <h3 className="text-sm font-semibold text-navy-900">This is your invitation</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Share this link with {invitation.counterparty?.email || 'the counterparty'} — they will see this
                  receipt, create an account or log in, and accept:
                </p>
                <code className="mt-2 block truncate rounded-lg bg-white px-3 py-2 font-mono text-xs ring-1 ring-slate-200">
                  {window.location.origin}/invite/{invitation.ref}
                </code>
                <button
                  onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/invite/${invitation.ref}`)}
                  className="mt-3 rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
                >
                  Copy invite link
                </button>
                <p className="mt-2 text-xs text-slate-400">An invitation email was also sent to them.</p>
              </div>
            ) : showDecline ? (
              <div className="mt-6 rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-semibold text-navy-900">Why are you declining?</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {DECLINE_REASONS.map((r) => (
                    <button key={r} onClick={() => setReason(r)}
                      className={`rounded-full px-3 py-1.5 text-sm ring-1 ${reason === r ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white text-slate-600 ring-slate-200'}`}>
                      {r}
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex gap-3">
                  <button disabled={busy || !reason} onClick={() => act('decline', { reason })}
                    className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                    Confirm Decline
                  </button>
                  <button onClick={() => setShowDecline(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600">
                    Back
                  </button>
                </div>
              </div>
            ) : !user ? (
              // Receipt is visible, but accepting requires an account.
              <div className="mt-6 rounded-xl border border-brand-500/30 bg-brand-500/5 p-4">
                <h3 className="text-sm font-semibold text-navy-900">Accept this transaction</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Create a free account or log in to accept and fund this transaction.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    to="/register"
                    state={{ from: `/invite/${invitation.ref}` }}
                    className="flex-1 rounded-xl bg-brand-500 px-6 py-3 text-center font-semibold text-white transition hover:bg-brand-400"
                  >
                    Create account
                  </Link>
                  <Link
                    to="/login"
                    state={{ from: `/invite/${invitation.ref}` }}
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-6 py-3 text-center font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Log in
                  </Link>
                </div>
              </div>
            ) : isRecipient || invitation.counterparty?.accepted ? (
              <div className="mt-6 flex flex-wrap gap-3">
                <button disabled={busy} onClick={() => act('accept')}
                  className="flex-1 rounded-xl bg-brand-500 px-6 py-3 font-semibold text-white transition hover:bg-brand-400 disabled:opacity-50">
                  {busy ? 'Working…' : 'Review & Accept Transaction'}
                </button>
                <button disabled={busy} onClick={() => setShowDecline(true)}
                  className="rounded-xl border border-slate-200 px-6 py-3 font-semibold text-slate-600 hover:bg-slate-50">
                  Decline
                </button>
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
                You are logged in as <strong>{user.email}</strong>, but this invitation was sent to{' '}
                <strong>{invitation.counterparty?.email}</strong>. Log in with that email to accept it.
              </div>
            )
          ) : invitation.status === 'DECLINED' ? (
            <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-600">
              This invitation was declined.
            </p>
          ) : (
            <div className="mt-6 space-y-3">
              <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
                ✓ This invitation has been accepted. The transaction is now awaiting funding.
              </div>
              {!user ? (
                <Link
                  to="/login"
                  state={{ from: `/app/transactions/${invitation.ref}` }}
                  className="block rounded-xl bg-brand-500 px-6 py-3 text-center font-semibold text-white hover:bg-brand-400"
                >
                  Log in to view & fund
                </Link>
              ) : (
                <Link
                  to={`/app/transactions/${invitation.ref}`}
                  className="block rounded-xl bg-brand-500 px-6 py-3 text-center font-semibold text-white hover:bg-brand-400"
                >
                  Go to transaction & fund →
                </Link>
              )}
              <p className="text-xs text-slate-400">
                Funding is done on the transaction page via Paystack (card / bank transfer / USSD).
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
