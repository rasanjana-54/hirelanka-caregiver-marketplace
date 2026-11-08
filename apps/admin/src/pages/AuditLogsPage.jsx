import { useEffect, useState } from 'react';
import { DataTable } from '../components/common/DataTable';
import { adminApi } from '../services/adminApi';

export const AuditLogsPage = () => {
  const [logs, setLogs] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminApi('/admin/audit-logs')
      .then(data => { if (active) setLogs(data.logs || []); })
      .catch(failure => { if (active) setError(failure instanceof Error ? failure.message : 'Could not load audit logs.'); });
    return () => { active = false; };
  }, []);

  return (
    <section>
      <h1 className="text-2xl font-bold">Audit logs</h1>
      <p className="mt-1 text-sm text-slate-500">Administrator actions recorded by the API</p>
      {error && <p className="mt-5 text-sm text-red-700" role="alert">{error}</p>}
      {!logs && !error && <p className="mt-6 text-sm text-slate-500">Loading audit logs…</p>}
      {logs && <div className="mt-6"><DataTable columns={[
        { key: 'createdAt', label: 'Date', render: value => value ? new Date(value).toLocaleString() : '—' },
        { key: 'adminName', label: 'Administrator' },
        { key: 'action', label: 'Action' },
        { key: 'targetType', label: 'Target' },
        { key: 'targetId', label: 'Target ID' }
      ]} rows={logs} /></div>}
    </section>
  );
};
