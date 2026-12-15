import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { mockSchools, mockLearners } from '../../api/mock';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const school = mockSchools.find(s => s._id === user?.schoolId);
  const learners = mockLearners.filter(l => l.schoolId === user?.schoolId);

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-brand-800">
          Welcome, {user?.name}
        </h1>
        <p className="text-sm text-slate-500 mt-1">{school?.name ?? 'Your school'}</p>
      </div>

      <div className="card p-4">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base mb-3">This week</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <TaskCard to="/instruments/attendance" title="Mark attendance"
            desc="Instrument A — daily codes for your stream" accent />
          <TaskCard to="/instruments/assessment" title="Log assessment submissions"
            desc="Instrument B — block-level task codes" accent />
          <TaskCard to="/instruments/questionnaire" title="Questionnaire (Week 0 / 12)"
            desc="Instrument D — only at baseline and endline" />
        </div>
      </div>

      <div className="card p-4">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base mb-3">Your school</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Stat label="Learners G7–9" value={learners.length} />
          <Stat label="Teachers" value={school?.teachersG79 ?? 0} />
          <Stat label="PTR" value={school?.pupilTeacherRatio.toFixed(1) ?? '—'} />
        </div>
      </div>
    </div>
  );
}

function TaskCard({ to, title, desc, accent }: { to: string; title: string; desc: string; accent?: boolean }) {
  return (
    <Link to={to}
      className={`block p-3 rounded border transition hover:bg-brand-50 ${
        accent ? 'border-brand-300 bg-brand-50' : 'border-slate-200 bg-white'
      }`}>
      <div className="font-semibold text-brand-800 text-sm">{title}</div>
      <div className="text-xs text-slate-500 mt-1">{desc}</div>
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="text-xs text-slate-500 uppercase tracking-wide">{label}</div>
      <div className="text-xl font-bold text-brand-700">{value}</div>
    </div>
  );
}