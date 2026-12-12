import { useEffect } from 'react';

export default function PageMeta({ title, description }: { title: string; description: string }) {
  useEffect(() => {
    document.title = title;
    let el = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!el) {
      el = document.createElement('meta');
      el.name = 'description';
      document.head.appendChild(el);
    }
    el.content = description;
    return () => {
      document.title = 'Otaflick — Secure escrow payments for Nigerian buyers & sellers';
    };
  }, [title, description]);
  return null;
}
