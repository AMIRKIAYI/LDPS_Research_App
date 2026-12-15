import { useEffect, useMemo, useState } from 'react';
import { mockApi } from '../../api/mock';
import type { FidelityItem, School } from '../../types';
import {
  scoreFidelityWeek,
  scoreFidelityByComponent,
  fidelityBand,
  FIDELITY_COMPONENT_LABELS,
} from '../../utils/scoring';
import StatusBadge from '../../components/StatusBadge';

interface ItemDef {
  itemNo: string;
  component: FidelityItem['component'];
  text: string;
  naAllowed: boolean;
}

const ITEMS: ItemDef[] = [
  // Component 1 — huddle
  { itemNo: '1.1', component: 'HUDDLE', text: 'A data huddle was held with the Grade 7–9 class teachers and learning-area teachers.', naAllowed: false },
  { itemNo: '1.2', component: 'HUDDLE', text: 'This week’s attendance (Instrument A) was reviewed for every Grade 7–9 stream.', naAllowed: false },
  { itemNo: '1.3', component: 'HUDDLE', text: 'Assessment submission (Instrument B) was reviewed for every Grade 7–9 stream.', naAllowed: false },
  { itemNo: '1.4', component: 'HUDDLE', text: 'Every learner who met the alert threshold was listed by Learner Study ID.', naAllowed: false },
  { itemNo: '1.5', component: 'HUDDLE', text: 'Each listed learner was assigned to a named staff member for follow-up.', naAllowed: false },
  { itemNo: '1.6', component: 'HUDDLE', text: 'Last week’s follow-up actions were reviewed and their outcomes recorded.', naAllowed: true },

  // Component 2 — parent protocol
  { itemNo: '2.1', component: 'PARENT', text: 'The alert threshold was applied to every Grade 7–9 stream.', naAllowed: false },
  { itemNo: '2.2', component: 'PARENT', text: 'The parent/guardian of every flagged learner was contacted, or at least two attempts were made.', naAllowed: true },
  { itemNo: '2.3', component: 'PARENT', text: 'Every contact was supportive: it asked about barriers and offered help, with no threats or penalties.', naAllowed: true },
  { itemNo: '2.4', component: 'PARENT', text: 'Every contact was recorded in the Parent Contact Log (date, mode, outcome).', naAllowed: true },
  { itemNo: '2.5', component: 'PARENT', text: 'An agreed follow-up action was recorded for every family reached.', naAllowed: true },

  // Component 3 — check-ins
  { itemNo: '3.1', component: 'CHECKIN', text: 'Every flagged learner had a check-in (individual or small group) with a named teacher.', naAllowed: true },
  { itemNo: '3.2', component: 'CHECKIN', text: 'Each check-in addressed the reason the learner was flagged (absence, missed task, or both).', naAllowed: true },
  { itemNo: '3.3', component: 'CHECKIN', text: 'A short, achievable goal for the coming week was set or reviewed with each learner.', naAllowed: true },
  { itemNo: '3.4', component: 'CHECKIN', text: 'A dated catch-up plan was agreed for every missed required task.', naAllowed: true },
  { itemNo: '3.5', component: 'CHECKIN', text: 'Each learner’s stated barrier and agreed goal were recorded in the check-in log.', naAllowed: true },

  // Component 4 — recognition + problem-solving
  { itemNo: '4.1', component: 'RECOG', text: 'At least one recognition action was carried out (individual or stream-level).', naAllowed: false },
  { itemNo: '4.2', component: 'RECOG', text: 'Recognition was given for improvement or effort in attendance or submission, not only for top results.', naAllowed: false },
  { itemNo: '4.3', component: 'RECOG', text: 'Every learner flagged for 2 or more consecutive weeks was discussed in a problem-solving session.', naAllowed: true },
  { itemNo: '4.4', component: 'RECOG', text: 'Each problem-solving case ended with a written next step, a responsible person and a review date.', naAllowed: true },
  { itemNo: '4.5', component: 'RECOG', text: 'Barriers to delivering LDPS this week were reviewed and a response was planned.', naAllowed: false },
];

const COMPONENT_ORDER: FidelityItem['component'][] = ['HUDDLE', 'PARENT', 'CHECKIN', 'RECOG'];

