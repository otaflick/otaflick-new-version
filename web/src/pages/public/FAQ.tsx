import PageMeta from '../../components/PageMeta';
import JsonLd from '../../components/JsonLd';
import Reveal, { RevealGroup } from '../../components/Reveal';

const FAQS: [string, string][] = [
  ['Do I need a separate buyer and seller account?', 'No. Every user has one universal Otaflick account. Your role — buyer, seller, client or freelancer — is determined by the transaction.'],
  ['We met on WhatsApp/Jiji/Instagram. Can we still use Otaflick?', 'Yes. Otaflick does not need to be the marketplace where you met. It provides the transaction layer between you. Bring the transaction here.'],
  ['When is money released?', 'Only after the transaction meets its release conditions: the buyer approves (or the inspection period expires with no valid dispute) and the payout is confirmed by the payment provider.'],
  ['What happens if something goes wrong?', 'Either party can open a dispute with a reason and evidence. The other party responds, and a structured review leads to release, partial release or refund.'],
  ['Can I split a big project into parts?', 'Yes. Create milestones, each with its own amount and deadline. Milestone amounts must add up to the transaction total.'],
  ['What does Otaflick cost?', 'The Free plan has a 5% platform fee. Pro plans start at ₦1,000/month (₦4,000/6 months, ₦7,000/12 months) and drop the platform fee to 3%, capped at ₦4,500 per transaction. Payment-processing charges are separate and shown at checkout.'],
  ['Can I earn by referring people?', 'Yes. Every user gets a referral code — when someone you refer subscribes to PRO for the first time, you earn 40% of their subscription, paid to your wallet.'],
  ['Is Otaflick a wallet?', 'No. Otaflick is a transaction-protection platform. Money movement and custody are handled through regulated payment infrastructure.'],
];

export default function FAQ() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <PageMeta
        title="Otaflick FAQ — Escrow, Fees, Disputes & More"
        description="Answers to common questions about Otaflick escrow transactions in Nigeria: how payments are held, when money is released, fees, milestones, disputes and referrals."
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQS.map(([q, a]) => ({
            '@type': 'Question',
            name: q,
            acceptedAnswer: { '@type': 'Answer', text: a },
          })),
        }}
      />
      <Reveal className="text-center">
        <h1 className="text-4xl font-extrabold text-navy-900">Frequently Asked Questions</h1>
      </Reveal>
      <RevealGroup className="mt-10 space-y-3">
        {FAQS.map(([q, a]) => (
          <details key={q} className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <summary className="cursor-pointer list-none font-semibold text-navy-900 marker:hidden">
              <span className="mr-2 text-brand-500 group-open:hidden">+</span>
              <span className="mr-2 hidden text-brand-500 group-open:inline">−</span>
              {q}
            </summary>
            <p className="mt-3 text-sm text-slate-600">{a}</p>
          </details>
        ))}
      </RevealGroup>
    </div>
  );
}
