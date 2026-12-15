import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { mockSchools, mockLearners } from '../../api/mock';

export default function HeadteacherDashboard() {
  const { user } = useAuth();
  const school = mockSchools.find(s => s._id === user?.schoolId);
  const learners = mockLearners.filter(l => l.schoolId === user?.schoolId);
  const isLDPS = school?.condition === 'LDPS';

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-brand-800">
          Welcome, {user?.name}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {school?.name ?? 'Your school'} ·{' '}
          <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
            isLDPS ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-700'
          }`}>{school?.condition}</span>
        </p>
      </div>

      <div className="card p-4">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base mb-3">This week</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {isLDPS && (
            <TaskCard to="/instruments/fidelity" title="Fill fidelity checklist"
              desc="Instrument C — 21 items, one per week" accent />
          )}
          {!isLDPS && (
            <TaskCard to="/instruments/routine" title="Fill routine practice"
              desc="Instrument F — record this week's practices" accent />
          )}
          <TaskCard to="/instruments/attendance/verify" title="Verify attendance"
            desc="Check this week's grid against the register and sign" />
          <TaskCard to="/instruments/assessment/verify" title="Verify assessment"
            desc="Confirm the block's submission records" />
          <TaskCard to="/instruments/interview" title="Endline interview (Week 12)"
            desc="Only due at the end of the term" />
        </div>
      </div>

      <div className="card p-4">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base mb-3">School at a glance</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Stat label="Grade 7–9 learners" value={learners.length} />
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