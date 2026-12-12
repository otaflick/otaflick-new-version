import { Link } from 'react-router-dom';
import FlowDiagram from '../../components/FlowDiagram';
import PageMeta from '../../components/PageMeta';
import Reveal from '../../components/Reveal';

const STEPS = [
  {
    n: '01', title: 'Create the Transaction', time: '2 minutes',
    text: 'Enter the transaction amount, description, payment terms and deadlines. Upload any relevant documents.',
  },
  {
    n: '02', title: 'Seller Creates & Sends Payment Link', time: '1 minute',
    text: 'The seller reviews the transaction and generates a secure payment link. They share the link however they already communicate — WhatsApp, email, in person.',
  },
  {
    n: '03', title: 'Buyer Reviews & Accepts', time: 'their pace',
    text: 'The recipient reviews the full terms — amount, milestones, deadlines — then accepts and pays through Paystack.',
  },
  {
    n: '04', title: 'Funds Secured in Escrow', time: 'instant',
    text: 'Payment is verified by our provider, the fee is calculated, and the remaining amount is held securely.',
  },
  {
    n: '05', title: 'Seller Delivers', time: 'as agreed',
    text: 'The seller completes the work, submits delivery proof, and uploads files or links for the buyer to inspect.',
  },
  {
    n: '06', title: 'Buyer Inspects & Approves', time: 'inspection window',
    text: 'The buyer reviews the delivery during the inspection period, then approves it or requests a change.',
  },
  {
    n: '07', title: 'Funds Released to Seller', time: 'instant',
    text: 'Once approved, the secured funds are released to the seller\'s wallet — minus the platform fee.',
  },
];

export default function HowItWorks() {
  return (
    <div>
      <PageMeta
        title="How Otaflick Works — 7-Step Escrow Process"
        description="Create a transaction, send a secure payment link, buyer pays through Paystack, funds held in escrow, seller delivers, buyer approves, funds released. See the full Otaflick escrow process."
      />
      {/* Hero */}
      <section className="relative overflow-hidden py-24 text-center">
        <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_0%,rgba(249,115,22,0.12),transparent_70%)]" />
        <div className="relative">
          <p className="anim-fade-up text-sm font-semibold uppercase tracking-widest text-brand-600" style={{ animationDelay: '0.05s' }}>The process</p>
          <h1 className="anim-fade-up mt-3 font-display text-4xl font-extrabold text-navy-900 md:text-6xl" style={{ animationDelay: '0.15s' }}>How It Works</h1>
          <p className="anim-fade-up mx-auto mt-5 max-w-2xl text-lg text-stone-600" style={{ animationDelay: '0.25s' }}>
            Seven steps. Two parties. Zero guesswork. Money only moves when the
            agreement says it should.
          </p>
        </div>
      </section>

      {/* Flow band */}
      <section className="border-y border-stone-200/70 bg-[#faf9f7] py-10">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal><FlowDiagram /></Reveal>
        </div>
      </section>

      {/* Timeline */}
      <section className="mx-auto max-w-4xl px-4 py-24">
        <Reveal className="relative">
          {/* Rail */}
          <div className="absolute bottom-4 left-[27px] top-4 w-px bg-gradient-to-b from-brand-500 via-brand-500/40 to-stone-200 md:left-1/2" />
          <div className="space-y-10">
            {STEPS.map((s, i) => {
              const left = i % 2 === 0;
              return (
                <div key={s.n} className={`relative flex items-start gap-6 md:w-1/2 ${left ? 'md:pr-14' : 'md:ml-auto md:flex-row-reverse md:pl-14 md:pr-0'}`}>
                  {/* Node */}
                  <span className={`absolute left-0 top-6 z-10 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-brand-500/30 bg-white font-display text-sm font-extrabold text-brand-600 shadow-sm md:left-auto ${left ? 'md:-right-7' : 'md:-left-7'}`}>
                    {s.n}
                  </span>
                  <div className={`card ml-20 p-6 transition hover:shadow-md md:ml-0 ${left ? '' : 'md:text-right'}`}>
                    <div className={`flex items-center gap-2 ${left ? '' : 'md:justify-end'}`}>
                      <span className="rounded-full bg-brand-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-brand-600 ring-1 ring-brand-200">{s.time}</span>
                    </div>
                    <h2 className="mt-3 font-display text-lg font-bold text-navy-900">{s.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-stone-600">{s.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>

        <Reveal delay={150} className="mt-20 text-center">
          <Link to="/register" className="btn-primary px-9 py-4 text-base">
            Start Your First Transaction
          </Link>
          <p className="mt-4 text-sm text-stone-500">
            Questions? <Link to="/faq" className="font-semibold text-brand-600 hover:underline">Read the FAQ</Link>
          </p>
        </Reveal>
      </section>
    </div>
  );
}