const DISRUPTIONS = [
  { key: 'CLOSURE', label: 'Closure day(s)' },
  { key: 'DROUGHT', label: 'Drought / flood' },
  { key: 'INSECURITY', label: 'Insecurity' },
  { key: 'STAFF_ABSENCE', label: 'Staff absence' },
];

function makeEmptyItem(def: ItemDef): FidelityItem {
  return {
    itemNo: def.itemNo,
    component: def.component,
    code: 'N',
    rating: 0,
    notApplicable: false,
    evidenceRecord: '',
    notes: '',
  };
}

export default function FidelityChecklist() {
  const [schools, setSchools] = useState<School[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [headteacherId, setHeadteacherId] = useState('');
  const [week, setWeek] = useState(1);
  const [weekStart, setWeekStart] = useState('');
  const [weekEnd, setWeekEnd] = useState('');
  const [schoolDaysOpen, setSchoolDaysOpen] = useState<number>(5);
  const [closedAllWeek, setClosedAllWeek] = useState(false);

  const [items, setItems] = useState<FidelityItem[]>(ITEMS.map(makeEmptyItem));
  const [learnersFlagged, setLearnersFlagged] = useState<number>(0);
  const [disruptions, setDisruptions] = useState<string[]>([]);
  const [disruptionOther, setDisruptionOther] = useState('');
  const [mainBarrier, setMainBarrier] = useState('');
  const [signature, setSignature] = useState('');
  const [completedAt, setCompletedAt] = useState('');

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    mockApi.getSchools().then(s => setSchools(s.filter(x => x.condition === 'LDPS')));
  }, []);

  // Prefill dates when week changes
  useEffect(() => {
    const termStart = new Date(new Date().getFullYear(), 0, 5);
    const start = new Date(termStart);
    start.setDate(termStart.getDate() + (week - 1) * 7);
    const end = new Date(start);
    end.setDate(start.getDate() + 4);
    setWeekStart(start.toISOString().slice(0, 10));
    setWeekEnd(end.toISOString().slice(0, 10));
    // Week 1: item 1.6 has no previous week → mark NA automatically
    setItems(prev => prev.map(it =>
      it.itemNo === '1.6' && week === 1
        ? { ...it, code: 'NA', rating: null, notApplicable: true }
        : it.itemNo === '1.6' && week !== 1 && it.code === 'NA'
        ? { ...it, code: 'N', rating: 0, notApplicable: false }
        : it
    ));
  }, [week]);

  const weekScore = useMemo(() => scoreFidelityWeek(items), [items]);
  const componentScores = useMemo(() => scoreFidelityByComponent(items), [items]);
  const band = fidelityBand(weekScore);

  function updateItem(itemNo: string, patch: Partial<FidelityItem>) {
    setItems(xs => xs.map(x => x.itemNo === itemNo ? { ...x, ...patch } : x));
  }

  function setCode(it: FidelityItem, code: 'F' | 'P' | 'N' | 'NA') {
    const def = ITEMS.find(d => d.itemNo === it.itemNo)!;
    if (code === 'NA' && !def.naAllowed) return; // blocked by UI too
    const rating = code === 'F' ? 2 : code === 'P' ? 1 : code === 'N' ? 0 : null;
    updateItem(it.itemNo, { code, rating, notApplicable: code === 'NA' });
  }

  function toggleDisruption(key: string) {
    setDisruptions(ds => ds.includes(key) ? ds.filter(d => d !== key) : [...ds, key]);
  }

  async function submit() {
    setErr('');
    // If all week closed, only Section D is required
    if (closedAllWeek) {
      if (!signature.trim()) { setErr('Signature required in Section D.'); return; }
      const payload = {
        schoolId, headteacherStudyId: headteacherId, week,
        weekStartDate: weekStart, weekEndDate: weekEnd,
        schoolDaysOpen: 0, schoolClosedAllWeek: true,
        items, learnersFlagged, disruptions: ['CLOSURE'],
        disruptionOther, mainBarrier, signature,
        completedAt: completedAt || new Date().toISOString(),
      };
      await mockApi.submitFidelity(payload as any);
      setMsg(`Week ${week} recorded (school closed all week).`);
      return;
    }

    // Validate: every non-NA item with rating F must have evidence
    const missingEvidence = items.filter(it => it.code === 'F' && !it.evidenceRecord.trim());
    if (missingEvidence.length) {
      setErr(`Item(s) ${missingEvidence.map(m => m.itemNo).join(', ')} marked F require a named evidence record.`);
      return;
    }
    // Validate: every item marked P or N must have a note explaining why
    const missingNote = items.filter(it => (it.code === 'P' || it.code === 'N') && !it.notes.trim());
    if (missingNote.length) {
      setErr(`Item(s) ${missingNote.map(m => m.itemNo).join(', ')} marked P or N require a note (reason).`);
      return;
    }
    // Validate: NA only allowed on † items
    for (const it of items) {
      if (it.code === 'NA') {
        const def = ITEMS.find(d => d.itemNo === it.itemNo)!;
        if (!def.naAllowed) {
          setErr(`Item ${it.itemNo} does not allow NA.`);
          return;
        }
      }
    }
    if (!signature.trim()) { setErr('Signature required.'); return; }

    const payload = {
      schoolId, headteacherStudyId: headteacherId, week,
      weekStartDate: weekStart, weekEndDate: weekEnd,
      schoolDaysOpen, schoolClosedAllWeek: false,
      items, learnersFlagged, disruptions,
      disruptionOther, mainBarrier, signature,
      completedAt: completedAt || new Date().toISOString(),
    };
    await mockApi.submitFidelity(payload as any);
    setMsg(`Submitted week ${week} · week score ${weekScore?.toFixed(1) ?? '—'}% (${band})`);
  }

  return (
    <div className="space-y-3 md:space-y-4">
      <h1 className="text-lg md:text-2xl font-bold text-brand-800 leading-tight">
        Instrument C — LDPS Fidelity Checklist
      </h1>

      {/* Section A: Identification */}
      <div className="card p-3 md:p-4 space-y-3">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base">Section A — School and Week</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">School Study ID</label>
            <select value={schoolId} onChange={e => setSchoolId(e.target.value)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="">— Select LDPS school —</option>
              {schools.map(s => <option key={s._id} value={s._id}>{s.schoolCode}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Headteacher Study ID</label>
            <input value={headteacherId} onChange={e => setHeadteacherId(e.target.value)}
              placeholder="HT–___"
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Study arm</label>
            <div className="mt-1 px-2 py-2 border border-slate-200 rounded bg-slate-50 text-sm text-brand-700 font-medium">
              ✓ LDPS
            </div>
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Week number</label>
            <select value={week} onChange={e => setWeek(Number(e.target.value))}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              {Array.from({ length: 12 }, (_, i) => i + 1).map(w => <option key={w} value={w}>Week {w} of 12</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Week dates — from</label>
            <input type="date" value={weekStart} onChange={e => setWeekStart(e.target.value)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Week dates — to</label>
            <input type="date" value={weekEnd} onChange={e => setWeekEnd(e.target.value)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">School days open this week</label>
            <select value={schoolDaysOpen} onChange={e => setSchoolDaysOpen(Number(e.target.value))}
              disabled={closedAllWeek}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none disabled:bg-slate-100">
              {[5, 4, 3, 2, 1].map(d => <option key={d} value={d}>{d} of 5</option>)}
            </select>
          </div>
          <div className="md:col-span-2 flex items-center">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={closedAllWeek}
                onChange={e => { setClosedAllWeek(e.target.checked); if (e.target.checked) setSchoolDaysOpen(0); }}
                className="w-4 h-4 accent-brand-600" />
              School closed all week (stop here; sign Section D)
            </label>
          </div>
        </div>
      </div>

      {!closedAllWeek && (
        <>
          {/* Section B reminder */}
          <div className="card p-3 md:p-4 bg-brand-50 border-brand-200">
            <h2 className="font-semibold text-brand-800 text-sm md:text-base mb-2">Section B — Rating rules</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
              <div className="bg-white rounded p-2 border border-brand-200">
                <div className="font-bold text-brand-700">F · 2 points</div>
                <div className="text-slate-600 mt-0.5">Done in full, for everyone it applied to, with a named record.</div>
              </div>
              <div className="bg-white rounded p-2 border border-brand-200">
                <div className="font-bold text-amber-600">P · 1 point</div>
                <div className="text-slate-600 mt-0.5">Done only in part, OR done in full but with no record to show it.</div>
              </div>
              <div className="bg-white rounded p-2 border border-brand-200">
                <div className="font-bold text-red-600">N · 0 points</div>
                <div className="text-slate-600 mt-0.5">Not done this week.</div>
              </div>
              <div className="bg-white rounded p-2 border border-brand-200">
                <div className="font-bold text-slate-600">NA · excluded</div>
                <div className="text-slate-600 mt-0.5">Only items marked †. No one to apply to this week.</div>
              </div>
            </div>
          </div>

          {/* Section C: 21 items grouped by component */}
          <div className="card p-3 md:p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-brand-800 text-sm md:text-base">Section C — Component Delivery Log</h2>
              <div className="text-sm">
                <span className="text-slate-500">Week score: </span>
                <span className="font-bold text-brand-700 text-base md:text-lg">
                  {weekScore == null ? '—' : `${weekScore.toFixed(1)}%`}
                </span>
                <span className={`ml-2 px-2 py-0.5 rounded text-xs font-semibold ${
                  band === 'High' ? 'bg-brand-100 text-brand-800'
                    : band === 'Moderate' ? 'bg-amber-100 text-amber-800'
                    : band === 'Low' ? 'bg-red-100 text-red-800'
                    : 'bg-slate-100 text-slate-600'
                }`}>{band}</span>
              </div>
            </div>

            <div className="space-y-4">
              {COMPONENT_ORDER.map(comp => {
                const compItems = items.filter(it => it.component === comp);
                return (
                  <div key={comp}>
                    <div className="bg-brand-50 px-3 py-2 rounded-t border border-brand-200 text-brand-800 font-semibold text-sm">
                      {FIDELITY_COMPONENT_LABELS[comp]}
                    </div>
                    <div className="border border-brand-200 border-t-0 rounded-b divide-y divide-slate-100">
                      {compItems.map(it => {
                        const def = ITEMS.find(d => d.itemNo === it.itemNo)!;
                        return (
                          <div key={it.itemNo} className="p-3">
                            <div className="flex items-start gap-2 mb-2">
                              <span className="font-mono text-xs text-brand-700 font-semibold w-8 shrink-0">{it.itemNo}</span>
                              <span className="text-sm text-slate-800 flex-1">
                                {def.text}
                                {def.naAllowed && (
                                  <span className="ml-1 text-xs text-slate-500" title="NA allowed on this item">†</span>
                                )}
                              </span>
                            </div>

                            {/* Rating buttons */}
                            <div className="grid grid-cols-4 gap-1 ml-10">
                              {(['F', 'P', 'N', 'NA'] as const).map(code => {
                                const disabled = code === 'NA' && !def.naAllowed;
                                const active = it.code === code;
                                const activeCls =
                                  code === 'F' ? 'bg-brand-600 text-white border-brand-600'
                                  : code === 'P' ? 'bg-amber-500 text-white border-amber-500'
                                  : code === 'N' ? 'bg-red-600 text-white border-red-600'
                                  : 'bg-slate-500 text-white border-slate-500';
                                return (
                                  <button
                                    key={code}
                                    disabled={disabled}
                                    onClick={() => setCode(it, code)}
                                    className={`py-1.5 rounded border text-xs font-semibold transition ${
                                      active ? activeCls : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                                    } ${disabled ? 'opacity-30 cursor-not-allowed' : ''}`}>
                                    {code}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Evidence (only when F) */}
                            {it.code === 'F' && (
                              <input
                                value={it.evidenceRecord}
                                onChange={e => updateItem(it.itemNo, { evidenceRecord: e.target.value })}
                                placeholder="Evidence — name the record (required)"
                                className={`mt-2 ml-10 w-[calc(100%-2.5rem)] px-2 py-1.5 border rounded text-xs outline-none focus:ring-2 focus:ring-brand-400 ${
                                  !it.evidenceRecord.trim() ? 'border-red-400 bg-red-50' : 'border-slate-300'
                                }`} />
                            )}

                            {/* Notes (only when P or N) */}
                            {(it.code === 'P' || it.code === 'N') && (
                              <input
                                value={it.notes}
                                onChange={e => updateItem(it.itemNo, { notes: e.target.value })}
                                placeholder="Reason for P or N (required)"
                                className={`mt-2 ml-10 w-[calc(100%-2.5rem)] px-2 py-1.5 border rounded text-xs outline-none focus:ring-2 focus:ring-brand-400 ${
                                  !it.notes.trim() ? 'border-red-400 bg-red-50' : 'border-slate-300'
                                }`} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Section D: Weekly Score and Context */}
      <div className="card p-3 md:p-4 space-y-3">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base">Section D — Weekly Score and Context</h2>

        {!closedAllWeek && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs md:text-sm">
              <thead className="bg-slate-50 border-y border-slate-200">
                <tr>
                  <th className="text-left p-2 font-semibold text-slate-600">Component</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Items</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Earned</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Possible</th>
                  <th className="text-right p-2 font-semibold text-slate-600">Score (%)</th>
                </tr>
              </thead>
              <tbody>
                {componentScores.map(cs => (
                  <tr key={cs.component} className="border-t border-slate-100">
                    <td className="p-2 text-slate-800">{FIDELITY_COMPONENT_LABELS[cs.component]}</td>
                    <td className="p-2 text-right">{cs.items}</td>
                    <td className="p-2 text-right font-mono">{cs.pointsEarned}</td>
                    <td className="p-2 text-right font-mono">{cs.pointsPossible}</td>
                    <td className="p-2 text-right font-mono font-semibold text-brand-700">
                      {cs.scorePct == null ? '—' : `${cs.scorePct.toFixed(1)}%`}
                    </td>
                  </tr>
                ))}
                <tr className="border-t-2 border-slate-300 font-semibold bg-brand-50">
                  <td className="p-2 text-brand-800">Weekly total</td>
                  <td className="p-2 text-right text-brand-800">{items.length}</td>
                  <td className="p-2 text-right font-mono text-brand-800">
                    {componentScores.reduce((a, b) => a + b.pointsEarned, 0)}
                  </td>
                  <td className="p-2 text-right font-mono text-brand-800">
                    {componentScores.reduce((a, b) => a + b.pointsPossible, 0)}
                  </td>
                  <td className="p-2 text-right font-mono text-brand-800">
                    {weekScore == null ? '—' : `${weekScore.toFixed(1)}%`}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {!closedAllWeek && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] md:text-xs text-slate-500">
                Number of learners flagged this week (item 1.4)
              </label>
              <input type="number" min={0} value={learnersFlagged}
                onChange={e => setLearnersFlagged(Number(e.target.value))}
                className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] md:text-xs text-slate-500">Disruption this week (tick all that apply)</label>
              <div className="mt-1 flex flex-wrap gap-2">
                <label className="flex items-center gap-1.5 text-xs">
                  <input type="checkbox"
                    checked={disruptions.length === 0}
                    onChange={() => setDisruptions([])}
                    className="accent-brand-600" />
                  None
                </label>
                {DISRUPTIONS.map(d => (
                  <label key={d.key} className="flex items-center gap-1.5 text-xs">
                    <input type="checkbox" checked={disruptions.includes(d.key)}
                      onChange={() => toggleDisruption(d.key)}
                      className="accent-brand-600" />
                    {d.label}
                  </label>
                ))}
                <label className="flex items-center gap-1.5 text-xs">
                  <input type="checkbox" checked={disruptions.includes('OTHER')}
                    onChange={() => toggleDisruption('OTHER')}
                    className="accent-brand-600" />
                  Other:
                </label>
                {disruptions.includes('OTHER') && (
                  <input value={disruptionOther} onChange={e => setDisruptionOther(e.target.value)}
                    placeholder="Describe"
                    className="px-2 py-1 border border-slate-300 rounded text-xs w-32 focus:ring-2 focus:ring-brand-400 outline-none" />
                )}
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="block text-[10px] md:text-xs text-slate-500">
            Main barrier to delivery, and the response planned for next week
          </label>
          <textarea value={mainBarrier} onChange={e => setMainBarrier(e.target.value)} rows={2}
            className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Headteacher signature (type full name)</label>
            <input value={signature} onChange={e => setSignature(e.target.value)}
              placeholder="e.g. Ahmed M. Hassan"
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Date and time completed</label>
            <input type="datetime-local" value={completedAt} onChange={e => setCompletedAt(e.target.value)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
        </div>
      </div>

      {err && <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded text-sm">{err}</div>}
      {msg && <StatusBadge tone="success">{msg}</StatusBadge>}

      <button onClick={submit} disabled={!schoolId || !headteacherId.trim()}
        className="w-full md:w-auto px-5 py-3 md:py-2.5 rounded bg-brand-600 text-white font-medium hover:bg-brand-700 disabled:opacity-50 transition">
        Submit week {week}
      </button>
    </div>
  );
}