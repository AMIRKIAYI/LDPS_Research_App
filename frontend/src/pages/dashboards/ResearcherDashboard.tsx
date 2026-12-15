import { useEffect, useState } from 'react';
import { mockSchools, mockLearners } from '../../api/mock';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function ResearcherDashboard() {
  const [rows, setRows] = useState<Array<{ schoolCode: string; condition: string; n: number; avgPriorAtt: number }>>([]);

  useEffect(() => {
    const r = mockSchools.map(s => {
      const ls = mockLearners.filter(l => l.schoolId === s._id);
      const sum = ls.reduce((a, l) => a + (l.priorTermAttendanceRate ?? 0), 0);
      return {
        schoolCode: s.schoolCode,
        condition: s.condition,
        n: ls.length,
        avgPriorAtt: ls.length ? +(sum / ls.length).toFixed(1) : 0,
      };
    });
    setRows(r);
  }, []);

  const totalLearners = mockLearners.length;
  const ldpsSchools = mockSchools.filter(s => s.condition === 'LDPS').length;
  const routineSchools = mockSchools.filter(s => s.condition === 'ROUTINE').length;

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl md:text-2xl font-bold text-brand-800">Researcher Dashboard</h1>
        <div className="text-xs text-slate-500 hidden sm:block">Study overview</div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <StatCard label="LDPS schools" value={ldpsSchools} accent />
        <StatCard label="Routine schools" value={routineSchools} />
        <StatCard label="Learner records" value={totalLearners.toLocaleString()} />
        <StatCard label="Instruments" value="A–F" />
      </div>

      <div className="card p-3 md:p-4">
        <h2 className="font-semibold mb-2 text-sm md:text-base text-slate-800">
          Prior-term attendance by school
        </h2>
        <div className="h-64 md:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="schoolCode" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="avgPriorAtt" name="Prior-term attendance %" fill="#1F7A4D" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold p-3 md:p-4 pb-2 text-sm md:text-base text-slate-800">Schools</h2>
        <div className="md:hidden divide-y divide-slate-100">
          {mockSchools.map(s => (
            <div key={s._id} className="p-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono text-xs text-slate-500">{s.schoolCode}</div>
                <div className="font-medium text-sm truncate">{s.name}</div>
                <div className="text-xs text-slate-500 mt-1">
                  G7–9: {s.enrollmentG79} · PTR {s.pupilTeacherRatio.toFixed(1)}
                </div>
              </div>
              <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold shrink-0 ${
                s.condition === 'LDPS' ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-700'
              }`}>{s.condition}</span>
            </div>
          ))}
        </div>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-y border-slate-200">
              <tr>
                <th className="text-left p-2 font-semibold text-slate-600">Code</th>
                <th className="text-left p-2 font-semibold text-slate-600">Condition</th>
                <th className="text-right p-2 font-semibold text-slate-600">Enrolment</th>
                <th className="text-right p-2 font-semibold text-slate-600">Teachers</th>
                <th className="text-right p-2 font-semibold text-slate-600">PTR</th>
              </tr>
            </thead>
            <tbody>
              {mockSchools.map(s => (
                <tr key={s._id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="p-2 font-mono">{s.schoolCode}</td>
                  <td className="p-2">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                      s.condition === 'LDPS' ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-700'
                    }`}>{s.condition}</span>
                  </td>
                  <td className="p-2 text-right">{s.enrollmentG79}</td>
                  <td className="p-2 text-right">{s.teachersG79}</td>
                  <td className="p-2 text-right">{s.pupilTeacherRatio.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div className={`card p-3 md:p-4 ${accent ? 'border-l-4 border-l-brand-600' : ''}`}>
      <div className="text-[10px] md:text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="text-xl md:text-2xl font-bold text-brand-800 mt-1">{value}</div>
    </div>
  );
}