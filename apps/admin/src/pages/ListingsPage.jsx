import { useEffect, useState } from 'react';
import { DataTable } from '../components/common/DataTable';
import { adminApi } from '../services/adminApi';

export const ListingsPage = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminApi('/admin/dashboard')
      .then(result => { if (active) setData(result); })
      .catch(failure => { if (active) setError(failure instanceof Error ? failure.message : 'Could not load listings.'); });
    return () => { active = false; };
  }, []);

  return (
    <section>
      <h1 className="text-2xl font-bold">Listings</h1>
      <p className="mt-1 text-sm text-slate-500">Caregiver and agency listings</p>
      {error && <p className="mt-5 text-sm text-red-700" role="alert">{error}</p>}
      {!data && !error && <p className="mt-6 text-sm text-slate-500">Loading listings…</p>}
      {data && <>
        <h2 className="mb-3 mt-6 text-lg font-semibold">Caregivers</h2>
        <DataTable columns={[{ key: 'fullName', label: 'Name' }, { key: 'email', label: 'Email' }, { key: 'isVerified', label: 'Verified', render: value => value ? 'Yes' : 'Pending' }]} rows={data.caregivers || []} />
        <h2 className="mb-3 mt-8 text-lg font-semibold">Agencies</h2>
        <DataTable columns={[{ key: 'agencyName', label: 'Agency' }, { key: 'email', label: 'Email' }, { key: 'isVerified', label: 'Verified', render: value => value ? 'Yes' : 'Pending' }]} rows={data.agencies || []} />
      </>}
    </section>
  );
};
