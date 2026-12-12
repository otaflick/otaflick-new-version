import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import PublicNavbar from './components/PublicNavbar';
import ProtectedRoute from './components/ProtectedRoute';
import Footer from './components/Footer';
import Home from './pages/public/Home';
import HowItWorks from './pages/public/HowItWorks';
import Pricing from './pages/public/Pricing';
import Security from './pages/public/Security';
import FAQ from './pages/public/FAQ';
import Terms from './pages/public/Terms';
import Privacy from './pages/public/Privacy';
import DisputePolicy from './pages/public/DisputePolicy';
import ScrollProgress from './components/ScrollProgress';
import GuidePage from './components/GuidePage';
import { GUIDE_LIST } from './pages/public/guides';
import Login from './pages/public/Login';
import Register from './pages/public/Register';
import Invitation from './pages/public/Invitation';
import VerifyEmail from './pages/public/VerifyEmail';
import PaymentReturn from './pages/app/PaymentReturn';
import Dashboard from './pages/app/Dashboard';
import Transactions from './pages/app/Transactions';
import CreateTransaction from './pages/app/CreateTransaction';
import TransactionDetail from './pages/app/TransactionDetail';
import Profile from './pages/app/Profile';
import Wallet from './pages/app/Wallet';

function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <PublicNavbar />
      {children}
      <Footer />
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  const location = useLocation();
  return (
    <>
      <ScrollToTop />
      <ScrollProgress />
      <div key={location.pathname} className="page-enter">
    <Routes>
      <Route path="/" element={<PublicShell><Home /></PublicShell>} />
      <Route path="/how-it-works" element={<PublicShell><HowItWorks /></PublicShell>} />
      <Route path="/pricing" element={<PublicShell><Pricing /></PublicShell>} />
      <Route path="/security" element={<PublicShell><Security /></PublicShell>} />
      <Route path="/faq" element={<PublicShell><FAQ /></PublicShell>} />
      <Route path="/terms" element={<PublicShell><Terms /></PublicShell>} />
      <Route path="/privacy" element={<PublicShell><Privacy /></PublicShell>} />
      <Route path="/dispute-policy" element={<PublicShell><DisputePolicy /></PublicShell>} />
      {GUIDE_LIST.map((g) => (
        <Route key={g.path} path={g.path} element={<PublicShell><GuidePage guide={g} /></PublicShell>} />
      ))}
      <Route path="/login" element={<PublicShell><Login /></PublicShell>} />
      <Route path="/register" element={<PublicShell><Register /></PublicShell>} />
      <Route path="/invite/:ref" element={<Invitation />} />
      <Route path="/verify-email/:token" element={<VerifyEmail />} />
      <Route path="/payment/return" element={<PaymentReturn />} />
      <Route path="/payment/callback" element={<PaymentReturn />} />

      <Route path="/app" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/app/transactions" element={<ProtectedRoute><Transactions /></ProtectedRoute>} />
      <Route path="/app/transactions/new" element={<ProtectedRoute><CreateTransaction /></ProtectedRoute>} />
      <Route path="/app/transactions/:ref" element={<ProtectedRoute><TransactionDetail /></ProtectedRoute>} />
      <Route path="/app/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/app/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />

      <Route path="*" element={<PublicShell><div className="py-24 text-center"><h1 className="text-3xl font-bold text-navy-900">Page not found</h1></div></PublicShell>} />
    </Routes>
      </div>
    </>
  );
}
