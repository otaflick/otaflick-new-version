import { GUIDE_LIST } from './pages/public/guides';

export interface PublicRoute {
  path: string;
  title: string;
  description: string;
}

const CORE_ROUTES: PublicRoute[] = [
  {
    path: '/',
    title: 'Otaflick — Secure escrow payments for Nigerian buyers & sellers',
    description: 'Otaflick is a Nigerian escrow platform for products and services. Agree on the terms, fund the transaction through Paystack, receive what you paid for, and release the money only when the deal is fulfilled.',
  },
  {
    path: '/how-it-works',
    title: 'How Otaflick Works — 7-Step Escrow Process',
    description: 'Create a transaction, send a secure payment link, buyer pays through Paystack, funds held in escrow, seller delivers, buyer approves, funds released. See the full Otaflick escrow process.',
  },
  {
    path: '/pricing',
    title: 'Otaflick Pricing — 5% Free Plan, 3% Capped on PRO',
    description: 'Otaflick fees: 5% platform fee on free accounts, or 3% capped at ₦4,500 per transaction on PRO (₦1,000/month). Payment-processing charges shown at checkout.',
  },
  {
    path: '/security',
    title: 'Security — How Otaflick Protects Your Transactions',
    description: 'How Otaflick keeps escrow transactions safe: backend authorization, signature-verified payment webhooks, immutable ledger, audit trail and rate limiting.',
  },
  {
    path: '/faq',
    title: 'Otaflick FAQ — Escrow, Fees, Disputes & More',
    description: 'Answers to common questions about Otaflick escrow transactions in Nigeria: how payments are held, when money is released, fees, milestones, disputes and referrals.',
  },
  {
    path: '/terms',
    title: 'Terms of Service — Otaflick Escrow',
    description: 'The terms governing use of Otaflick, the Nigerian escrow and transaction-protection platform. Covers accounts, transactions, fees, disputes and Nigerian law.',
  },
  {
    path: '/privacy',
    title: 'Privacy Policy — Otaflick',
    description: 'How Otaflick collects, uses and protects your personal data on its Nigerian escrow platform — account data, transactions, payments and your rights.',
  },
  {
    path: '/dispute-policy',
    title: 'Dispute Resolution Policy — Otaflick',
    description: 'How transaction disputes are opened, reviewed and resolved on Otaflick — evidence, locked funds, resolution outcomes and appeals.',
  },
];

export const PUBLIC_ROUTES: PublicRoute[] = [
  ...CORE_ROUTES,
  ...GUIDE_LIST.map((g) => ({
    path: g.path,
    title: g.metaTitle,
    description: g.metaDescription,
  })),
];
