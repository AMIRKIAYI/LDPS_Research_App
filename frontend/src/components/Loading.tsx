export default function Loading({ label = 'Loading…' }: { label?: string }) {
  return <div className="p-6 text-center text-slate-500">{label}</div>;
}