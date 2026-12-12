import { ReactNode, useEffect, useRef, useState, CSSProperties } from 'react';

export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [armed, setArmed] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    setArmed(true);
    // Already on screen at mount — reveal immediately, no hidden flash.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setVisible(true);
            obs.disconnect();
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return { ref, armed, visible };
}

export default function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const { ref, armed, visible } = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`${armed ? `reveal ${visible ? 'is-visible' : ''}` : ''} ${className}`}
      style={{ '--rd': `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

// Wrap a container whose direct children should stagger in on scroll.
export function RevealGroup({ children, className = '' }: { children: ReactNode; className?: string }) {
  const { ref, armed, visible } = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={`${armed ? `reveal-group ${visible ? 'is-visible' : ''}` : ''} ${className}`}>
      {children}
    </div>
  );
}
