const STEPS = ['Agree', 'Fund', 'Deliver', 'Approve', 'Release'];

// Living escrow-flow visual: a glowing packet travels the stages while each
// node pulses as the packet reaches it. The 6s loop is shared by the packet
// travel and node pulse animations so they stay in sync.
export default function FlowViz() {
  return (
    <div className="relative mx-auto w-full max-w-3xl px-2">
      {/* Track */}
      <div className="absolute left-[10%] right-[10%] top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-stone-200 via-brand-300 to-stone-200" />
      {/* Traveling packet */}
      <div className="flow-packet hidden sm:block" />
      {/* Nodes + labels */}
      <div className="relative flex items-start justify-between">
        {STEPS.map((step, i) => (
          <div key={step} className="flex w-[19%] flex-col items-center gap-3">
            <span
              className="flow-node flex h-4 w-4 items-center justify-center rounded-full bg-white ring-2 ring-brand-500"
              style={{ animationDelay: `${(i * 6) / STEPS.length}s` }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
            </span>
            <span className="text-center font-display text-[11px] font-bold uppercase tracking-widest text-stone-500 sm:text-xs">
              <span className="mr-1 text-brand-500">{String(i + 1).padStart(2, '0')}</span>
              {step}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
