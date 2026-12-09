import { useState, ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { to: '/admin', label: 'Overview', icon: '◧' },
  { to: '/admin/transactions', label: 'Transactions', icon: '⇄' },
  { to: '/admin/disputes', label: 'Disputes', icon: '⚠' },
  { to: '/admin/referrals', label: 'Referrals', icon: '↗' },
  { to: '/admin/payouts', label: 'Payouts', icon: '💸' },
  { to: '/admin/settings', label: 'Settings', icon: '⚙' },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: '☰' },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  function handleLogout() {
    logout();
    navigate('/admin/login');
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#faf9f7]">
      {/* Sidebar */}
      <aside
        className={`flex flex-col border-r border-stone-200 bg-white transition-all duration-200 ${
          sidebarOpen ? 'w-60' : 'w-16'
        }`}
      >
          <div className="flex h-16 items-center justify-between border-b border-stone-100 px-4">
          <div className="flex items-center gap-3">
            <Logo to="/admin" size={28} />
            {sidebarOpen && (
              <span className="text-lg font-extrabold tracking-tight text-navy-900 font-display">
                Admin
              </span>
            )}
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? '◁' : '▷'}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/admin'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                }`
              }
            >
              <span className="text-base">{item.icon}</span>
              {sidebarOpen && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-stone-100 p-3">
          {sidebarOpen && user && (
            <div className="mb-2 px-2">
              <p className="truncate text-sm font-medium text-stone-900">{user.name}</p>
              <p className="truncate text-xs text-stone-400">{user.email}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-stone-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <span>⏻</span>
            {sidebarOpen && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
