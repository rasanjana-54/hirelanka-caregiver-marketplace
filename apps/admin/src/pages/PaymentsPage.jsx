import { useEffect, useState } from 'react';
import { DataTable } from '../components/common/DataTable';
import { adminApi } from '../services/adminApi';

export const PaymentsPage = () => {
  const [payments, setPayments] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminApi('/admin/dashboard')
      .then(data => { if (active) setPayments(data.payments || []); })
      .catch(failure => { if (active) setError(failure instanceof Error ? failure.message : 'Could not load payments.'); });
    return () => { active = false; };
  }, []);

  return (
    <section>
      <h1 className="text-2xl font-bold">Payments</h1>
      <p className="mt-1 text-sm text-slate-500">Payment records and verification status</p>
      {error && <p className="mt-5 text-sm text-red-700" role="alert">{error}</p>}
      {!payments && !error && <p className="mt-6 text-sm text-slate-500">Loading payments…</p>}
      {payments && <div className="mt-6"><DataTable columns={[
        { key: 'payerName', label: 'Payer' },
        { key: 'paymentType', label: 'Type' },
        { key: 'amount', label: 'Amount', render: value => `Rs. ${Number(value || 0).toLocaleString('en-LK')}` },
        { key: 'status', label: 'Status' },
        { key: 'reference', label: 'Reference' }
      ]} rows={payments} /></div>}
    </section>
  );
};
