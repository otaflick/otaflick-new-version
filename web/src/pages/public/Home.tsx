import { Link } from 'react-router-dom';
import { formatNaira } from '../../api';
import FlowDiagram from '../../components/FlowDiagram';
import PageMeta from '../../components/PageMeta';

const CHECK = (
  <svg className="h-4 w-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
);

function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-brand-500/15 via-transparent to-transparent blur-2xl" />
      <div className="relative rounded-3xl border border-stone-200/80 bg-white p-6 shadow-[0_24px_60px_-24px_rgba(28,25,23,0.25)]">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-stone-400">Transaction</p>
            <p className="mt-1 font-mono text-sm font-bold text-navy-900">OTF-8F2K1Q</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">Protected</span>
        </div>
        <p className="mt-4 text-lg font-bold text-navy-900">iPhone 15 Pro Max</p>
        <p className="text-sm text-stone-500">Jiji vendor → Buyer · 3 milestones</p>
        <div className="mt-5 space-y-2.5">
          {[
            { n: 'M1', amount: 300000, name: 'Deposit to vendor', status: 'Released', done: true },
            { n: 'M2', amount: 400000, name: 'Pickup & inspection', status: 'In inspection', done: false },
            { n: 'M3', amount: 250000, name: 'Final handover', status: 'Awaiting funding', done: false },
          ].map((m) => (
            <div key={m.n} className="flex items-center justify-between rounded-xl border border-stone-100 bg-stone-50/60 px-4 py-3">
              <div className="flex items-center gap-3">
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold ${m.done ? 'bg-emerald-100 text-emerald-700' : 'bg-navy-900 text-white'}`}>{m.n}</span>
                <div>
                  <p className="text-sm font-semibold text-navy-900">{formatNaira(m.amount)}</p>
                  <p className="text-xs text-stone-500">{m.name}</p>
                </div>
              </div>
              <span className={`text-xs font-medium ${m.done ? 'text-emerald-600' : 'text-stone-500'}`}>{m.status}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4 text-sm">
          <span className="text-stone-500">Escrow held</span>
          <span className="font-bold text-navy-900">{formatNaira(950000)}</span>
        </div>
      </div>
      <div className="absolute -bottom-5 -left-4 hidden rounded-2xl border border-stone-200/80 bg-white px-4 py-3 shadow-lg sm:block">
        <p className="text-xs text-stone-500">Platform fee</p>
        <p className="text-sm font-bold text-brand-600">{formatNaira(47500)} <span className="font-normal text-stone-400">· 5% FREE</span></p>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div>
      <PageMeta
        title="Otaflick — Secure escrow payments for Nigerian buyers & sellers"
        description="Otaflick is a Nigerian escrow platform for products and services. Agree on the terms, fund the transaction through Paystack, receive what you paid for, and release the money only when the deal is fulfilled."
      />
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_75%_15%,rgba(249,115,22,0.13),transparent_70%)]" />
        <div className="absolute -top-32 right-0 h-[28rem] w-[28rem] rounded-full bg-brand-500/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-24 pt-16 md:pt-24 lg:grid-cols-[1.05fr_0.95fr] lg:pb-32">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-xs font-semibold text-brand-700">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
              Escrow-protected transactions
            </span>
            <h1 className="mt-6 text-5xl font-extrabold leading-[1.05] tracking-tight text-navy-900 md:text-6xl">
              Trade with
              <span className="relative mx-2 inline-block text-brand-500">
                confidence.
                <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 12" fill="none" preserveAspectRatio="none">
                  <path d="M2 9C60 3 140 3 198 8" stroke="currentColor" strokeWidth="5" strokeLinecap="round" className="text-brand-300" />
                </svg>
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-stone-600">
              Secure payments for products and services. Agree on the terms, fund the
              transaction, receive what you paid for, and release the money when the
              deal is fulfilled.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                className="rounded-xl bg-brand-600 px-7 py-3.5 font-semibold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-500"
              >
                Create a Transaction
              </Link>
              <Link
                to="/how-it-works"
                className="rounded-xl border border-stone-300 bg-white px-7 py-3.5 font-semibold text-navy-900 transition hover:border-stone-400 hover:bg-stone-50"
              >
                How It Works
              </Link>
            </div>
            <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-stone-500">
              <span className="flex items-center gap-2">{CHECK}5% FREE · 3% PRO fees</span>
              <span className="flex items-center gap-2">{CHECK}Paystack payments</span>
              <span className="flex items-center gap-2">{CHECK}Dispute protection</span>
              <span className="flex items-center gap-2">{CHECK}Refer &amp; earn 40%</span>
            </div>
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* Transaction flow band */}
      <section className="border-y border-stone-200/70 bg-[#faf9f7] py-12">
        <div className="mx-auto max-w-6xl px-4">
          <FlowDiagram />
        </div>
      </section>

      {/* Problem section */}
      <section className="mx-auto max-w-6xl px-4 py-24">
        <p className="text-center text-sm font-semibold uppercase tracking-widest text-brand-600">The problem</p>
        <h2 className="mt-3 text-center text-3xl font-extrabold text-navy-900 md:text-5xl">
          Don&apos;t pay blindly. Don&apos;t work blindly.
        </h2>
        <div className="mt-14 grid gap-6 md:grid-cols-2">
          <div className="card p-8">
            <h3 className="text-lg font-bold text-navy-900">Buyer / Client</h3>
            <div className="mt-5 rounded-2xl bg-red-50 p-5 text-red-700 ring-1 ring-red-100">
              <p className="text-xs font-bold uppercase tracking-wide">Without Otaflick</p>
              <p className="mt-1.5 italic">“What if they disappear after I pay?”</p>
            </div>
            <div className="mt-4 rounded-2xl bg-emerald-50 p-5 text-emerald-700 ring-1 ring-emerald-100">
              <p className="text-xs font-bold uppercase tracking-wide">With Otaflick</p>
              <p className="mt-1.5 text-sm font-medium">Agree → Fund → Receive → Approve → Release</p>
            </div>
          </div>
          <div className="card p-8">
            <h3 className="text-lg font-bold text-navy-900">Seller / Freelancer</h3>
            <div className="mt-5 rounded-2xl bg-red-50 p-5 text-red-700 ring-1 ring-red-100">
              <p className="text-xs font-bold uppercase tracking-wide">Without Otaflick</p>
              <p className="mt-1.5 italic">“What if I finish the work and they don&apos;t pay?”</p>
            </div>
            <div className="mt-4 rounded-2xl bg-emerald-50 p-5 text-emerald-700 ring-1 ring-emerald-100">
              <p className="text-xs font-bold uppercase tracking-wide">With Otaflick</p>
              <p className="mt-1.5 text-sm font-medium">
                Agree → Know the transaction is funded → Deliver → Get approved → Receive payment
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Both sides protected */}
      <section className="border-y border-stone-200/70 bg-white py-24">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-extrabold text-navy-900 md:text-5xl">
            Protection for both sides.
          </h2>
          <div className="mt-14 grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-stone-200/80 bg-[#faf9f7] p-8">
              <h3 className="text-lg font-bold text-navy-900">Buyer / Client</h3>
              <ul className="mt-5 space-y-3 text-stone-600">
                {['Clear transaction terms', 'Protected payment workflow', 'Inspection period', 'Evidence', 'Dispute process', 'Release only according to transaction rules'].map((item) => (
                  <li key={item} className="flex gap-3"><span className="mt-0.5 text-emerald-500">{CHECK}</span>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border border-stone-200/80 bg-[#faf9f7] p-8">
              <h3 className="text-lg font-bold text-navy-900">Seller / Freelancer</h3>
              <ul className="mt-5 space-y-3 text-stone-600">
                {['Funding confirmation', 'Clear requirements', 'Milestone funding', 'Change requests', 'Delivery records', 'Payment release workflow'].map((item) => (
                  <li key={item} className="flex gap-3"><span className="mt-0.5 text-emerald-500">{CHECK}</span>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Milestone showcase */}
      <section className="mx-auto max-w-6xl px-4 py-24">
        <div className="grid items-center gap-14 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Milestones</p>
            <h2 className="mt-3 text-3xl font-extrabold text-navy-900 md:text-5xl">
              Big projects don&apos;t mean big upfront payments.
            </h2>
            <p className="mt-5 text-lg text-stone-600">
              Break any transaction into milestones. Each milestone is funded,
              delivered, approved and released independently.
            </p>
            <Link to="/how-it-works" className="mt-8 inline-flex items-center gap-2 font-semibold text-brand-600 hover:text-brand-500">
              See the full flow <span aria-hidden>→</span>
            </Link>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-navy-900">IPHONE 15 PRO MAX</h3>
              <span className="text-sm text-stone-500">Total: {formatNaira(950000)}</span>
            </div>
            <div className="mt-5 space-y-3">
              {[
                { n: 'M1', amount: 300000, name: 'Deposit to vendor', status: '✓ Released', cls: 'text-emerald-600' },
                { n: 'M2', amount: 400000, name: 'Pickup & inspection', status: '● In Progress', cls: 'text-brand-600' },
                { n: 'M3', amount: 250000, name: 'Final handover', status: '○ Pending', cls: 'text-stone-400' },
              ].map((m) => (
                <div key={m.n} className="flex items-center justify-between rounded-xl border border-stone-100 bg-stone-50/70 p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-xs font-bold text-white">{m.n}</span>
                    <div>
                      <p className="text-sm font-semibold text-navy-900">{formatNaira(m.amount)}</p>
                      <p className="text-xs text-stone-500">{m.name}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-medium ${m.cls}`}>{m.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Meet anywhere */}
      <section className="border-y border-stone-200/70 bg-white py-24">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">No platform lock-in</p>
          <h2 className="mt-3 text-3xl font-extrabold text-navy-900 md:text-5xl">Found them somewhere else? That&apos;s fine.</h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-stone-600">
            You don&apos;t need to find each other on Otaflick. Bring the transaction here.
          </p>
          <div className="mt-12 flex flex-wrap justify-center gap-3">
            {['WhatsApp', 'Instagram', 'Facebook', 'Telegram', 'Jiji', 'LinkedIn', 'Referral'].map((src) => (
              <span key={src} className="rounded-full border border-stone-200 bg-[#faf9f7] px-5 py-2.5 text-sm font-medium text-stone-600 transition hover:border-brand-300 hover:text-brand-600">
                {src}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Payment link */}
      <section className="mx-auto max-w-6xl px-4 py-24 text-center">
        <h2 className="text-3xl font-extrabold text-navy-900 md:text-5xl">Create a protected payment link.</h2>
        <p className="mx-auto mt-5 max-w-xl text-lg text-stone-600">
          The seller creates the transaction, Otaflick generates the link, and the
          recipient opens it to review and accept the transaction.
        </p>
        <div className="mx-auto mt-10 inline-flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-6 py-4 font-mono text-sm shadow-sm">
          <span className="text-stone-400">https://</span>
          <span className="font-bold text-brand-600">otaflick.com.ng</span>
          <span className="text-stone-400">/pay/</span>
          <span className="font-bold text-navy-900">ABC123</span>
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="border-y border-stone-200/70 bg-white py-24">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <h2 className="text-3xl font-extrabold text-navy-900 md:text-5xl">Simple pricing.</h2>
          <p className="mt-4 text-stone-600">Pay only when you transact. Upgrade when it makes sense.</p>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <div className="card p-8 text-left">
              <h3 className="font-bold text-navy-900">FREE</h3>
              <p className="mt-3 text-4xl font-extrabold text-navy-900">{formatNaira(0)}</p>
              <p className="mt-1 text-sm text-stone-500">forever</p>
              <p className="mt-5 text-lg font-semibold text-navy-900">5% platform fee</p>
              <p className="mt-1 text-sm text-stone-500">For occasional users.</p>
            </div>
            <div className="relative rounded-3xl border-2 border-brand-500 bg-brand-50/50 p-8 text-left">
              <span className="absolute -top-3 right-6 rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white">Best value</span>
              <h3 className="font-bold text-brand-600">PRO</h3>
              <p className="mt-3 text-4xl font-extrabold text-navy-900">{formatNaira(1000)}<span className="text-base font-normal text-stone-500">/month</span></p>
              <p className="mt-1 text-sm text-stone-500">₦4,000 / 6 months · ₦7,000 / 12 months</p>
              <p className="mt-5 text-lg font-semibold text-navy-900">3% platform fee</p>
              <p className="mt-1 text-sm text-stone-500">Capped at ₦4,500 · refer &amp; earn 40%</p>
            </div>
          </div>
          <Link to="/pricing" className="mt-10 inline-flex items-center gap-2 font-semibold text-brand-600 hover:text-brand-500">
            See full pricing <span aria-hidden>→</span>
          </Link>
        </div>
      </section>

      {/* Trust */}
      <section className="mx-auto max-w-6xl px-4 py-24">
        <h2 className="text-center text-3xl font-extrabold text-navy-900 md:text-5xl">
          Know exactly what you&apos;re agreeing to.
        </h2>
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Verified users', 'Identity verification can unlock higher transaction limits.'],
            ['Structured agreements', 'Terms are stored with the transaction.'],
            ['Transaction history', 'Every important action is recorded.'],
            ['Evidence', 'Messages, files and delivery information stay connected to the transaction.'],
            ['Dispute protection', 'A defined process exists when the parties disagree.'],
            ['Financial records', 'Immutable ledger entries record every financial event.'],
          ].map(([title, text]) => (
            <div key={title} className="card p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                {CHECK}
              </div>
              <h3 className="mt-4 font-bold text-navy-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-4 pb-24">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-brand-600 via-brand-500 to-accent-500 px-8 py-20 text-center text-white shadow-2xl shadow-brand-600/20">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-navy-950/20 blur-3xl" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-3xl font-extrabold md:text-5xl">Secure the transaction. Not just the payment.</h2>
            <p className="mx-auto mt-4 max-w-xl text-white/80">
              Free to join. Refer friends and earn 40% of their first PRO subscription.
            </p>
            <Link to="/register" className="mt-10 inline-block rounded-xl bg-white px-9 py-4 font-bold text-brand-600 shadow-lg transition hover:bg-brand-50">
              Get Started Free
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
