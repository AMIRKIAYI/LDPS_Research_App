export default function StatusBadge({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'success' | 'warn' | 'danger';
  children: React.ReactNode;
}) {
  const cls = {
    info:    'bg-slate-100 text-slate-700 border border-slate-200',
    success: 'bg-brand-50 text-brand-700 border border-brand-200',
    warn:    'bg-amber-50 text-amber-800 border border-amber-200',
    danger:  'bg-red-50 text-red-700 border border-red-200',
  }[tone];
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${cls}`}>
      {children}
    </span>
  );
}