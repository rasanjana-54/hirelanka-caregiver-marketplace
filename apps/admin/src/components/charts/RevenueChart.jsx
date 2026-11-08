export const RevenueChart = ({ payments }) => {
  const months = [];
  const now = new Date();
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    months.push({
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleDateString('en', { month: 'short' }),
      total: 0
    });
  }

  payments.forEach(payment => {
    if (payment.status !== 'verified') return;
    const date = new Date(payment.verifiedAt || payment.createdAt);
    if (Number.isNaN(date.getTime())) return;
    const month = months.find(item => item.key === `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
    if (month) month.total += Number(payment.amount || 0);
  });

  const maximum = Math.max(...months.map(month => month.total), 1);
  return (
    <div aria-label="Verified revenue by month" className="mt-6 grid h-48 grid-cols-6 items-end gap-3 rounded-xl border border-slate-200 bg-white p-5" role="img">
      {months.map(month => (
        <div className="flex h-full flex-col items-center justify-end gap-2" key={month.key} title={`Rs. ${month.total.toLocaleString('en-LK')}`}>
          <div className="w-full rounded-t-md bg-emerald-600" style={{ height: `${Math.max((month.total / maximum) * 100, 2)}%` }} />
          <span className="text-xs text-slate-500">{month.label}</span>
        </div>
      ))}
    </div>
  );
};
