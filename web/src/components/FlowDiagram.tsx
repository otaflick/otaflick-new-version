const FLOW = ['Agree', 'Fund', 'Deliver', 'Approve', 'Release'];

export default function FlowDiagram({ light = false }: { light?: boolean }) {
  // `light` = rendered on a dark band
  const text = light ? 'text-white' : 'text-navy-900';
  const sub = light ? 'text-stone-400' : 'text-stone-400';
  const arrow = light ? 'text-brand-500' : 'text-brand-500';

  return (
    <div className="flex flex-wrap items-end justify-center gap-x-2 gap-y-6 sm:gap-x-4">
      {FLOW.map((step, i) => (
        <div key={step} className="anim-fade-up flex items-center gap-2 sm:gap-4" style={{ animationDelay: `${i * 0.12}s` }}>
          <div className="flex flex-col items-center">
            <span className={`font-display text-[10px] font-bold tracking-[0.2em] ${sub}`}>
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className={`font-display text-xl font-extrabold tracking-tight sm:text-2xl ${text}`}>
              {step}
            </span>
          </div>
          {i < FLOW.length - 1 && (
            <svg className={`h-5 w-5 shrink-0 sm:h-6 sm:w-6 ${arrow}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" className="flow-dash" />
            </svg>
          )}
        </div>
      ))}
    </div>
  );
}
