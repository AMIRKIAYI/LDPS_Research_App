import { mockSchools } from '../../api/mock';

export default function CountyOfficerDashboard() {
  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-brand-800">County Officer Dashboard</h1>
        <p className="text-sm text-slate-500 mt-1">Read-only overview of the study across schools</p>
      </div>

      <div className="card p-4">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base mb-3">Schools in the study</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {mockSchools.map(s => (
            <div key={s._id} className="border border-slate-200 rounded p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-slate-500">{s.schoolCode}</span>
                <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                  s.condition === 'LDPS' ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-700'
                }`}>{s.condition}</span>
              </div>
              <div className="font-medium text-sm mt-1">{s.name}</div>
              <div className="text-xs text-slate-500 mt-1">
                G7–9: {s.enrollmentG79} · Teachers: {s.teachersG79}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}