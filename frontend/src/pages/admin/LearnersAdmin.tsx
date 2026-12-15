import { useEffect, useMemo, useState } from 'react';
import { mockApi } from '../../api/mock';
import type { Learner, School, Stream } from '../../types';

interface CsvRow {
  study_id: string;
  stream_code: string;
  grade: string;
  gender: string;
  prior_attendance: string;
  prior_assessment: string;
  active: string;
}

export default function LearnersAdmin() {
  const [schools, setSchools] = useState<School[]>([]);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [csvRows, setCsvRows] = useState<CsvRow[]>([]);
  const [importMsg, setImportMsg] = useState('');
  const [importErr, setImportErr] = useState('');

  // Manual add form
  const [newStudyId, setNewStudyId] = useState('');
  const [newStreamId, setNewStreamId] = useState('');
  const [newGender, setNewGender] = useState<'F' | 'M'>('F');
  const [newPriorAtt, setNewPriorAtt] = useState('');
  const [newPriorAsm, setNewPriorAsm] = useState('');
  const [manualMsg, setManualMsg] = useState('');
  const [manualErr, setManualErr] = useState('');

  useEffect(() => { mockApi.getSchools().then(setSchools); }, []);

  useEffect(() => {
    if (!schoolId) { setStreams([]); setLearners([]); return; }
    mockApi.getStreams(schoolId).then(setStreams);
    mockApi.getLearnersBySchool(schoolId).then(setLearners);
  }, [schoolId]);

  // ---- CSV parsing (client side) ----
  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.trim().split(/\r?\n/);
      if (lines.length < 2) { setImportErr('CSV must have a header row + at least one data row.'); return; }
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const rows: CsvRow[] = lines.slice(1).filter(l => l.trim()).map(line => {
        const cols = line.split(',').map(c => c.trim());
        const rec: any = {};
        headers.forEach((h, i) => { rec[h] = cols[i] ?? ''; });
        return rec;
      });
      setCsvRows(rows);
      setImportErr('');
    };
    reader.readAsText(file);
  }

  async function importCsv() {
    setImportErr(''); setImportMsg('');
    if (!csvRows.length) { setImportErr('No rows to import.'); return; }
    try {
      const res = await mockApi.bulkImportLearners({ rows: csvRows });
      setImportMsg(`✓ Imported: ${res.created} created, ${res.updated} updated, ${res.skipped} skipped.`);
      if (res.errors?.length) {
        setImportErr(`${res.errors.length} row(s) skipped:\n` + res.errors.slice(0, 5).map((e: any) => `${e.study_id}: ${e.error}`).join('\n'));
      }
      if (schoolId) mockApi.getLearnersBySchool(schoolId).then(setLearners);
    } catch (e: any) {
      setImportErr(e.message);
    }
  }

  // ---- Manual add ----
  async function manualAdd() {
    setManualErr(''); setManualMsg('');
    if (!newStudyId.trim() || !newStreamId) { setManualErr('Study ID and stream required.'); return; }
    try {
      await mockApi.addLearner({
        studyId: newStudyId.trim(),
        streamId: newStreamId,
        gender: newGender,
        priorTermAttendanceRate: newPriorAtt ? Number(newPriorAtt) : undefined,
        priorTermAssessmentContinuity: newPriorAsm ? Number(newPriorAsm) : undefined,
      });
      setManualMsg(`✓ ${newStudyId} added.`);
      setNewStudyId(''); setNewPriorAtt(''); setNewPriorAsm('');
      if (schoolId) mockApi.getLearnersBySchool(schoolId).then(setLearners);
    } catch (e: any) {
      setManualErr(e.message);
    }
  }

  // ---- Baseline risk preview for manual add ----
  const previewRisk = useMemo(() => {
    const a = Number(newPriorAtt); const b = Number(newPriorAsm);
    if (!newPriorAtt || !newPriorAsm) return null;
    return (a < 90 || b < 80) ? 'HIGH' : 'NOT_HIGH';
  }, [newPriorAtt, newPriorAsm]);

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-lg md:text-2xl font-bold text-brand-800 leading-tight">
          Learners — Admin
        </h1>
        <p className="text-xs md:text-sm text-slate-600 mt-1">
          Researcher only. Load learners at baseline (Week 0) from school rosters.
        </p>
      </div>

      {/* School selector */}
      <div className="card p-4">
        <label className="block text-xs text-slate-500">School</label>
        <select value={schoolId} onChange={e => setSchoolId(e.target.value)}
          className="mt-1 w-full md:w-80 px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
          <option value="">— Select school to see existing learners —</option>
          {schools.map(s => <option key={s._id} value={s._id}>{s.schoolCode} · {s.name}</option>)}
        </select>
        {learners.length > 0 && (
          <div className="mt-3 text-sm text-slate-700">
            {learners.length} active learner(s) in this school.
          </div>
        )}
      </div>

      {/* Panel 1 — CSV bulk import */}
      <div className="card p-4">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base mb-3">Bulk import (CSV)</h2>
        <p className="text-xs text-slate-600 mb-3">
          Expected columns: <code className="bg-slate-100 px-1 rounded">study_id,stream_code,grade,gender,prior_attendance,prior_assessment,active</code>
        </p>
        <input type="file" accept=".csv,text/csv" onChange={handleFile}
          className="block text-sm" />
        {csvRows.length > 0 && (
          <>
            <div className="mt-3 text-xs text-slate-600">
              {csvRows.length} row(s) ready. Preview (first 5):
            </div>
            <div className="mt-2 overflow-x-auto border rounded">
              <table className="w-full text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-2 font-semibold text-slate-600">study_id</th>
                    <th className="text-left p-2 font-semibold text-slate-600">stream_code</th>
                    <th className="text-left p-2 font-semibold text-slate-600">grade</th>
                    <th className="text-left p-2 font-semibold text-slate-600">gender</th>
                    <th className="text-right p-2 font-semibold text-slate-600">prior_att</th>
                    <th className="text-right p-2 font-semibold text-slate-600">prior_asm</th>
                  </tr>
                </thead>
                <tbody>
                  {csvRows.slice(0, 5).map((r, i) => (
                    <tr key={i} className="border-t border-slate-100">
                      <td className="p-2 font-mono">{r.study_id}</td>
                      <td className="p-2 font-mono">{r.stream_code}</td>
                      <td className="p-2">{r.grade}</td>
                      <td className="p-2">{r.gender}</td>
                      <td className="p-2 text-right">{r.prior_attendance}</td>
                      <td className="p-2 text-right">{r.prior_assessment}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button onClick={importCsv}
              className="mt-3 px-4 py-2 rounded bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition">
              Import {csvRows.length} learner(s)
            </button>
          </>
        )}
        {importMsg && <div className="mt-3 text-sm text-brand-700">{importMsg}</div>}
        {importErr && <div className="mt-3 text-sm text-red-700 whitespace-pre-line">{importErr}</div>}
      </div>

      {/* Panel 2 — Manual add one */}
      <div className="card p-4">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base mb-3">Add one learner manually</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-500">Study ID</label>
            <input value={newStudyId} onChange={e => setNewStudyId(e.target.value)}
              placeholder="LDPS-00123"
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-xs text-slate-500">Stream</label>
            <select value={newStreamId} onChange={e => setNewStreamId(e.target.value)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="">— Select school first —</option>
              {streams.map(s => <option key={s._id} value={s._id}>{s.streamCode}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500">Gender</label>
            <select value={newGender} onChange={e => setNewGender(e.target.value as 'F' | 'M')}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="F">Female</option>
              <option value="M">Male</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500">Prior-term attendance rate (%)</label>
            <input type="number" min={0} max={100} value={newPriorAtt} onChange={e => setNewPriorAtt(e.target.value)}
              placeholder="e.g. 88"
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-xs text-slate-500">Prior-term assessment continuity (%)</label>
            <input type="number" min={0} max={100} value={newPriorAsm} onChange={e => setNewPriorAsm(e.target.value)}
              placeholder="e.g. 76"
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-xs text-slate-500">Baseline risk (auto)</label>
            <div className="mt-1 px-2 py-2 border border-slate-200 rounded bg-slate-50 text-sm">
              {previewRisk ? (
                <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                  previewRisk === 'HIGH' ? 'bg-amber-100 text-amber-800' : 'bg-brand-50 text-brand-700'
                }`}>{previewRisk}</span>
              ) : <span className="text-slate-400">—</span>}
            </div>
          </div>
        </div>
        <button onClick={manualAdd}
          className="mt-3 px-4 py-2 rounded bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition">
          Add learner
        </button>
        {manualMsg && <div className="mt-3 text-sm text-brand-700">{manualMsg}</div>}
        {manualErr && <div className="mt-3 text-sm text-red-700">{manualErr}</div>}
      </div>

      {/* Panel 3 — Existing learners table */}
      {learners.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-brand-800 text-sm md:text-base p-4 pb-2">
            Existing learners ({learners.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-y border-slate-200">
                <tr>
                  <th className="text-left p-2 font-semibold text-slate-600">Study ID</th>
                  <th className="text-left p-2 font-semibold text-slate-600">Grade</th>
                  <th className="text-left p-2 font-semibold text-slate-600">Gender</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Prior att %</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Prior asm %</th>
                  <th className="text-left p-2 font-semibold text-slate-600">Risk</th>
                </tr>
              </thead>
              <tbody>
                {learners.slice(0, 50).map(l => (
                  <tr key={l._id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-2 font-mono">{l.studyId}</td>
                    <td className="p-2">{l.grade}</td>
                    <td className="p-2">{l.gender}</td>
                    <td className="p-2 text-right">{l.priorTermAttendanceRate?.toFixed(1) ?? '—'}</td>
                    <td className="p-2 text-right">{l.priorTermAssessmentContinuity?.toFixed(1) ?? '—'}</td>
                    <td className="p-2">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                        l.baselineRisk === 'HIGH' ? 'bg-amber-100 text-amber-800' : 'bg-brand-50 text-brand-700'
                      }`}>{l.baselineRisk}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {learners.length > 50 && (
              <div className="p-2 text-xs text-slate-500 text-center border-t">
                Showing first 50 of {learners.length}.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}