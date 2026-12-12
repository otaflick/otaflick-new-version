import type { Guide } from '../../components/GuidePage';

export const GUIDES: Record<string, Guide> = {
  howEscrowWorks: {
    path: '/how-escrow-works',
    metaTitle: 'How Escrow Works in Nigeria — Otaflick Guide',
    metaDescription: 'Learn how escrow protects online buyers and sellers in Nigeria. How Otaflick holds funds, delivers milestones, and releases payment only when the deal is fulfilled.',
    eyebrow: 'Escrow explained',
    title: 'How Escrow Protects Online Buyers & Sellers',
    subtitle: 'Escrow is a way to make sure nobody loses money when two strangers trade online. Here is exactly how it works on Otaflick.',
    intro: (
      <p>
        When you buy from someone you met on Instagram, WhatsApp or Jiji, the biggest
        risk is simple: one side sends money or goods first, and the other side
        disappears. Escrow removes that risk by holding the buyer's money in a
        protected place until the seller delivers what was agreed — and the buyer
        confirms it. Otaflick is a Nigerian escrow and transaction-protection
        platform built for exactly this.
      </p>
    ),
    sections: [
      {
        heading: 'What escrow actually does',
        body: (
          <>
            <p>
              In a normal online deal, payment and delivery happen at different
              times — which is where scams live. With escrow, the order flips:
              the buyer pays first, but the money does not go to the seller. It is
              held securely while the seller delivers. Only when the buyer approves
              the delivery (or the agreed inspection window passes without a
              dispute) are the funds released to the seller.
            </p>
            <p>
              Both sides are protected: the seller knows the money is real and
              secured before they do any work, and the buyer knows they will not
              pay for something they never received.
            </p>
          </>
        ),
      },
      {
        heading: 'How an Otaflick transaction works',
        body: (
          <>
            <p>
              <strong>1. Agree on terms.</strong> The seller creates a transaction
              with the amount, description, payment terms and deadlines — and can
              split large projects into milestones, each with its own amount and
              deadline.
            </p>
            <p>
              <strong>2. Send a payment link.</strong> The seller generates a
              secure payment link and shares it however you already talk —
              WhatsApp, email, in person. No need to move your conversation onto
              another platform.
            </p>
            <p>
              <strong>3. Buyer pays through Paystack.</strong> The buyer reviews
              the full terms, accepts, and pays through Paystack's regulated
              payment infrastructure.
            </p>
            <p>
              <strong>4. Funds are held.</strong> Once payment is verified, the
              platform fee is calculated and the remaining amount is secured for
              the transaction.
            </p>
            <p>
              <strong>5. Deliver, inspect, release.</strong> The seller completes
              the work and submits delivery proof. The buyer inspects during the
              agreed window, then approves — and the funds are released to the
              seller's wallet.
            </p>
          </>
        ),
      },
      {
        heading: 'What if something goes wrong?',
        body: (
          <p>
            Either party can open a dispute from the transaction page with a
            reason and evidence. While a dispute is open, the disputed funds are
            locked and cannot be released to either side. Otaflick's operations
            team reviews the transaction terms, payment records, messages and
            delivery proof, then issues a written resolution: release to seller,
            refund to buyer, or partial release. See our{' '}
            <a href="/dispute-policy" className="font-semibold text-brand-600 hover:underline">Dispute Resolution Policy</a>{' '}
            for the full process.
          </p>
        ),
      },
      {
        heading: 'What escrow does not do',
        body: (
          <p>
            Otaflick protects the transaction, not the product itself — we do not
            verify goods or guarantee quality beyond the agreed terms. And
            Otaflick is not a wallet or bank: money movement and custody are
            handled through regulated payment infrastructure. Platform fees are
            5% on free accounts, or 3% capped at ₦4,500 per transaction on PRO
            plans, plus payment-processing charges shown at checkout.
          </p>
        ),
      },
    ],
    faqs: [
      { q: 'Is escrow legal in Nigeria?', a: 'Yes. Escrow is a standard commercial arrangement — Otaflick operates as a transaction-protection platform governed by Nigerian law, with terms set out in our Terms of Service.' },
      { q: 'Do both parties need to be on Otaflick?', a: 'Both parties need an account to complete the transaction, but the conversation can stay wherever you already are — Otaflick provides the payment and protection layer.' },
      { q: 'When exactly is the money released?', a: 'After the buyer approves the delivery, or when the agreed inspection period expires with no valid dispute, and the payout is confirmed by the payment provider.' },
      { q: 'Can escrow be used for services, not just products?', a: 'Yes. Otaflick works for products, freelance work, services and any agreed transaction — milestones let you release payment in stages.' },
    ],
  },

  avoidScams: {
    path: '/avoid-online-shopping-scams',
    metaTitle: 'How to Avoid Online Shopping Scams in Nigeria — Otaflick',
    metaDescription: 'Practical guide to avoiding online shopping scams in Nigeria: red flags to watch for, how escrow protects buyers, and what to do if a deal feels wrong.',
    eyebrow: 'Buyer safety',
    title: 'How to Avoid Online Shopping Scams in Nigeria',
    subtitle: 'Most online shopping scams follow the same pattern. Learn the red flags — and the one structural fix that removes the risk entirely.',
    intro: (
      <p>
        Shopping online in Nigeria — on Instagram shops, WhatsApp status sellers,
        Jiji listings and independent stores — is convenient, but it comes with a
        well-known risk: you send money first and hope the goods arrive. This
        guide covers the common scam patterns, how to spot them, and how escrow
        changes the equation so you never have to pay upfront and trust blindly.
      </p>
    ),
    sections: [
      {
        heading: 'The scams to watch for',
        body: (
          <>
            <p>
              <strong>Advance-fee and "pay first" scams.</strong> The seller asks
              for full payment upfront — often with pressure ("only 2 left!",
              "pay now or I sell to someone else") — then vanishes or sends
              nothing.
            </p>
            <p>
              <strong>Too-good-to-be-true pricing.</strong> A ₦150,000 phone
              listed at ₦60,000 is not a deal; it is bait. Scammers use
              unrealistic prices to trigger impulse buys before you think.
            </p>
            <p>
              <strong>Off-platform pressure.</strong> Legitimate sellers do not
              mind a secure payment layer. Anyone who refuses escrow, insists on
              bank transfer to a personal account, or asks you to pay outside
              any traceable system is a red flag.
            </p>
            <p>
              <strong>Fake proof of payment.</strong> Screenshots of "successful"
              transfers can be faked. Funds are only real when verified by the
              payment provider.
            </p>
          </>
        ),
      },
      {
        heading: 'Red flags checklist before you pay',
        body: (
          <ul className="list-disc space-y-2 pl-5">
            <li>The seller refuses to use any escrow or buyer-protection service.</li>
            <li>They push you to pay quickly, outside business hours, or via a method with no dispute path.</li>
            <li>The price is far below market value with no clear reason.</li>
            <li>You cannot verify the seller — no physical address, no verifiable history, brand-new account.</li>
            <li>They ask for payment to a different name or account than the seller's.</li>
            <li>They avoid written terms — amount, delivery date, what "delivered" means.</li>
          </ul>
        ),
      },
      {
        heading: 'The structural fix: escrow',
        body: (
          <p>
            The common thread in every scam above is that money moves before the
            buyer has anything to show for it. Escrow removes that ordering
            problem. On Otaflick, the seller creates the transaction with clear
            terms, the buyer pays through Paystack, and the money is held until
            the seller delivers and the buyer approves. If the seller never
            delivers, the buyer opens a dispute and can be refunded — the seller
            cannot simply run off with the cash, because they never had it.
          </p>
        ),
      },
      {
        heading: 'If you have already been scammed',
        body: (
          <p>
            If you paid outside escrow and suspect fraud, report it to your bank
            or payment provider immediately, file a report with the Nigeria
            Police Force (via your local station or the NPC social media
            channels), and keep every message and receipt. For transactions on
            Otaflick, use the in-platform dispute process — it is faster and the
            funds are still recoverable while locked.
          </p>
        ),
      },
    ],
    faqs: [
      { q: 'Is it safe to buy from Instagram vendors in Nigeria?', a: 'It can be — if you use a payment layer that protects you. Paying a stranger directly by bank transfer or cash is the risky part; escrow removes that risk by holding funds until you confirm delivery.' },
      { q: 'What is the safest way to pay an online seller?', a: 'Pay through a platform that holds the funds in escrow and only releases them after you approve the delivery. Avoid direct transfers to personal accounts, especially to sellers you cannot verify.' },
      { q: 'Can I get my money back if a seller scams me?', a: 'With escrow like Otaflick, yes — open a dispute within 14 days with your evidence and the funds are locked pending review. Without escrow, recovery depends on your bank or the police.' },
      { q: 'Do legitimate Nigerian sellers use escrow?', a: 'Increasingly yes — reputable vendors use escrow as a trust signal, because it proves to buyers that they stand behind the deal.' },
    ],
  },

  buySafelyInstagram: {
    path: '/buy-safely-on-instagram',
    metaTitle: 'How to Safely Buy from Instagram Vendors in Nigeria — Otaflick',
    metaDescription: 'A step-by-step guide to buying safely from Instagram vendors in Nigeria: verify the seller, agree on terms, pay through escrow, inspect delivery, and release payment.',
    eyebrow: 'Social commerce safety',
    title: 'How to Buy Safely from Instagram Vendors in Nigeria',
    subtitle: 'Instagram shops are everywhere in Nigeria — and so are the scams. Here is a safe way to buy that protects you on every order.',
    intro: (
      <p>
        Thousands of Nigerian businesses sell through Instagram — fashion,
        gadgets, beauty products, food. The platform is great for discovery, but
        Instagram itself does not hold your money or verify sellers. The safe
        pattern is simple: agree on terms, pay through escrow, inspect what
        arrives, then release. Here is how to do it on Otaflick.
      </p>
    ),
    sections: [
      {
        heading: 'Step 1 — Agree on the deal in writing',
        body: (
          <p>
            Before any money moves, agree on the exact item, price, delivery
            method, location and deadline. On Otaflick the seller creates the
            transaction with all of this written down — which matters, because
            "the blue dress" or "delivery by Friday" means different things to
            different people. Written terms are what a dispute gets resolved
            against.
          </p>
        ),
      },
      {
        heading: 'Step 2 — Pay through a payment link, not a bank transfer',
        body: (
          <p>
            The seller sends you an Otaflick payment link — you can receive it in
            your Instagram DMs and pay wherever is convenient. You pay through
            Paystack, and the funds are held in escrow. The seller never sees
            your money directly, and you never send cash to a stranger's account.
          </p>
        ),
      },
      {
        heading: 'Step 3 — Inspect before you approve',
        body: (
          <p>
            When the item arrives (or the seller submits delivery proof for
            services), you have an inspection window to check it against what was
            agreed. Wrong item, damaged goods, incomplete work — this is the
            moment to request a change or open a dispute, while your money is
            still protected. Once you approve, the funds release to the seller.
          </p>
        ),
      },
      {
        heading: 'Step 4 — Know your seller first',
        body: (
          <p>
            Escrow protects the transaction, not the merchant's reputation — so
            still do basic checks: look at their page history, reviews, tagged
            posts and how long the account has existed. Ask for a video call or
            store visit for high-value orders. Escrow is the safety net; good
            judgment is still the first line of defence.
          </p>
        ),
      },
    ],
    faqs: [
      { q: 'Can I use Otaflick for an Instagram purchase?', a: 'Yes. The seller creates a transaction on Otaflick and sends you a payment link — your Instagram conversation stays exactly where it is.' },
      { q: 'What if the Instagram seller sends the wrong item?', a: 'Do not approve the delivery. Request a change or open a dispute within 14 days with photos as evidence — the funds stay locked until the dispute is resolved.' },
      { q: 'Does the seller need to be on Otaflick too?', a: 'Yes, both parties need free accounts — but setup takes minutes and the buyer side is just accepting the terms and paying the link.' },
      { q: 'Is there a fee for buying?', a: 'The platform fee is charged on the transaction (5% on free accounts, 3% capped on PRO), and payment-processing charges are shown at checkout before you pay.' },
    ],
  },

  whatsappEscrow: {
    path: '/whatsapp-escrow',
    metaTitle: 'WhatsApp Escrow in Nigeria — Protect Chat Deals with Otaflick',
    metaDescription: 'How to protect WhatsApp transactions in Nigeria with escrow. Keep your chat, agree terms, hold funds until delivery — no more paying strangers upfront.',
    eyebrow: 'Messaging commerce',
    title: 'Escrow for WhatsApp Transactions in Nigeria',
    subtitle: 'Half of Nigeria trades in WhatsApp chats. Otaflick adds the missing piece — a secure payment layer that keeps your conversation exactly where it is.',
    intro: (
      <p>
        WhatsApp is where a huge share of Nigerian buying and selling happens —
        vendors post in status, buyers negotiate in chat, and deals close with a
        bank transfer and a prayer. That last part is the problem. Otaflick lets
        you keep the WhatsApp conversation but replace the risky bank transfer
        with escrow: agree the terms, pay through a secure link, deliver, approve,
        release.
      </p>
    ),
    sections: [
      {
        heading: 'Why WhatsApp deals are risky',
        body: (
          <p>
            In a typical WhatsApp deal, one person sends money via bank transfer
            or POS and the other promises to deliver. There is no record of what
            was agreed beyond chat screenshots, no neutral party holding the
            funds, and no way to reverse a transfer once it is sent. If the
            seller ghosts you, your bank transfer is gone.
          </p>
        ),
      },
      {
        heading: 'How escrow fits into a WhatsApp deal',
        body: (
          <>
            <p>
              <strong>The chat stays on WhatsApp.</strong> Negotiate, ask questions
              and build trust exactly as you do now.
            </p>
            <p>
              <strong>The money moves through Otaflick.</strong> When you are
              ready, the seller creates the transaction with the agreed amount,
              description and deadline, then sends you a payment link in the same
              WhatsApp chat.
            </p>
            <p>
              <strong>Delivery and approval happen in the open.</strong> The
              seller submits delivery proof on Otaflick — photos, files, links —
              and you approve or dispute it there. Everything is timestamped and
              logged, so there is a real record if anything goes wrong.
            </p>
          </>
        ),
      },
      {
        heading: 'What changes for the seller',
        body: (
          <p>
            Sellers benefit too: instead of trusting that a bank transfer will
            not be reversed or that a buyer will not claim non-delivery, the
            funds are already secured before work begins. For larger jobs,
            milestones let you get paid in stages — each milestone released only
            after the buyer approves that stage.
          </p>
        ),
      },
      {
        heading: 'Limits to know',
        body: (
          <p>
            Otaflick is not a chat app and does not replace WhatsApp — it is the
            payment and protection layer underneath your deal. It also does not
            verify that a counterparty is who they claim to be; escrow protects
            the transaction mechanics, so still apply normal scam-awareness to
            who you trade with.
          </p>
        ),
      },
    ],
    faqs: [
      { q: 'Can I really keep using WhatsApp with escrow?', a: 'Yes — that is the intended workflow. Negotiate on WhatsApp, then use Otaflick only for the agreement, payment, delivery proof and approval.' },
      { q: 'Is escrow better than bank transfer for WhatsApp deals?', a: 'For stranger-to-stranger deals, yes: bank transfers cannot be reversed and give you no dispute path, while escrow holds funds until you confirm delivery.' },
      { q: 'What if the buyer refuses escrow?', a: 'That is itself a signal. Legitimate sellers and buyers have nothing to lose from a secure payment layer — pressure to pay directly by transfer is a common scam pattern.' },
      { q: 'Does it work for small amounts?', a: 'Yes, though the platform fee (5% free, 3% capped on PRO) plus processing charges may make very small transactions less economical — it is best for orders where the protection is worth the fee.' },
    ],
  },

  buyerProtection: {
    path: '/buyer-protection',
    metaTitle: 'Buyer Protection in Nigeria — How Otaflick Keeps You Safe',
    metaDescription: 'How Otaflick protects buyers in Nigeria: funds held in escrow until you approve delivery, inspection windows, disputes with evidence, and refunds when sellers fail.',
    eyebrow: 'For buyers',
    title: 'Buyer Protection on Otaflick',
    subtitle: 'When you buy from strangers online, your money should not move until you have what you paid for. Here is how Otaflick protects buyers.',
    intro: (
      <p>
        Otaflick was designed around one buyer fear: paying for something and
        never receiving it. Every part of the transaction flow — payment links,
        escrow holding, delivery proof, inspection windows and disputes — exists
        to make sure your money only reaches the seller after you confirm the
        deal was fulfilled.
      </p>
    ),
    sections: [
      {
        heading: 'Your money is held, not sent',
        body: (
          <p>
            When you pay through an Otaflick payment link, your money goes through
            Paystack and is held for the transaction — it does not land in the
            seller's hands. The seller can see that payment was verified, which
            is what they need to start work, but they cannot withdraw it.
          </p>
        ),
      },
      {
        heading: 'You control the release',
        body: (
          <p>
            After the seller submits delivery proof, you get an inspection window
            to review what arrived against what was agreed. Approve and the funds
            release. Spot a problem? Request a change or open a dispute — your
            money stays locked while it is reviewed.
          </p>
        ),
      },
      {
        heading: 'Disputes are evidence-based',
        body: (
          <p>
            If something goes wrong, you open a dispute from the transaction page
            within 14 days, attach your evidence — photos, messages, delivery
            links, records — and both sides get to respond. Otaflick's team
            reviews the agreed terms against the delivery and can resolve in your
            favour with a refund or partial release. See the{' '}
            <a href="/dispute-policy" className="font-semibold text-brand-600 hover:underline">Dispute Resolution Policy</a>.
          </p>
        ),
      },
      {
        heading: 'Written terms protect you',
        body: (
          <p>
            Every Otaflick transaction has the amount, description, deadlines and
            milestones written down before you pay — so "as agreed" is not a
            matter of opinion at dispute time. For bigger purchases, ask the
            seller to split the deal into milestones so you never have all your
            exposure in one release.
          </p>
        ),
      },
    ],
    faqs: [
      { q: 'What if the seller never delivers?', a: 'Open a dispute within 14 days with your evidence. If the review finds the seller failed to deliver, you receive a refund — the seller never had access to your funds.' },
      { q: 'Can the seller trick me into approving?', a: 'Approval is always your explicit action (or the expiry of the agreed inspection window). Take your time during inspection — that window exists for you.' },
      { q: 'What does buyer protection cost?', a: 'The platform fee is 5% on free accounts or 3% capped at ₦4,500 per transaction on PRO, plus payment-processing charges shown at checkout.' },
      { q: 'Is my payment information safe?', a: 'Payments are processed by Paystack, a regulated Nigerian payment provider — Otaflick never sees or stores your card details.' },
    ],
  },

  sellerProtection: {
    path: '/seller-protection',
    metaTitle: 'Seller Protection in Nigeria — Get Paid Safely with Otaflick',
    metaDescription: 'How Otaflick protects sellers in Nigeria: guaranteed funded deals, milestone payments, delivery proof, and protection against buyer fraud and false disputes.',
    eyebrow: 'For sellers',
    title: 'Seller Protection on Otaflick',
    subtitle: 'Stop doing work for buyers who might not pay. On Otaflick, the money is secured before you lift a finger.',
    intro: (
      <p>
        The seller's nightmare is familiar: you deliver the goods or finish the
        work, and the buyer vanishes, claims non-delivery, or sends a reversed
        transfer. Otaflick flips the script — funds are verified and held before
        you start, delivery is documented, and releases follow the agreed terms.
      </p>
    ),
    sections: [
      {
        heading: 'Get paid before you work',
        body: (
          <p>
            When a buyer pays through your Otaflick payment link, the payment is
            verified by Paystack and the funds are held in escrow. You can see
            the secured amount before you begin — no more "I sent it, check your
            account" or fake transfer screenshots.
          </p>
        ),
      },
      {
        heading: 'Milestones for bigger jobs',
        body: (
          <p>
            Split large projects into milestones — each with its own amount and
            deadline. The buyer approves each stage before the next is released,
            so you are never exposed for the full job at once, and the buyer gets
            accountability at every step.
          </p>
        ),
      },
      {
        heading: 'Your delivery is documented',
        body: (
          <p>
            Submit delivery proof — photos, files, links, descriptions — through
            the platform. Everything is timestamped and logged, so if a buyer
            claims non-delivery, the record shows exactly what you delivered and
            when.
          </p>
        ),
      },
      {
        heading: 'Protection against bad-faith buyers',
        body: (
          <p>
            Buyers who open frivolous disputes to avoid payment can face account
            restrictions under our{' '}
            <a href="/dispute-policy" className="font-semibold text-brand-600 hover:underline">Dispute Resolution Policy</a>.
            And if a buyer simply refuses to engage, the review process still
            weighs the evidence — a documented delivery with an expired inspection
            window leads to release, not to the buyer keeping leverage forever.
          </p>
        ),
      },
      {
        heading: 'Keep your customers wherever they are',
        body: (
          <p>
            Your buyers can come from Instagram, WhatsApp, Jiji or anywhere — you
            just send them a payment link. Otaflick handles the agreement,
            funding, delivery proof and release, so you spend your time on the
            work, not chasing payments.
          </p>
        ),
      },
    ],
    faqs: [
      { q: 'When do I actually receive the money?', a: 'After the buyer approves the delivery (or the inspection window expires without a valid dispute) and the payout is confirmed by the payment provider — released to your Otaflick wallet minus the platform fee.' },
      { q: 'What if the buyer opens a dispute unfairly?', a: 'Both parties submit evidence and our team reviews it against the agreed terms. Documented deliveries with met acceptance criteria resolve in the seller\'s favour.' },
      { q: 'Do I need technical skills to use Otaflick?', a: 'No — creating a transaction and sending a payment link takes minutes, and everything is guided step by step.' },
      { q: 'How much does it cost sellers?', a: 'The platform fee is 5% on free accounts, or 3% capped at ₦4,500 per transaction on PRO subscriptions, plus payment-processing charges shown at checkout.' },
    ],
  },
};

export const GUIDE_LIST = Object.values(GUIDES);
