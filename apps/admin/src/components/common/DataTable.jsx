export const DataTable = ({ columns, rows, emptyMessage = 'No records found.' }) => (
  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
    <table className="w-full text-left text-sm">
      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
        <tr>{columns.map(column => <th className="px-4 py-3 font-semibold" key={column.key}>{column.label}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rows.length ? rows.map((row, index) => (
          <tr key={row.id || index}>
            {columns.map(column => (
              <td className="px-4 py-3 text-slate-700" key={column.key}>
                {column.render ? column.render(row[column.key], row) : String(row[column.key] ?? '—')}
              </td>
            ))}
          </tr>
        )) : (
          <tr><td className="px-4 py-8 text-center text-slate-500" colSpan={columns.length}>{emptyMessage}</td></tr>
        )}
      </tbody>
    </table>
  </div>
);
