import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { formatNaira } from '../../api';
import PageMeta from '../../components/PageMeta';
import Reveal, { RevealGroup } from '../../components/Reveal';
import Tilt from '../../components/Tilt';
import Parallax from '../../components/Parallax';
import Magnetic from '../../components/Magnetic';
import FlowViz from '../../components/FlowViz';
import Particles from '../../components/Particles';
import SplitWords from '../../components/SplitWords';

const SOURCES = ['WhatsApp', 'Instagram', 'Facebook', 'Telegram', 'Jiji', 'LinkedIn', 'Referral'];

const CHECK = (
  <svg className="h-4 w-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
);

const MILESTONES = [
  { n: 'M1', amount: 300000, name: 'Deposit to vendor' },
  { n: 'M2', amount: 400000, name: 'Pickup & inspection' },
  { n: 'M3', amount: 250000, name: 'Final handover' },
];

// Looping demo phases: the deal progresses through its lifecycle, then resets.
const PHASES = [
  { m2: { status: 'In inspection', done: false, live: true }, m3: { status: 'Awaiting funding', done: false, live: false }, held: 650000 },
  { m2: { status: 'Approved', done: true, live: false }, m3: { status: 'Funded', done: false, live: true }, held: 250000 },
  { m2: { status: 'Approved', done: true, live: false }, m3: { status: 'Delivered', done: false, live: true }, held: 250000 },
  { m2: { status: 'Approved', done: true, live: false }, m3: { status: 'Released', done: true, live: false }, held: 0 },
];
const PHASE_MS = [3400, 3400, 3400, 5600];

