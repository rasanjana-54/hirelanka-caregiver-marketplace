import { useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';

const metrics = [
  ['Total users', 'totalUsers'],
  ['Caregivers', 'totalCaregivers'],
  ['Pending caregivers', 'pendingCaregivers'],
  ['Pending agencies', 'pendingAgencies'],
  ['Pending payments', 'pendingPayments'],
  ['Verified revenue', 'revenue', value => `Rs. ${Number(value || 0).toLocaleString('en-LK')}`]
];

export const DashboardPage = () => {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminApi('/admin/dashboard')
      .then(data => { if (active) setSummary(data.summary); })
      .catch(failure => { if (active) setError(failure instanceof Error ? failure.message : 'Could not load dashboard.'); });
    return () => { active = false; };
  }, []);

  return (
    <section>
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="mt-1 text-sm text-slate-500">Marketplace administration overview</p>
      {error && <p className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700" role="alert">{error}</p>}
      {!summary && !error && <p className="mt-6 text-sm text-slate-500">Loading dashboard…</p>}
      {summary && <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map(([label, key, format = value => value ?? '—']) => (
          <article className="rounded-xl border border-slate-200 bg-white p-5" key={key}>
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold">{format(summary[key])}</p>
          </article>
        ))}
      </div>}
    </section>
  );
};
