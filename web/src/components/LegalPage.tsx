import type { ReactNode } from 'react';
import PageMeta from './PageMeta';
import { RevealGroup } from './Reveal';

export default function LegalPage({ title, updated, metaTitle, metaDescription, children }: { title: string; updated: string; metaTitle?: string; metaDescription?: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20">
      <PageMeta
        title={metaTitle ?? `${title} — Otaflick`}
        description={metaDescription ?? `Otaflick ${title.toLowerCase()} — Otaflick Technologies Ltd., Benin City, Edo State, Nigeria.`}
      />
      <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">Legal</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold text-navy-900 md:text-5xl">{title}</h1>
      <p className="mt-3 text-sm text-stone-500">Last updated: {updated} · Otaflick Technologies Ltd., Benin City, Edo State, Nigeria</p>
      <RevealGroup className="legal-prose mt-12 space-y-8 text-[15px] leading-relaxed text-stone-600">
        {children}
      </RevealGroup>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-xl font-bold text-navy-900">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}
