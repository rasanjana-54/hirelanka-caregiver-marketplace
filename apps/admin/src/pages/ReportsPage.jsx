import { useEffect, useState } from 'react';
import { RevenueChart } from '../components/charts/RevenueChart';
import { adminApi } from '../services/adminApi';

export const ReportsPage = () => {
  const [summary, setSummary] = useState(null);
  const [payments, setPayments] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminApi('/admin/dashboard')
      .then(data => {
        if (!active) return;
        setSummary(data.summary);
        setPayments(data.payments || []);
      })
      .catch(failure => { if (active) setError(failure instanceof Error ? failure.message : 'Could not load reports.'); });
    return () => { active = false; };
  }, []);

  return (
    <section>
      <h1 className="text-2xl font-bold">Reports</h1>
      <p className="mt-1 text-sm text-slate-500">Current marketplace totals</p>
      {error && <p className="mt-5 text-sm text-red-700" role="alert">{error}</p>}
      {!summary && !error && <p className="mt-6 text-sm text-slate-500">Loading reports…</p>}
      {summary && <>
        <h2 className="mt-7 text-lg font-semibold">Verified revenue</h2>
        <RevenueChart payments={payments} />
      </>}
      {summary && <dl className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Object.entries(summary).map(([label, value]) => (
          <div className="rounded-xl border border-slate-200 bg-white p-5" key={label}>
            <dt className="text-sm capitalize text-slate-500">{label.replace(/[A-Z]/g, letter => ` ${letter.toLowerCase()}`)}</dt>
            <dd className="mt-2 text-xl font-bold">{label === 'revenue' ? `Rs. ${Number(value || 0).toLocaleString('en-LK')}` : value ?? '—'}</dd>
          </div>
        ))}
      </dl>}
    </section>
  );
};
