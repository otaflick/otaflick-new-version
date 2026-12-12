import { Link } from 'react-router-dom';
import PageMeta from './PageMeta';
import JsonLd from './JsonLd';
import Reveal, { RevealGroup } from './Reveal';
import type { ReactNode } from 'react';

export interface GuideSection {
  heading: string;
  body: ReactNode;
}

export interface Guide {
  path: string;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  intro: ReactNode;
  sections: GuideSection[];
  faqs: { q: string; a: string }[];
}

export default function GuidePage({ guide }: { guide: Guide }) {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: guide.faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <div>
      <PageMeta title={guide.metaTitle} description={guide.metaDescription} />
      <JsonLd data={faqSchema} />

      {/* Hero */}
      <section className="relative overflow-hidden py-20 text-center">
        <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_0%,rgba(249,115,22,0.12),transparent_70%)]" />
        <div className="relative mx-auto max-w-3xl px-4">
          <p className="anim-fade-up text-sm font-semibold uppercase tracking-widest text-brand-600" style={{ animationDelay: '0.05s' }}>{guide.eyebrow}</p>
          <h1 className="anim-fade-up mt-3 font-display text-4xl font-extrabold text-navy-900 md:text-5xl" style={{ animationDelay: '0.15s' }}>{guide.title}</h1>
          <p className="anim-fade-up mt-5 text-lg leading-relaxed text-stone-600" style={{ animationDelay: '0.25s' }}>{guide.subtitle}</p>
        </div>
      </section>

      {/* Intro */}
      <section className="mx-auto max-w-3xl px-4 pb-4">
        <Reveal className="card spotlight p-8 text-[15px] leading-relaxed text-stone-700">{guide.intro}</Reveal>
      </section>

      {/* Sections */}
      <section className="mx-auto max-w-3xl px-4 py-10">
        <RevealGroup className="space-y-6">
        {guide.sections.map((s, i) => (
          <div key={s.heading} className="card spotlight p-8">
            <div className="flex items-start gap-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 font-display text-sm font-extrabold text-brand-600 ring-1 ring-brand-200">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-navy-900">{s.heading}</h2>
                <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-stone-600">{s.body}</div>
              </div>
            </div>
          </div>
        ))}
        </RevealGroup>
      </section>

      {/* FAQs */}
      <section className="mx-auto max-w-3xl px-4 pb-16">
        <Reveal className="text-center">
          <h2 className="font-display text-2xl font-extrabold text-navy-900">Frequently asked questions</h2>
        </Reveal>
        <RevealGroup className="mt-8 space-y-3">
          {guide.faqs.map((f) => (
            <details key={f.q} className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <summary className="cursor-pointer list-none font-semibold text-navy-900 marker:hidden">
                <span className="mr-2 text-brand-500 group-open:hidden">+</span>
                <span className="mr-2 hidden text-brand-500 group-open:inline">−</span>
                {f.q}
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.a}</p>
            </details>
          ))}
        </RevealGroup>
      </section>

      {/* CTA */}
      <section className="border-t border-stone-200/70 bg-[#faf9f7] py-16 text-center">
        <Reveal>
          <h2 className="font-display text-2xl font-extrabold text-navy-900">Ready to transact safely?</h2>
          <p className="mx-auto mt-3 max-w-xl text-stone-600">
            Create your free Otaflick account and protect your next transaction in minutes.
          </p>
          <Link to="/register" className="btn-primary mt-8 inline-block px-9 py-4 text-base">
            Get Started Free
          </Link>
          <p className="mt-4 text-sm text-stone-500">
            Questions? <Link to="/faq" className="font-semibold text-brand-600 hover:underline">Read the FAQ</Link> or see{' '}
            <Link to="/how-it-works" className="font-semibold text-brand-600 hover:underline">how it works</Link>.
          </p>
        </Reveal>
      </section>
    </div>
  );
}
