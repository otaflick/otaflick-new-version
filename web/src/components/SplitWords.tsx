import { ReactNode } from 'react';
import { useReveal } from './Reveal';

// Mask-reveal heading: each word slides up from behind an overflow mask,
// staggered left to right. `text` must be a plain string.
export default function SplitWords({ text, className = '', delay = 0 }: { text: string; className?: string; delay?: number }) {
  const { ref, armed, visible } = useReveal<HTMLSpanElement>();
  const words = text.split(' ');

  return (
    <span ref={ref} className={`${armed ? `sw-group ${visible ? 'is-visible' : ''}` : ''} ${className}`}>
      {words.map((w, i) => (
        <span key={i} className="sw-mask">
          <span className="sw-word" style={{ '--d': `${delay + i * 70}ms` } as React.CSSProperties}>
            {w}
            {i < words.length - 1 ? ' ' : ''}
          </span>
        </span>
      ))}
    </span>
  );
}
