import { useEffect, useState } from 'react';
import { mockApi } from '../../api/mock';
import { useAuth } from '../../auth/AuthContext';
import type { School, AssessmentStatus } from '../../types';

const LEARNING_AREAS = ['English', 'Mathematics', 'Integrated Science'];

export default function AssessmentVerify() {
  const { user } = useAuth();
  const [schools, setSchools] = useState<School[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [block, setBlock] = useState<1 | 2 | 3>(1);
  const [learningArea, setLearningArea] = useState('English');
  const [status, setStatus] = useState<AssessmentStatus | null>(null);
  const [signature, setSignature] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => { mockApi.getSchools().then(setSchools); }, []);

  useEffect(() => {
    if (user?.role === 'HEADTEACHER' && user.schoolId) setSchoolId(user.schoolId);
  }, [user]);

  useEffect(() => {
    if (!schoolId) return;
    setErr(''); setMsg('');
    mockApi.assessmentStatus(schoolId, block, learningArea).then(setStatus).catch(e => setErr(e.message));
  }, [schoolId, block, learningArea]);

  async function verify() {
    setErr('');
    if (!signature.trim()) { setErr('Please type your full name to sign.'); return; }
    if (!status || status.total === 0) { setErr('Nothing to verify — no assessment records.'); return; }
    await mockApi.verifyAssessment({ schoolId, block, learningArea, signature });
    setMsg(`Block ${block} (${learningArea}) verified and signed.`);
    const fresh = await mockApi.assessmentStatus(schoolId, block, learningArea);
    setStatus(fresh);
  }

  const isHeadteacher = user?.role === 'HEADTEACHER';

  return (
    <div className="space-y-3 md:space-y-4">
      <h1 className="text-lg md:text-2xl font-bold text-brand-800 leading-tight">
        Verify Assessment — Block Grid
      </h1>
      <p className="text-xs md:text-sm text-slate-600">
        Check the assessment submission grid against the school records. Signing confirms the data is correct.
      </p>

      <div className="card p-3 md:p-4 flex flex-col md:flex-row md:flex-wrap gap-3 md:items-end">
        <div className="md:min-w-[220px]">
          <label className="block text-[10px] md:text-xs text-slate-500">School</label>
          <select value={schoolId} onChange={e => setSchoolId(e.target.value)}
            disabled={isHeadteacher}
            className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm disabled:bg-slate-100 focus:ring-2 focus:ring-brand-400 outline-none">
            <option value="">— Select school —</option>
            {schools.map(s => <option key={s._id} value={s._id}>{s.schoolCode}</option>)}
          </select>
        </div>
        <div className="md:min-w-[140px]">
          <label className="block text-[10px] md:text-xs text-slate-500">Learning area</label>
          <select value={learningArea} onChange={e => setLearningArea(e.target.value)}
            className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
            {LEARNING_AREAS.map(la => <option key={la}>{la}</option>)}
          </select>
        </div>
        <div className="md:min-w-[110px]">
          <label className="block text-[10px] md:text-xs text-slate-500">Block</label>
          <select value={block} onChange={e => setBlock(Number(e.target.value) as 1 | 2 | 3)}
            className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={3}>3</option>
          </select>
        </div>
      </div>

      {status && (
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-brand-800 text-sm md:text-base">
              {schools.find(s => s._id === schoolId)?.schoolCode} · {learningArea} · Block {block}
            </h2>
            <span className={`px-2 py-1 rounded text-xs font-semibold ${
              status.status === 'verified' ? 'bg-brand-600 text-white'
              : status.status === 'draft' ? 'bg-amber-100 text-amber-800'
              : status.status === 'partial' ? 'bg-amber-100 text-amber-800'
              : 'bg-slate-100 text-slate-600'
            }`}>
              {status.status === 'verified' ? '✓ Verified'
                : status.status === 'draft' ? 'Draft (unverified)'
                : status.status === 'partial' ? 'Partially verified'
                : 'No records'}
            </span>
          </div>

          <div className="text-sm text-slate-700 mb-3">
            {status.verified} of {status.total} records verified
          </div>

          <div className="border border-slate-200 rounded overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-2 font-semibold text-slate-600">Stream</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Records</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Verified</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Status</th>
                </tr>
              </thead>
              <tbody>
                {status.perStream.map(ps => (
                  <tr key={ps.streamId} className="border-t border-slate-100">
                    <td className="p-2 font-mono text-xs">{ps.streamCode}</td>
                    <td className="p-2 text-right">{ps.total}</td>
                    <td className="p-2 text-right">{ps.verified}</td>
                    <td className="p-2 text-right">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                        ps.status === 'verified' ? 'bg-brand-50 text-brand-700'
                        : ps.status === 'draft' ? 'bg-amber-50 text-amber-700'
                        : 'bg-slate-100 text-slate-500'
                      }`}>{ps.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {status && status.status !== 'verified' && status.total > 0 && (
        <div className="card p-4">
          <div className="text-sm font-medium text-slate-800 mb-2">
            Sign to confirm you have checked this block's assessment records.
          </div>
          <input value={signature} onChange={e => setSignature(e.target.value)}
            placeholder="Type your full name"
            className="w-full md:w-80 px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          <div className="mt-3">
            <button onClick={verify}
              className="w-full md:w-auto px-5 py-2.5 rounded bg-brand-600 text-white font-medium hover:bg-brand-700 transition">
              Verify block {block}
            </button>
          </div>
        </div>
      )}

      {err && <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded text-sm">{err}</div>}
      {msg && <div className="bg-brand-50 border border-brand-200 text-brand-700 p-3 rounded text-sm">{msg}</div>}
    </div>
  );
}