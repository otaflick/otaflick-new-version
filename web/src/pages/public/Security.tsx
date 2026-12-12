import PageMeta from '../../components/PageMeta';
import { RevealGroup } from '../../components/Reveal';

const ITEMS = [
  ['Backend authorization', 'Every transaction operation verifies your relationship to the transaction before it runs.'],
  ['Input validation', 'Every API input is validated server-side.'],
  ['Rate limiting', 'Login, registration, payment initialization, invitations, disputes and uploads are rate-limited.'],
  ['Authentication security', 'Passwords are hashed with bcrypt; sessions use signed tokens.'],
  ['Payment webhooks', 'Provider webhooks are signature-verified and idempotent — the same event can never fund a transaction twice.'],
  ['Backend-authoritative states', 'The frontend can never mark a transaction funded or released. Only verified backend state changes are accepted.'],
  ['Immutable ledger', 'Every financial event is recorded as an append-only ledger entry.'],
  ['Audit trail', 'Every important transaction action — and every privileged admin action — is logged.'],
];

export default function Security() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-20">
      <PageMeta
        title="Security — How Otaflick Protects Your Transactions"
        description="How Otaflick keeps escrow transactions safe: backend authorization, signature-verified payment webhooks, immutable ledger, audit trail and rate limiting."
      />
      <p className="text-center text-sm font-semibold uppercase tracking-widest text-brand-600">Trust &amp; safety</p>
      <h1 className="mt-3 text-center text-4xl font-extrabold text-navy-900 md:text-5xl">Security</h1>
      <p className="mx-auto mt-4 max-w-2xl text-center text-lg text-stone-600">
        Money and identity are involved, so security is not optional. Here is how Otaflick protects you.
      </p>
      <RevealGroup className="mt-14 grid gap-5 md:grid-cols-2">
        {ITEMS.map(([title, text]) => (
          <div key={title} className="card spotlight p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">✓</span>
              <h2 className="font-bold text-navy-900">{title}</h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">{text}</p>
          </div>
        ))}
      </RevealGroup>
    </div>
  );
}
