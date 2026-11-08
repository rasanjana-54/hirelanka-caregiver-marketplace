import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AdminLayout } from '../components/layout/AdminLayout';
import { AdminUsersPage } from '../pages/AdminUsersPage';
import { AuditLogsPage } from '../pages/AuditLogsPage';
import { DashboardPage } from '../pages/DashboardPage';
import { ListingsPage } from '../pages/ListingsPage';
import { LoginPage } from '../pages/LoginPage';
import { PaymentsPage } from '../pages/PaymentsPage';
import { ReportsPage } from '../pages/ReportsPage';
import { adminApi, clearAdminSession, loginAdmin } from '../services/adminApi';

const ProtectedRoutes = ({ checking, user, onLogout }) => {
  if (checking) return <p className="p-8 text-sm text-slate-500">Checking administrator session…</p>;
  if (!user) return <Navigate replace to="/login" />;
  return <AdminLayout onLogout={onLogout} user={user} />;
};

export const AdminRoutes = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(localStorage.getItem('hl_auth_token')));
  const [sessionError, setSessionError] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('hl_auth_token')) return undefined;
    let active = true;
    adminApi('/auth/me')
      .then(data => {
        if (!active) return;
        if (data.user?.user_type !== 'admin') {
          clearAdminSession();
          setSessionError('Administrator access is required.');
          return;
        }
        setUser(data.user);
      })
      .catch(failure => {
        if (active) setSessionError(failure instanceof Error ? failure.message : 'Could not verify administrator session.');
      })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);

  const signIn = async (email, password) => {
    const signedInUser = await loginAdmin(email, password);
    setSessionError('');
    setUser(signedInUser);
    navigate('/dashboard', { replace: true });
  };

  const signOut = () => {
    clearAdminSession();
    setUser(null);
  };

  return (
    <Routes>
      <Route element={<LoginPage error={sessionError} onLogin={signIn} />} path="/login" />
      <Route element={<ProtectedRoutes checking={checking} onLogout={signOut} user={user} />}>
        <Route element={<DashboardPage />} path="/dashboard" />
        <Route element={<ListingsPage />} path="/listings" />
        <Route element={<PaymentsPage />} path="/payments" />
        <Route element={<ReportsPage />} path="/reports" />
        <Route element={<AuditLogsPage />} path="/audit-logs" />
        <Route element={<AdminUsersPage />} path="/admin-users" />
      </Route>
      <Route element={<Navigate replace to={user ? '/dashboard' : '/login'} />} path="*" />
    </Routes>
  );
};
