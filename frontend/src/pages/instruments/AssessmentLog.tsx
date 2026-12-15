import { useEffect, useMemo, useState } from 'react';
import { mockApi } from '../../api/mock';
import { useAuth } from '../../auth/AuthContext';
import type { AssessmentCode, AssessmentRecord, Learner, School, Stream } from '../../types';
import { ASSESSMENT_CODE_LABELS, summarizeBlock } from '../../utils/scoring';
import StatusBadge from '../../components/StatusBadge';

const CODES: AssessmentCode[] = ['S', 'L', 'N', 'W', 'X'];
const TASKS = ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08'];

const CODE_COLOR: Record<AssessmentCode, string> = {
  S: 'bg-brand-600 text-white border-brand-600',
  L: 'bg-amber-500 text-white border-amber-500',
  N: 'bg-red-100 text-red-700 border-red-300',
  W: 'bg-slate-200 text-slate-600 border-slate-300',
  X: 'bg-slate-100 text-slate-500 border-slate-200',
};

export default function AssessmentLog() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'TEACHER';
  const isResearcher = user?.role === 'RESEARCHER';
  const readOnly = !isTeacher && !isResearcher;

  const [schools, setSchools] = useState<School[]>([]);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [streamId, setStreamId] = useState('');
  const [block, setBlock] = useState<1 | 2 | 3>(1);
  const [learningArea, setLearningArea] = useState<'English' | 'Mathematics' | 'Integrated Science'>('English');
  const [grid, setGrid] = useState<Record<string, AssessmentCode>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    mockApi.getSchools().then(all => {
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

  const cellKey = (lid: string, task: string) => `${lid}|${task}`;

  function setCode(lid: string, task: string, code: AssessmentCode) {
    if (readOnly) return;
    setGrid(g => ({ ...g, [cellKey(lid, task)]: code }));
  }

  function setNote(lid: string, val: string) {
    if (readOnly) return;
    setNotes(n => ({ ...n, [lid]: val }));
  }

  const rows = useMemo(() => {
    return learners.map(l => {
      const codes = TASKS.map(t => grid[cellKey(l._id, t)]);
      const summary = summarizeBlock(codes);
      return { learner: l, codes, summary, notes: notes[l._id] ?? '' };
    });
  }, [learners, grid, notes]);

  async function submit() {
    setErr('');
    for (const r of rows) {
      for (let i = 0; i < TASKS.length; i++) {
        if (!r.codes[i]) {
          setErr(`Missing code for ${r.learner.studyId} on ${TASKS[i]}.`);
          return;
        }
      }
      if (r.summary.hasZeroAssigned && !r.notes.trim()) {
        setErr(`${r.learner.studyId} has zero tasks assigned — please record the reason in Notes.`);
        return;
      }
    }
    const records: AssessmentRecord[] = [];
    for (const r of rows) {
      for (let i = 0; i < TASKS.length; i++) {
        records.push({
          learnerId: r.learner._id, learningArea, block,
          taskCode: TASKS[i], code: r.codes[i] as AssessmentCode, notes: r.notes,
        });
      }
    }
    await mockApi.submitAssessment({ schoolId, week: block, records });
    setMsg(`Submitted ${records.length} records for ${learningArea} Block ${block}.`);
  }

  return (
    <div className="space-y-3 md:space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-lg md:text-2xl font-bold text-brand-800 leading-tight">
          Instrument B — Assessment Continuity
        </h1>
        {readOnly && (
          <StatusBadge tone="info">Read-only (headteachers verify on the Verify assessment page)</StatusBadge>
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
          <div className="text-[10px] md:text-xs text-slate-500">Learning area</div>
          <div className="text-slate-800">{learningArea}</div>
        </div>
        <div>
          <div className="text-[10px] md:text-xs text-slate-500">Block</div>
          <div className="text-slate-800">Block {block}</div>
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
        <div className="md:min-w-[160px]">
          <label className="block text-[10px] md:text-xs text-slate-500">Learning area</label>
          <select value={learningArea} onChange={e => setLearningArea(e.target.value as any)}
            disabled={readOnly}
            className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm disabled:bg-slate-100 focus:ring-2 focus:ring-brand-400 outline-none">
            <option>English</option>
            <option>Mathematics</option>
            <option>Integrated Science</option>
          </select>
        </div>
        <div className="md:min-w-[110px]">
          <label className="block text-[10px] md:text-xs text-slate-500">Block</label>
          <select value={block} onChange={e => setBlock(Number(e.target.value) as 1 | 2 | 3)}
            disabled={readOnly}
            className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm disabled:bg-slate-100 focus:ring-2 focus:ring-brand-400 outline-none">
            <option value={1}>1 (w1–4)</option>
            <option value={2}>2 (w5–8)</option>
            <option value={3}>3 (w9–12)</option>
          </select>
        </div>
        {!readOnly && (
          <button onClick={submit} disabled={!learners.length}
            className="w-full md:w-auto px-4 py-2.5 rounded bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50 transition">
            Submit block {block}
          </button>
        )}
      </div>

      {msg && <StatusBadge tone="success">{msg}</StatusBadge>}
      {err && <StatusBadge tone="danger">{err}</StatusBadge>}

      {learners.length > 0 && (
        <>
          <div className="md:hidden space-y-2">
            {rows.map(({ learner: l, codes, summary, notes: note }) => (
              <div key={l._id} className="card p-3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="font-mono text-xs text-slate-500">{l.studyId}</div>
                    <div className="text-xs text-slate-500">Grade {l.grade} · {l.gender}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-bold text-brand-700">
                      {summary.continuityRate == null ? '—' : `${summary.continuityRate.toFixed(0)}%`}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {summary.submitted}/{summary.tasksAssigned}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-8 gap-1">
                  {TASKS.map((task, i) => {
                    const code = codes[i];
                    return (
                      <div key={task} className="text-center">
                        <div className="text-[9px] text-slate-500 mb-0.5">{task}</div>
                        <select
                          value={code ?? ''}
                          disabled={readOnly}
                          onChange={e => setCode(l._id, task, e.target.value as AssessmentCode)}
                          className={`w-full px-0 py-1 border rounded text-[10px] text-center outline-none focus:ring-2 focus:ring-brand-400 font-medium ${
                            code ? CODE_COLOR[code] : 'bg-white text-slate-500 border-slate-300'
                          } ${readOnly ? 'opacity-70' : ''}`}>
                          <option value="">—</option>
                          {CODES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-2 flex flex-wrap gap-1 text-[10px]">
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">Assigned: {summary.tasksAssigned}</span>
                  <span className="px-1.5 py-0.5 rounded bg-brand-50 text-brand-700">Submitted: {summary.submitted}</span>
                  <span className="px-1.5 py-0.5 rounded bg-brand-50 text-brand-700">On time: {summary.onTime}</span>
                </div>

                {summary.hasZeroAssigned && (
                  <div className="mt-2 text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded p-1.5">
                    Zero tasks assigned — record reason below.
                  </div>
                )}

                <input value={note} onChange={e => setNote(l._id, e.target.value)}
                  disabled={readOnly}
                  placeholder={summary.hasZeroAssigned ? 'Required: reason for zero assigned' : 'Notes (optional)'}
                  className={`mt-2 w-full px-2 py-1.5 border rounded text-xs outline-none focus:ring-2 focus:ring-brand-400 ${
                    summary.hasZeroAssigned && !note ? 'border-amber-400 bg-amber-50' : 'border-slate-300'
                  } disabled:bg-slate-100`} />
              </div>
            ))}
          </div>

          <div className="hidden md:block card overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="text-left p-2 font-semibold text-slate-600">Learner Study ID</th>
                  {TASKS.map(t => (
                    <th key={t} className="text-center p-2 font-semibold text-slate-600">{t}</th>
                  ))}
                  <th className="text-right p-2 font-semibold text-slate-600">Tasks<br/>assigned</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Submitted<br/>(S+L)</th>
                  <th className="text-right p-2 font-semibold text-slate-600">On time<br/>(S)</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Continuity<br/>rate (%)</th>
                  <th className="text-right p-2 font-semibold text-slate-600">On-time<br/>rate (%)</th>
                  <th className="text-left p-2 font-semibold text-slate-600">Notes</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ learner: l, codes, summary, notes: note }) => (
                  <tr key={l._id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-2 font-mono">{l.studyId}</td>
                    {TASKS.map((task, i) => (
                      <td key={task} className="p-1 text-center">
                        <select
                          value={codes[i] ?? ''}
                          disabled={readOnly}
                          onChange={e => setCode(l._id, task, e.target.value as AssessmentCode)}
                          className={`px-1 py-0.5 border rounded text-xs outline-none focus:ring-2 focus:ring-brand-400 font-medium ${
                            codes[i] ? CODE_COLOR[codes[i] as AssessmentCode] : 'bg-white text-slate-500 border-slate-300'
                          } ${readOnly ? 'opacity-70' : ''}`}>
                          <option value="">—</option>
                          {CODES.map(c => <option key={c} value={c} title={ASSESSMENT_CODE_LABELS[c]}>{c}</option>)}
                        </select>
                      </td>
                    ))}
                    <td className="p-2 text-right font-mono">{summary.tasksAssigned}</td>
                    <td className="p-2 text-right font-mono">{summary.submitted}</td>
                    <td className="p-2 text-right font-mono">{summary.onTime}</td>
                    <td className="p-2 text-right font-mono font-semibold text-brand-700">
                      {summary.continuityRate == null ? '—' : `${summary.continuityRate.toFixed(1)}%`}
                    </td>
                    <td className="p-2 text-right font-mono">
                      {summary.onTimeRate == null ? '—' : `${summary.onTimeRate.toFixed(1)}%`}
                    </td>
                    <td className="p-2">
                      <input value={note} onChange={e => setNote(l._id, e.target.value)}
                        disabled={readOnly}
                        placeholder={summary.hasZeroAssigned ? 'Required: reason' : '—'}
                        className={`w-full px-1.5 py-0.5 border rounded text-xs outline-none focus:ring-2 focus:ring-brand-400 ${
                          summary.hasZeroAssigned && !note ? 'border-amber-400 bg-amber-50' : 'border-slate-300'
                        } disabled:bg-slate-100`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="p-3 text-xs text-slate-500 border-t border-slate-200 space-y-1">
              <div><b>Codes:</b> S Submitted on time · L Submitted within grace · N Not submitted · W Withdrawn/not applicable · X Not assigned.</div>
              <div><b>Continuity rate</b> = (S + L) ÷ tasks assigned × 100. <b>On-time rate</b> = S ÷ tasks assigned × 100. Tasks assigned excludes W and X.</div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}