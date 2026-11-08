import { Activity, ClipboardList, CreditCard, LayoutDashboard, LogOut, Users } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

const navigation = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/listings', label: 'Listings', icon: Users },
  { to: '/payments', label: 'Payments', icon: CreditCard },
  { to: '/reports', label: 'Reports', icon: ClipboardList },
  { to: '/audit-logs', label: 'Audit logs', icon: Activity },
  { to: '/admin-users', label: 'Admin users', icon: Users }
];

export const AdminLayout = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const logout = () => {
    onLogout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen md:flex">
      <aside className="flex w-full flex-col bg-slate-950 p-5 text-white md:min-h-screen md:w-64">
        <div className="mb-8">
          <p className="text-lg font-bold">HireLanka Care</p>
          <p className="mt-1 text-xs text-slate-400">Administration</p>
        </div>
        <nav className="flex flex-wrap gap-1 md:flex-col">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink
              className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${isActive ? 'bg-emerald-700 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
              key={to}
              to={to}
            >
              <Icon size={17} />{label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto hidden border-t border-slate-800 pt-4 md:block">
          <p className="truncate text-sm font-medium">{user?.full_name || user?.email}</p>
          <button className="mt-3 flex items-center gap-2 text-sm text-slate-300 hover:text-white" onClick={logout} type="button">
            <LogOut size={16} />Sign out
          </button>
        </div>
        <button className="mt-4 flex items-center gap-2 text-sm text-slate-300 hover:text-white md:hidden" onClick={logout} type="button">
          <LogOut size={16} />Sign out
        </button>
      </aside>
      <main className="min-w-0 flex-1 p-5 md:p-8">
        <Outlet />
      </main>
    </div>
  );
};
