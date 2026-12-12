import { Link } from 'react-router-dom';
import Logo from './Logo';

const PRODUCT_LINKS = [
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/security', label: 'Security' },
  { to: '/faq', label: 'FAQ' },
];

const GUIDE_LINKS = [
  { to: '/how-escrow-works', label: 'How Escrow Works' },
  { to: '/avoid-online-shopping-scams', label: 'Avoid Shopping Scams' },
  { to: '/buy-safely-on-instagram', label: 'Buy Safely on Instagram' },
  { to: '/whatsapp-escrow', label: 'WhatsApp Escrow' },
  { to: '/buyer-protection', label: 'Buyer Protection' },
  { to: '/seller-protection', label: 'Seller Protection' },
];

const LEGAL_LINKS = [
  { to: '/terms', label: 'Terms of Service' },
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/dispute-policy', label: 'Dispute Policy' },
];

const FLOW = ['Agree', 'Fund', 'Deliver', 'Approve', 'Release'];

export default function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-[#faf9f7]">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-stone-500">
              Transaction protection for Nigerian buyers and sellers. Agree, fund, deliver, approve, release.
            </p>
            <div className="mt-6 flex gap-3">
              {[
                { label: 'X (Twitter)', href: '#', icon: '𝕏' },
                { label: 'Instagram', href: '#', icon: '◎' },
                { label: 'LinkedIn', href: '#', icon: 'in' },
              ].map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-sm font-semibold text-stone-500 ring-1 ring-stone-200 transition hover:bg-brand-600 hover:text-white hover:ring-brand-600"
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Product */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-stone-900">Product</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {PRODUCT_LINKS.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-stone-500 transition-colors hover:text-brand-600">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Guides */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-stone-900">Guides</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {GUIDE_LINKS.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-stone-500 transition-colors hover:text-brand-600">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-stone-900">Legal</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {LEGAL_LINKS.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-stone-500 transition-colors hover:text-brand-600">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-stone-900">Head Office</h3>
            <address className="mt-4 space-y-1.5 text-sm not-italic leading-relaxed text-stone-500">
              <p className="font-semibold text-stone-700">Otaflick Technologies Ltd.</p>
              <p>Plot 12, Residential Layout<br />Benin City, Edo State<br />Nigeria</p>
              <p className="pt-2">
                <a href="mailto:support@otaflick.com.ng" className="transition-colors hover:text-brand-600">
                  support@otaflick.com.ng
                </a>
              </p>
            </address>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {FLOW.map((step, i) => (
                <span key={step} className="flex items-center gap-1.5 text-[11px]">
                  <span className="rounded-full bg-white px-2.5 py-1 font-medium text-stone-500 ring-1 ring-stone-200">
                    {step}
                  </span>
                  {i < FLOW.length - 1 && <span className="text-stone-300">→</span>}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-stone-200 pt-8 text-xs text-stone-400 md:flex-row">
          <p>© {new Date().getFullYear()} Otaflick Technologies Ltd. All rights reserved.</p>
          <p className="text-center md:text-right">
            Money movement handled through regulated payment infrastructure.
          </p>
        </div>
      </div>
    </footer>
  );
}
