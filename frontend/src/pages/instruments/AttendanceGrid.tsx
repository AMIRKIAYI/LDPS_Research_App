import { useEffect, useMemo, useState } from 'react';
import { mockApi } from '../../api/mock';
import { useAuth } from '../../auth/AuthContext';
import type { AttendanceCode, AttendanceRecord, Learner, School, Stream } from '../../types';
import { ATTENDANCE_CODE_LABELS, summarizeWeek } from '../../utils/scoring';
import StatusBadge from '../../components/StatusBadge';

const CODES: AttendanceCode[] = ['P', 'L', 'A', 'E', 'S', 'T', 'C'];

function weekDates(week: number): Date[] {
  const termStart = new Date(new Date().getFullYear(), 0, 5);
  const base = new Date(termStart);
  base.setDate(termStart.getDate() + (week - 1) * 7);
  return [0, 1, 2, 3, 4].map(i => {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    return d;
  });
}

export default function AttendanceGrid() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'TEACHER';
  const isResearcher = user?.role === 'RESEARCHER';
  const readOnly = !isTeacher && !isResearcher;

  const [schools, setSchools] = useState<School[]>([]);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [streamId, setStreamId] = useState('');
  const [week, setWeek] = useState(1);
  const [grid, setGrid] = useState<Record<string, AttendanceCode>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    mockApi.getSchools().then(all => {
      // Teachers and Headteachers: only their own school
      if (user?.role === 'TEACHER' || user?.role === 'HEADTEACHER') {
        setSchools(all.filter(s => s._id === user.schoolId));
        if (user.schoolId) setSchoolId(user.schoolId);
      } else {
        setSchools(all);
      }
    });
  }, [user]);

  useEffect(() => {
    if (!schoolId) { setStreams([]); return; }
    mockApi.getStreams(schoolId).then(setStreams);
    setStreamId('');
  }, [schoolId]);

  useEffect(() => {
    if (!streamId) { setLearners([]); return; }
    mockApi.getLearners(streamId).then(setLearners);
    setGrid({}); setNotes({});
  }, [streamId]);

  const days = useMemo(() => weekDates(week), [week]);
  const cellKey = (lid: string, d: Date) => `${lid}|${d.toISOString().slice(0, 10)}`;

  function setCode(lid: string, d: Date, code: AttendanceCode) {
    if (readOnly) return;
    setGrid(g => {
      const next = { ...g, [cellKey(lid, d)]: code };
      if (code === 'T') {
        const idx = days.findIndex(x => x.toISOString() === d.toISOString());
        for (let j = idx + 1; j < days.length; j++) delete next[cellKey(lid, days[j])];
      }
      return next;
    });
  }

  function setNote(lid: string, val: string) {
    if (readOnly) return;
    setNotes(n => ({ ...n, [lid]: val }));
  }

  const rows = useMemo(() => {
    return learners.map(l => {
      const codes = days.map(d => grid[cellKey(l._id, d)]);
      const summary = summarizeWeek(codes);
      const exitDayIdx = codes.findIndex(c => c === 'T');
      return { learner: l, codes, summary, exitDayIdx, notes: notes[l._id] ?? '' };
    });
  }, [learners, days, grid, notes]);

  async function submit() {
    setErr('');
    for (const r of rows) {
      for (let i = 0; i < days.length; i++) {
        if (r.exitDayIdx !== -1 && i > r.exitDayIdx) continue;
        if (!r.codes[i]) {
          setErr(`Missing code for ${r.learner.studyId} on ${days[i].toDateString()}.`);
          return;
        }
      }
    }
    const records: AttendanceRecord[] = [];
    for (const r of rows) {
      for (let i = 0; i < days.length; i++) {
        if (r.exitDayIdx !== -1 && i > r.exitDayIdx) continue;
        if (r.codes[i]) {
          records.push({
            learnerId: r.learner._id, date: days[i].toISOString(),
            code: r.codes[i] as AttendanceCode, notes: r.notes,
          });
        }
      }
    }
    if (!records.length) { setErr('Nothing to submit'); return; }
    await mockApi.submitAttendance({ streamId, schoolId, week, records });
    setMsg(`Submitted ${records.length} records for week ${week}.`);
  }

  return (
    <div className="space-y-3 md:space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-lg md:text-2xl font-bold text-brand-800 leading-tight">
          Instrument A — Weekly Attendance
        </h1>
        {readOnly && (
          <StatusBadge tone="info">Read-only (headteachers verify on the Verify attendance page)</StatusBadge>
        )}
      </div>

      <div className="card p-3 grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 text-xs md:text-sm">
        <div>
          <div className="text-[10px] md:text-xs text-slate-500">School Study ID</div>
          <div className="font-mono truncate text-slate-800">{schools.find(s => s._id === schoolId)?.schoolCode ?? 'SCH–____'}</div>
        </div>
        <div>
          <div className="text-[10px] md:text-xs text-slate-500">Stream Cluster ID</div>
          <div className="font-mono truncate text-slate-800">{streams.find(s => s._id === streamId)?.streamCode ?? 'CLU–____'}</div>
        </div>
        <div>
          <div className="text-[10px] md:text-xs text-slate-500">Grade / Stream</div>
          <div className="text-slate-800">{streams.find(s => s._id === streamId)?.grade ? `Grade ${streams.find(s => s._id === streamId)?.grade}` : '—'}</div>
        </div>
        <div>
          <div className="text-[10px] md:text-xs text-slate-500">Week</div>
          <div className="text-slate-800">Week {week} of 12</div>
        </div>
      </div>

      <div className="card p-3 md:p-4 flex flex-col md:flex-row md:flex-wrap gap-3 md:items-end">
        <div className="md:min-w-[200px]">
          <label className="block text-[10px] md:text-xs text-slate-500">School</label>
          <select value={schoolId} onChange={e => setSchoolId(e.target.value)}
            disabled={user?.role === 'TEACHER' || user?.role === 'HEADTEACHER'}
            className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm disabled:bg-slate-100 focus:ring-2 focus:ring-brand-400 outline-none">
            <option value="">— Select school —</option>
            {schools.map(s => <option key={s._id} value={s._id}>{s.schoolCode} ({s.condition})</option>)}
          </select>
        </div>
        <div className="md:min-w-[180px]">
          <label className="block text-[10px] md:text-xs text-slate-500">Stream</label>
          <select value={streamId} onChange={e => setStreamId(e.target.value)}
            className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
            <option value="">— Select stream —</option>
            {streams.map(s => <option key={s._id} value={s._id}>{s.streamCode}</option>)}
          </select>
        </div>
        <div className="md:min-w-[120px]">
          <label className="block text-[10px] md:text-xs text-slate-500">Week</label>
          <select value={week} onChange={e => setWeek(Number(e.target.value))}
            className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
            {Array.from({ length: 12 }, (_, i) => i + 1).map(w => <option key={w} value={w}>{w}</option>)}
          </select>
        </div>
        {!readOnly && (
          <button onClick={submit} disabled={!learners.length}
            className="w-full md:w-auto px-4 py-2.5 rounded bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50 transition">
            Submit week {week}
          </button>
        )}
      </div>

      {msg && <StatusBadge tone="success">{msg}</StatusBadge>}
      {err && <StatusBadge tone="danger">{err}</StatusBadge>}

      {learners.length > 0 && (
        <>
          <div className="md:hidden space-y-2">
            {rows.map(({ learner: l, codes, summary, exitDayIdx, notes: note }) => (
              <div key={l._id} className="card p-3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="font-mono text-xs text-slate-500">{l.studyId}</div>
                    <div className="text-xs text-slate-500">Grade {l.grade} · {l.gender}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-brand-700">
                      {summary.attendanceRate == null ? '—' : `${summary.attendanceRate.toFixed(0)}%`}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      P{summary.daysPresent} · A{summary.daysAbsentUnexcused} · E{summary.daysAbsentExcused}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1">
                  {days.map((d, i) => {
                    const disabled = readOnly || (exitDayIdx !== -1 && i > exitDayIdx);
                    return (
                      <div key={d.toISOString()} className="text-center">
                        <div className="text-[9px] text-slate-500 mb-0.5">
                          {d.toLocaleDateString(undefined, { weekday: 'short' })}
                        </div>
                        <select
                          value={codes[i] ?? ''}
                          disabled={disabled}
                          onChange={e => setCode(l._id, d, e.target.value as AttendanceCode)}
                          className={`w-full px-1 py-1 border rounded text-xs text-center focus:ring-2 focus:ring-brand-400 outline-none ${
                            disabled ? 'bg-slate-100 text-slate-400 border-slate-200' : 'border-slate-300 bg-white'
                          }`}>
                          <option value="">—</option>
                          {CODES.map(c => <option key={c} value={c} title={ATTENDANCE_CODE_LABELS[c]}>{c}</option>)}
                        </select>
                      </div>
                    );
                  })}
                </div>

                <input value={note} onChange={e => setNote(l._id, e.target.value)}
                  disabled={readOnly}
                  placeholder="Notes / barrier observed"
                  className="mt-2 w-full px-2 py-1.5 border border-slate-300 rounded text-xs focus:ring-2 focus:ring-brand-400 outline-none disabled:bg-slate-100" />
              </div>
            ))}

            <details className="card p-3 text-xs text-slate-600">
              <summary className="font-medium cursor-pointer">Legend & rules</summary>
              <div className="mt-2 space-y-1">
                <div><b>P</b> Present · <b>L</b> Late · <b>A</b> Absent (no explanation) · <b>E</b> Excused · <b>S</b> Sick</div>
                <div><b>T</b> Transfer (exit day, then blank) · <b>C</b> School closed</div>
                <div>Attendance rate = Days present ÷ Expected days × 100</div>
              </div>
            </details>
          </div>

          <div className="hidden md:block card overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="text-left p-2 font-semibold text-slate-600">Learner Study ID</th>
                  {days.map(d => (
                    <th key={d.toISOString()} className="text-center p-2 font-semibold text-slate-600">
                      {d.toLocaleDateString(undefined, { weekday: 'short' })}
                      <div className="text-[10px] text-slate-500 font-normal">
                        {d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' })}
                      </div>
                    </th>
                  ))}
                  <th className="text-right p-2 font-semibold text-slate-600">Present<br/>(P+L)</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Absent<br/>unexcused<br/>(A)</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Absent<br/>excused<br/>(E+S)</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Expected<br/>days</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Attendance<br/>rate (%)</th>
                  <th className="text-left p-2 font-semibold text-slate-600">Notes / barrier observed</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ learner: l, codes, summary, exitDayIdx, notes: note }) => (
                  <tr key={l._id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-2 font-mono">{l.studyId}</td>
                    {days.map((d, i) => {
                      const disabled = readOnly || (exitDayIdx !== -1 && i > exitDayIdx);
                      return (
                        <td key={d.toISOString()} className="p-1 text-center">
                          <select
                            value={codes[i] ?? ''}
                            disabled={disabled}
                            onChange={e => setCode(l._id, d, e.target.value as AttendanceCode)}
                            className={`px-1 py-0.5 border rounded text-xs focus:ring-2 focus:ring-brand-400 outline-none ${
                              disabled ? 'bg-slate-100 text-slate-400 border-slate-200' : 'border-slate-300 bg-white'
                            }`}>
                            <option value="">—</option>
                            {CODES.map(c => <option key={c} value={c} title={ATTENDANCE_CODE_LABELS[c]}>{c}</option>)}
                          </select>
                        </td>
                      );
                    })}
                    <td className="p-2 text-right font-mono">{summary.daysPresent}</td>
                    <td className="p-2 text-right font-mono">{summary.daysAbsentUnexcused}</td>
                    <td className="p-2 text-right font-mono">{summary.daysAbsentExcused}</td>
                    <td className="p-2 text-right font-mono">{summary.expectedDays}</td>
                    <td className="p-2 text-right font-mono font-semibold text-brand-700">
                      {summary.attendanceRate == null ? '—' : `${summary.attendanceRate.toFixed(1)}%`}
                    </td>
                    <td className="p-2">
                      <input value={note} onChange={e => setNote(l._id, e.target.value)}
                        disabled={readOnly}
                        placeholder="e.g. livestock moved"
                        className="w-full px-1.5 py-0.5 border border-slate-300 rounded text-xs focus:ring-2 focus:ring-brand-400 outline-none disabled:bg-slate-100" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="p-3 text-xs text-slate-500 border-t border-slate-200 space-y-1">
              <div><b>Codes:</b> P Present · L Late (present) · A Absent, no explanation · E Excused (non-illness) · S Sick (documented) · T Transfer/withdrawal (exit day, then blank) · C School closed.</div>
              <div><b>Attendance rate</b> = Days present ÷ Expected days × 100, to one decimal place. Expected days exclude C days and days after T.</div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}