import { useMemo, useState } from 'react';
import { mockSchools, mockLearners } from '../../api/mock';
import { attendanceRate, assessmentContinuity } from '../../utils/scoring';
import type { AttendanceCode, AssessmentCode } from '../../types';

export default function Reports() {
  const [tab, setTab] = useState<'schools' | 'learners'>('schools');

  const learnerRows = useMemo(() => {
    return mockLearners.slice(0, 40).map(l => {
      const attCodes: AttendanceCode[] = Array.from({ length: 10 }, () => (Math.random() > 0.2 ? 'P' : 'A'));
      const asmCodes: AssessmentCode[] = Array.from({ length: 10 }, () => (Math.random() > 0.3 ? 'S' : 'N'));
      return {
        studyId: l.studyId,
        schoolCode: mockSchools.find(s => s._id === l.schoolId)?.schoolCode ?? '',
        grade: l.grade,
        gender: l.gender,
        baselineRisk: l.baselineRisk,
        attendance: attendanceRate(attCodes) ?? 0,
        assessment: assessmentContinuity(asmCodes) ?? 0,
      };
    });
  }, []);

  return (
    <div className="space-y-3 md:space-y-4">
      <h1 className="text-lg md:text-2xl font-bold text-brand-800">Reports</h1>

      <div className="flex gap-2">
        <Tab active={tab === 'schools'} onClick={() => setTab('schools')}>School summary</Tab>
        <Tab active={tab === 'learners'} onClick={() => setTab('learners')}>Learner outcomes</Tab>
      </div>

      {tab === 'schools' && (
        <div className="card">
          <div className="md:hidden divide-y divide-slate-100">
            {mockSchools.map(s => {
              const ls = mockLearners.filter(l => l.schoolId === s._id);
              const mean = ls.length
                ? ls.reduce((a, l) => a + (l.priorTermAttendanceRate ?? 0), 0) / ls.length : 0;
              return (
                <div key={s._id} className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-mono text-xs text-slate-500">{s.schoolCode}</div>
                    <div className="text-sm text-slate-700">{s.condition} · n={ls.length}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-brand-700">{mean.toFixed(1)}%</div>
                    <div className="text-[10px] text-slate-500">prior att.</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left p-2 font-semibold text-slate-600">School</th>
                  <th className="text-left p-2 font-semibold text-slate-600">Condition</th>
                  <th className="text-right p-2 font-semibold text-slate-600">n</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Mean prior attendance</th>
                </tr>
              </thead>
              <tbody>
                {mockSchools.map(s => {
                  const ls = mockLearners.filter(l => l.schoolId === s._id);
                  const mean = ls.length
                    ? ls.reduce((a, l) => a + (l.priorTermAttendanceRate ?? 0), 0) / ls.length : 0;
                  return (
                    <tr key={s._id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="p-2 font-mono">{s.schoolCode}</td>
                      <td className="p-2">
                        <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                          s.condition === 'LDPS'
                            ? 'bg-brand-600 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}>
                          {s.condition}
                        </span>
                      </td>
                      <td className="p-2 text-right">{ls.length}</td>
                      <td className="p-2 text-right">{mean.toFixed(1)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'learners' && (
        <div className="card">
          <div className="md:hidden divide-y divide-slate-100">
            {learnerRows.map(r => (
              <div key={r.studyId} className="p-3">
                <div className="flex items-center justify-between mb-1">
                  <div className="font-mono text-xs text-slate-500">{r.studyId}</div>
                  <div className="text-xs text-slate-600">{r.gender} · G{r.grade}</div>
                </div>
                <div className="text-xs text-slate-500 mb-2">{r.schoolCode} · {r.baselineRisk}</div>
                <div className="flex gap-2">
                  <div className="flex-1 bg-slate-50 rounded p-2 text-center">
                    <div className="text-[10px] text-slate-500">Attendance</div>
                    <div className="font-bold text-brand-700">{r.attendance.toFixed(0)}%</div>
                  </div>
                  <div className="flex-1 bg-slate-50 rounded p-2 text-center">
                    <div className="text-[10px] text-slate-500">Assessment</div>
                    <div className="font-bold text-brand-700">{r.assessment.toFixed(0)}%</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left p-2 font-semibold text-slate-600">Study ID</th>
                  <th className="text-left p-2 font-semibold text-slate-600">School</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Grade</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Gender</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Risk</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Attendance %</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Assessment %</th>
                </tr>
              </thead>
              <tbody>
                {learnerRows.map(r => (
                  <tr key={r.studyId} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-2 font-mono text-xs">{r.studyId}</td>
                    <td className="p-2">{r.schoolCode}</td>
                    <td className="p-2 text-right">{r.grade}</td>
                    <td className="p-2 text-right">{r.gender}</td>
                    <td className="p-2 text-right">{r.baselineRisk}</td>
                    <td className="p-2 text-right font-semibold text-brand-700">{r.attendance.toFixed(1)}</td>
                    <td className="p-2 text-right font-semibold text-brand-700">{r.assessment.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`px-3 py-2 rounded text-sm font-medium transition ${
        active
          ? 'bg-brand-600 text-white shadow-sm'
          : 'bg-white border border-slate-300 text-slate-700 hover:bg-brand-50'
      }`}>
      {children}
    </button>
  );
}