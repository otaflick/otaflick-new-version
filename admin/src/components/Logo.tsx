import { Link } from 'react-router-dom';

export default function Logo({ light = false, to = '/admin', size = 32 }: { light?: boolean; to?: string; size?: number }) {
  return (
    <Link to={to} className="flex items-center gap-2">
      <img
        src="/logo-mark.png"
        alt="Otaflick"
        style={{ height: size, width: size }}
        className="rounded-lg object-contain"
      />
      <span className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Otaflick
      </span>
    </Link>
  );
}
