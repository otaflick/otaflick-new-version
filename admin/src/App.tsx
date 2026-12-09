import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from './components/AdminLayout';
import AdminProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Disputes from './pages/Disputes';
import Referrals from './pages/Referrals';
import Settings from './pages/Settings';
import AuditLogs from './pages/AuditLogs';
import Payouts from './pages/Payouts';

export default function App() {
  return (
    <Routes>
      <Route path="/admin/login" element={<Login />} />

      <Route
        path="/admin"
        element={
          <AdminProtectedRoute>
            <AdminLayout>
              <Dashboard />
            </AdminLayout>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/admin/transactions"
        element={
          <AdminProtectedRoute>
            <AdminLayout>
              <Transactions />
            </AdminLayout>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/admin/disputes"
        element={
          <AdminProtectedRoute>
            <AdminLayout>
              <Disputes />
            </AdminLayout>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/admin/referrals"
        element={
          <AdminProtectedRoute>
            <AdminLayout>
              <Referrals />
            </AdminLayout>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <AdminProtectedRoute>
            <AdminLayout>
              <Settings />
            </AdminLayout>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <AdminProtectedRoute>
            <AdminLayout>
              <AuditLogs />
            </AdminLayout>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/admin/payouts"
        element={
          <AdminProtectedRoute>
            <AdminLayout>
              <Payouts />
            </AdminLayout>
          </AdminProtectedRoute>
        }
      />

      <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
