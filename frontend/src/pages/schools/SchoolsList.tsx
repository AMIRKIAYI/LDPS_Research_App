import { useEffect, useMemo, useState } from 'react';
import { mockApi } from '../../api/mock';
import { useAuth } from '../../auth/AuthContext';
import type { School } from '../../types';

export default function SchoolsList() {
  const { user } = useAuth();
  const [schools, setSchools] = useState<School[]>([]);

  useEffect(() => { mockApi.getSchools().then(setSchools); }, []);

  const visibleSchools = useMemo(() => {
    if (user?.role === 'RESEARCHER' || user?.role === 'COUNTY_OFFICER') return schools;
    return schools.filter(s => s._id === user?.schoolId);
  }, [schools, user]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg md:text-2xl font-bold text-brand-800">Schools</h1>
        {user?.role === 'TEACHER' || user?.role === 'HEADTEACHER' ? (
          <p className="text-xs text-slate-500 mt-1">
            You can see only your own school.
          </p>
        ) : null}
      </div>

      {visibleSchools.length === 0 && (
        <div className="card p-6 text-center text-slate-500">
          No school assigned to your account.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
        {visibleSchools.map(s => (
          <div key={s._id} className="card p-3 md:p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="font-mono text-xs md:text-sm text-slate-500">{s.schoolCode}</div>
              <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                s.condition === 'LDPS' ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-700'
              }`}>{s.condition}</span>
            </div>
            <div className="font-semibold mt-1 text-sm md:text-base text-slate-800">{s.name}</div>
            <div className="text-xs md:text-sm text-slate-500 mt-2">
              Pair: {s.pairId ?? '—'} · G7–9: {s.enrollmentG79} · PTR {s.pupilTeacherRatio.toFixed(1)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}