function HeroVisual() {
  const [phase, setPhase] = useState(0);
  const [held, setHeld] = useState(0);
  const heldRef = useRef(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setTimeout(() => setPhase((p) => (p + 1) % PHASES.length), PHASE_MS[phase]);
    return () => window.clearTimeout(t);
  }, [phase]);

  // Tween the escrow-held amount toward the current phase target.
  useEffect(() => {
    const target = PHASES[phase].held;
    const from = heldRef.current;
    if (from === target) {
      setHeld(target);
      return;
    }
    const t0 = performance.now();
    const dur = 750;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min((t - t0) / dur, 1);
      const e = 1 - Math.pow(1 - p, 3);
      const v = Math.round(from + (target - from) * e);
      heldRef.current = v;
      setHeld(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const rows = MILESTONES.map((m, i) => {
    if (i === 0) return { ...m, status: 'Released', done: true, live: false };
    const s = i === 1 ? PHASES[phase].m2 : PHASES[phase].m3;
    return { ...m, ...s };
  });
  const paid = phase === PHASES.length - 1 && held === 0;

  return (
    <div className="anim-scale-in relative mx-auto w-full max-w-md lg:max-w-none" style={{ animationDelay: '0.25s' }}>
      <Parallax speed={0.1} className="absolute -inset-6">
        <div className="anim-float-slow h-full w-full rounded-[2rem] bg-gradient-to-br from-brand-500/15 via-transparent to-transparent blur-2xl" />
      </Parallax>
      <Tilt className="relative rounded-3xl border border-stone-200/80 bg-white p-6 shadow-[0_24px_60px_-24px_rgba(28,25,23,0.25)]">
        {/* Shine sweep */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
          <div className="shine-sweep" />
        </div>
        <div className="anim-fade-up relative flex items-center justify-between" style={{ animationDelay: '1.1s' }}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-stone-400">Transaction</p>
            <p className="mt-1 font-mono text-sm font-bold text-navy-900">OTF-8F2K1Q</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">Protected</span>
        </div>
        <div className="anim-fade-up relative mt-4" style={{ animationDelay: '1.2s' }}>
          <p className="text-lg font-bold text-navy-900">iPhone 15 Pro Max</p>
          <p className="text-sm text-stone-500">Jiji vendor → Buyer · 3 milestones</p>
        </div>
        <div className="relative mt-5 space-y-2.5">
          {rows.map((m, i) => (
            <div
              key={m.n}
              className="anim-fade-up flex items-center justify-between rounded-xl border border-stone-100 bg-stone-50/60 px-4 py-3"
              style={{ animationDelay: `${1.35 + i * 0.15}s` }}
            >
              <div className="flex items-center gap-3">
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold ${m.done ? 'bg-emerald-100 text-emerald-700' : 'bg-navy-900 text-white'}`}>{m.n}</span>
                <div>
                  <p className="text-sm font-semibold text-navy-900">{formatNaira(m.amount)}</p>
                  <p className="text-xs text-stone-500">{m.name}</p>
                  {m.live && (
                    <div className="mt-1.5 h-1 w-28 overflow-hidden rounded-full bg-stone-200">
                      <div className="anim-shimmer h-full w-1/2 bg-gradient-to-r from-transparent via-brand-400 to-transparent" />
                    </div>
                  )}
                </div>
              </div>
              <span key={m.status} className={`anim-fade-in flex items-center gap-1.5 text-xs font-medium ${m.done ? 'text-emerald-600' : 'text-stone-500'}`}>
                {m.live && <span className="anim-pulse-dot h-1.5 w-1.5 rounded-full bg-brand-500" />}
                {m.status}
              </span>
            </div>
          ))}
        </div>
        <div className="anim-fade-up relative mt-5 flex items-center justify-between border-t border-stone-100 pt-4 text-sm" style={{ animationDelay: '1.85s' }}>
          <span key={String(paid)} className="anim-fade-in text-stone-500">{paid ? 'Paid to seller' : 'Escrow held'}</span>
          <span key={`amt-${paid}`} className={`anim-fade-in font-bold tabular-nums ${paid ? 'text-emerald-600' : 'text-navy-900'}`}>
            {paid ? formatNaira(950000) : formatNaira(held)}
          </span>
        </div>
      </Tilt>
      <div className="absolute -bottom-5 -left-4 hidden rounded-2xl border border-stone-200/80 bg-white px-4 py-3 shadow-lg sm:block">
        <p className="text-xs text-stone-500">Platform fee</p>
        <p className="text-sm font-bold text-brand-600">{formatNaira(47500)} <span className="font-normal text-stone-400">· 5% FREE</span></p>
      </div>
    </div>
  );
}

export default function Home() {
  const heroGridRef = useRef<HTMLDivElement>(null);

  // Scroll-scrubbed hero: content drifts up and fades as you scroll away.
  useEffect(() => {
    const el = heroGridRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const update = () => {
      const r = el.getBoundingClientRect();
      const p = Math.min(Math.max(-r.top / (r.height * 0.7), 0), 1);
      el.style.transform = `translateY(${(p * 70).toFixed(1)}px) scale(${(1 - p * 0.05).toFixed(3)})`;
      el.style.opacity = String(1 - p * 0.55);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div>
      <PageMeta
        title="Otaflick — Secure escrow payments for Nigerian buyers & sellers"
        description="Otaflick is a Nigerian escrow platform for products and services. Agree on the terms, fund the transaction through Paystack, receive what you paid for, and release the money only when the deal is fulfilled."
      />
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="aurora" />
        <Particles className="absolute inset-0 h-full w-full" density={80} />
        <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_75%_15%,rgba(249,115,22,0.13),transparent_70%)]" />
        <Parallax speed={0.14} className="absolute -top-32 right-0 h-[28rem] w-[28rem]">
          <div className="anim-float-slow h-full w-full rounded-full bg-brand-500/10 blur-3xl" />
        </Parallax>
        <div ref={heroGridRef} className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-24 pt-16 will-change-transform md:pt-24 lg:grid-cols-[1.05fr_0.95fr] lg:pb-32">
          <div>
            <span className="anim-fade-up inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-4 py-1.5 text-xs font-semibold text-brand-700" style={{ animationDelay: '0.05s' }}>
              <span className="anim-pulse-dot h-1.5 w-1.5 rounded-full bg-brand-500" />
              Escrow-protected transactions
            </span>
            <h1 className="mt-6 text-5xl font-extrabold leading-[1.05] tracking-tight text-navy-900 md:text-6xl">
              <span className="anim-fade-up inline-block" style={{ animationDelay: '0.15s' }}>Trade</span>{' '}
              <span className="anim-fade-up inline-block" style={{ animationDelay: '0.23s' }}>with</span>{' '}
              <span className="anim-fade-up relative mx-1 inline-block text-brand-500" style={{ animationDelay: '0.31s' }}>
                confidence.
                <svg className="underline-draw absolute -bottom-2 left-0 w-full" viewBox="0 0 200 12" fill="none" preserveAspectRatio="none">
                  <path d="M2 9C60 3 140 3 198 8" stroke="currentColor" strokeWidth="5" strokeLinecap="round" className="text-brand-300" />
                </svg>
              </span>
            </h1>
            <p className="anim-fade-up mt-6 max-w-xl text-lg leading-relaxed text-stone-600" style={{ animationDelay: '0.25s' }}>
              Secure payments for products and services. Agree on the terms, fund the
              transaction, receive what you paid for, and release the money when the
              deal is fulfilled.
            </p>
            <div className="anim-fade-up mt-10 flex flex-wrap items-center gap-4" style={{ animationDelay: '0.35s' }}>
              <Magnetic strength={0.25} className="inline-block">
                <Link
                  to="/register"
                  className="rounded-xl bg-brand-600 px-7 py-3.5 font-semibold text-white shadow-lg shadow-brand-600/25 transition hover:bg-brand-500"
                >
                  Create a Transaction
                </Link>
              </Magnetic>
              <Magnetic strength={0.25} className="inline-block">
                <Link
                  to="/how-it-works"
                  className="rounded-xl border border-stone-300 bg-white px-7 py-3.5 font-semibold text-navy-900 transition hover:border-stone-400 hover:bg-stone-50"
                >
                  How It Works
                </Link>
              </Magnetic>
            </div>
            <div className="anim-fade-up mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-stone-500" style={{ animationDelay: '0.45s' }}>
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
          <FlowViz />
        </div>
      </section>

      {/* Problem section */}
      <section className="mx-auto max-w-6xl px-4 py-24">
        <Reveal className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">The problem</p>
          <h2 className="mt-3 text-3xl font-extrabold text-navy-900 md:text-5xl">
            <SplitWords text="Don't pay blindly. Don't work blindly." />
          </h2>
        </Reveal>
        <RevealGroup className="mt-14 grid gap-6 md:grid-cols-2">
          <div className="card spotlight p-8">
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
          <div className="card spotlight p-8">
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
        </RevealGroup>
      </section>

      {/* Both sides protected */}
      <section className="border-y border-stone-200/70 bg-white py-24">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal className="text-center">
            <h2 className="text-3xl font-extrabold text-navy-900 md:text-5xl">
              <SplitWords text="Protection for both sides." />
            </h2>
          </Reveal>
          <RevealGroup className="mt-14 grid gap-6 md:grid-cols-2">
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
          </RevealGroup>
        </div>
      </section>

      {/* Milestone showcase */}
      <section className="mx-auto max-w-6xl px-4 py-24">
        <div className="grid items-center gap-14 md:grid-cols-2">
          <Reveal>
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Milestones</p>
            <h2 className="mt-3 text-3xl font-extrabold text-navy-900 md:text-5xl">
              <SplitWords text="Big projects don't mean big upfront payments." />
            </h2>
            <p className="mt-5 text-lg text-stone-600">
              Break any transaction into milestones. Each milestone is funded,
              delivered, approved and released independently.
            </p>
            <Link to="/how-it-works" className="mt-8 inline-flex items-center gap-2 font-semibold text-brand-600 hover:text-brand-500">
              See the full flow <span aria-hidden>→</span>
            </Link>
          </Reveal>
          <Reveal delay={120}>
          <div className="card spotlight p-6">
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
          </Reveal>
        </div>
      </section>

      {/* Meet anywhere */}
      <section className="border-y border-stone-200/70 bg-white py-24">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <Reveal>
            <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">No platform lock-in</p>
            <h2 className="mt-3 text-3xl font-extrabold text-navy-900 md:text-5xl"><SplitWords text="Found them somewhere else? That's fine." /></h2>
            <p className="mx-auto mt-5 max-w-2xl text-lg text-stone-600">
              You don&apos;t need to find each other on Otaflick. Bring the transaction here.
            </p>
          </Reveal>
          <Reveal>
            <div className="mt-12 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
              <div className="marquee-track flex w-max gap-3">
                {[...SOURCES, ...SOURCES].map((src, i) => (
                  <span
                    key={`${src}-${i}`}
                    aria-hidden={i >= SOURCES.length}
                    className="whitespace-nowrap rounded-full border border-stone-200 bg-[#faf9f7] px-5 py-2.5 text-sm font-medium text-stone-600 transition hover:border-brand-300 hover:text-brand-600"
                  >
                    {src}
                  </span>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Payment link */}
      <section className="mx-auto max-w-6xl px-4 py-24 text-center">
        <Reveal>
          <h2 className="text-3xl font-extrabold text-navy-900 md:text-5xl"><SplitWords text="Create a protected payment link." /></h2>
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
        </Reveal>
      </section>

      {/* Pricing teaser */}
      <section className="border-y border-stone-200/70 bg-white py-24">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <Reveal>
            <h2 className="text-3xl font-extrabold text-navy-900 md:text-5xl"><SplitWords text="Simple pricing." /></h2>
            <p className="mt-4 text-stone-600">Pay only when you transact. Upgrade when it makes sense.</p>
          </Reveal>
          <RevealGroup className="mt-12 grid gap-6 md:grid-cols-2">
            <div className="card spotlight p-8 text-left">
              <h3 className="font-bold text-navy-900">FREE</h3>
              <p className="mt-3 text-4xl font-extrabold text-navy-900">{formatNaira(0)}</p>
              <p className="mt-1 text-sm text-stone-500">forever</p>
              <p className="mt-5 text-lg font-semibold text-navy-900">5% platform fee</p>
              <p className="mt-1 text-sm text-stone-500">For occasional users.</p>
            </div>
            <div className="spotlight relative rounded-3xl border-2 border-brand-500 bg-brand-50/50 p-8 text-left">
              <span className="absolute -top-3 right-6 rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white">Best value</span>
              <h3 className="font-bold text-brand-600">PRO</h3>
              <p className="mt-3 text-4xl font-extrabold text-navy-900">{formatNaira(1000)}<span className="text-base font-normal text-stone-500">/month</span></p>
              <p className="mt-1 text-sm text-stone-500">₦4,000 / 6 months · ₦7,000 / 12 months</p>
              <p className="mt-5 text-lg font-semibold text-navy-900">3% platform fee</p>
              <p className="mt-1 text-sm text-stone-500">Capped at ₦4,500 · refer &amp; earn 40%</p>
            </div>
          </RevealGroup>
          <Reveal delay={150} className="mt-10 inline-flex">
            <Link to="/pricing" className="font-semibold text-brand-600 hover:text-brand-500">
              See full pricing <span aria-hidden>→</span>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Trust */}
      <section className="mx-auto max-w-6xl px-4 py-24">
        <Reveal className="text-center">
          <h2 className="text-3xl font-extrabold text-navy-900 md:text-5xl">
            <SplitWords text="Know exactly what you're agreeing to." />
          </h2>
        </Reveal>
        <RevealGroup className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Verified users', 'Identity verification can unlock higher transaction limits.'],
            ['Structured agreements', 'Terms are stored with the transaction.'],
            ['Transaction history', 'Every important action is recorded.'],
            ['Evidence', 'Messages, files and delivery information stay connected to the transaction.'],
            ['Dispute protection', 'A defined process exists when the parties disagree.'],
            ['Financial records', 'Immutable ledger entries record every financial event.'],
          ].map(([title, text]) => (
            <div key={title} className="card spotlight p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                {CHECK}
              </div>
              <h3 className="mt-4 font-bold text-navy-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{text}</p>
            </div>
          ))}
        </RevealGroup>
      </section>

      {/* Final CTA */}
      <section className="px-4 pb-24">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-brand-600 via-brand-500 to-accent-500 px-8 py-20 text-center text-white shadow-2xl shadow-brand-600/20">
          <Parallax speed={0.08} className="absolute -right-20 -top-20 h-72 w-72">
            <div className="anim-float-slow h-full w-full rounded-full bg-white/10 blur-3xl" />
          </Parallax>
          <Parallax speed={-0.06} className="absolute -bottom-24 -left-16 h-72 w-72">
            <div className="anim-float h-full w-full rounded-full bg-navy-950/20 blur-3xl" style={{ animationDelay: '1.2s' }} />
          </Parallax>
          <Reveal className="relative">
            <h2 className="mx-auto max-w-2xl text-3xl font-extrabold md:text-5xl"><SplitWords text="Secure the transaction. Not just the payment." /></h2>
            <p className="mx-auto mt-4 max-w-xl text-white/80">
              Free to join. Refer friends and earn 40% of their first PRO subscription.
            </p>
            <Magnetic strength={0.2} className="mt-10 inline-block">
              <Link to="/register" className="rounded-xl bg-white px-9 py-4 font-bold text-brand-600 shadow-lg transition hover:scale-[1.03] hover:bg-brand-50">
                Get Started Free
              </Link>
            </Magnetic>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
