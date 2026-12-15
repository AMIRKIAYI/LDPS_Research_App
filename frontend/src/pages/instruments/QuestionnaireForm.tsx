import { useMemo, useState } from 'react';
import { mockApi } from '../../api/mock';
import type { QuestionnaireBackground, QuestionnaireResponse, Timepoint } from '../../types';
import { scoreQuestionnaire, QUESTIONNAIRE_SUBSCALE_ITEMS, type QuestionnaireSubscale } from '../../utils/scoring';

interface QuestionItem {
  itemNo: number;
  subscale: QuestionnaireSubscale;
  text: string;
}

const QUESTIONS: QuestionItem[] = [
  // Section B: Leadership Support for Attendance
  { itemNo: 1,  subscale: 'LEAD_ATT', text: 'The headteacher reviews attendance data with teachers every week.' },
  { itemNo: 2,  subscale: 'LEAD_ATT', text: 'The school has a clear procedure for following up absent learners.' },
  { itemNo: 3,  subscale: 'LEAD_ATT', text: 'Each week, I know which of my learners are at risk of chronic absence.' },
  { itemNo: 4,  subscale: 'LEAD_ATT', text: 'Teachers in this school share responsibility for learners’ attendance.' },
  { itemNo: 5,  subscale: 'LEAD_ATT', text: 'School leaders give timely guidance when attendance problems arise.' },
  { itemNo: 6,  subscale: 'LEAD_ATT', text: 'Attendance is marked the same way in all Grade 7–9 streams.' },
  { itemNo: 7,  subscale: 'LEAD_ATT', text: 'The school makes it easy for me to contact families about attendance.' },

  // Section C: Leadership Support for Assessment Continuity
  { itemNo: 8,  subscale: 'LEAD_ASM', text: 'School leaders monitor assessment submission rates regularly.' },
  { itemNo: 9,  subscale: 'LEAD_ASM', text: 'I have a clear process to follow when a learner misses a required task.' },
  { itemNo: 10, subscale: 'LEAD_ASM', text: 'The school has agreed catch-up procedures for missed tasks.' },
  { itemNo: 11, subscale: 'LEAD_ASM', text: 'I can identify learners who are falling behind on assessment tasks.' },
  { itemNo: 12, subscale: 'LEAD_ASM', text: 'The school gives me what I need to record task submission systematically.' },
  { itemNo: 13, subscale: 'LEAD_ASM', text: 'School leaders act when submission rates are low.' },

  // Section D: Classroom Climate
  { itemNo: 14, subscale: 'CLIMATE', text: 'Learners in my class know I notice when they are absent.' },
  { itemNo: 15, subscale: 'CLIMATE', text: 'I hold brief supportive check-ins with learners at risk of dropping out.' },
  { itemNo: 16, subscale: 'CLIMATE', text: 'I have enough time to follow up absent learners.' },
  { itemNo: 17, subscale: 'CLIMATE', text: 'Learners in my class feel safe to ask for help when they fall behind.' },
  { itemNo: 18, subscale: 'CLIMATE', text: 'Follow-up by teachers makes a difference to whether learners attend.' },
  { itemNo: 19, subscale: 'CLIMATE', text: 'When I support a learner who has fallen behind, their participation usually improves.' },

  // Section E: Parental Engagement
  { itemNo: 20, subscale: 'PARENT', text: 'Parents/guardians are told promptly when their child misses school.' },
  { itemNo: 21, subscale: 'PARENT', text: 'Families respond when I contact them about absence.' },
  { itemNo: 22, subscale: 'PARENT', text: 'The school can reach most families (phone, home visit or community link).' },
  { itemNo: 23, subscale: 'PARENT', text: 'Communication with families about attendance is supportive, not punitive.' },
  { itemNo: 24, subscale: 'PARENT', text: 'Contact with families takes account of community and cultural factors.' },
];

const SCALE_LONG = ['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree'];

const SUBS: { key: QuestionnaireSubscale; label: string }[] = [
  { key: 'LEAD_ATT', label: 'Section B — Leadership Support for Attendance' },
  { key: 'LEAD_ASM', label: 'Section C — Leadership Support for Assessment Continuity' },
  { key: 'CLIMATE',  label: 'Section D — Classroom Climate' },
  { key: 'PARENT',   label: 'Section E — Parental Engagement' },
];

export default function QuestionnaireForm() {
  // Section A
  const [timepoint, setTimepoint] = useState<Timepoint>('BASELINE');
  const [teacherStudyId, setTeacherStudyId] = useState('');
  const [schoolStudyId, setSchoolStudyId] = useState('');
  const [gradesTaught, setGradesTaught] = useState<number[]>([]);
  const [mainRole, setMainRole] = useState<'CLASS_TEACHER' | 'LEARNING_AREA_TEACHER' | 'BOTH' | ''>('');
  const [experience, setExperience] = useState<'<2' | '2-5' | '6-10' | '>10' | ''>('');
  const [gender, setGender] = useState<'M' | 'F' | ''>('');

  const [responses, setResponses] = useState<Record<number, 1 | 2 | 3 | 4>>({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  function setVal(itemNo: number, v: 1 | 2 | 3 | 4) {
    setResponses(r => ({ ...r, [itemNo]: v }));
  }

  function toggleGrade(g: number) {
    setGradesTaught(gs => gs.includes(g) ? gs.filter(x => x !== g) : [...gs, g]);
  }

  const progress = useMemo(() => {
    const answered = Object.keys(responses).length;
    return { answered, total: QUESTIONS.length, pct: Math.round((answered / QUESTIONS.length) * 100) };
  }, [responses]);

  // Live subscale scores
  const liveScores = useMemo(() => {
    const payload: QuestionnaireResponse[] = Object.entries(responses)
      .map(([k, v]) => ({ itemNo: Number(k), value: v as 1 | 2 | 3 | 4 }));
    return scoreQuestionnaire(payload);
  }, [responses]);

  async function submit() {
    setErr('');
    if (!teacherStudyId.trim()) { setErr('Teacher Study ID is required.'); return; }
    if (!schoolStudyId.trim()) { setErr('School Study ID is required.'); return; }
    if (gradesTaught.length === 0) { setErr('Tick at least one grade taught.'); return; }
    if (!mainRole) { setErr('Main role is required.'); return; }
    if (!experience) { setErr('Teaching experience is required.'); return; }
    if (!gender) { setErr('Gender is required.'); return; }
    if (progress.answered < QUESTIONS.length) {
      setErr(`Please answer all ${QUESTIONS.length} items (${progress.answered} answered).`);
      return;
    }

    const background: QuestionnaireBackground = {
      teacherStudyId,
      schoolStudyId,
      administrationPoint: timepoint,
      gradesTaught: gradesTaught as (7 | 8 | 9)[],
      mainRole: mainRole as any,
      teachingExperience: experience as any,
      gender: gender as 'M' | 'F',
    };
    const payload: QuestionnaireResponse[] = Object.entries(responses)
      .map(([k, v]) => ({ itemNo: Number(k), value: v as 1 | 2 | 3 | 4 }));

    await mockApi.submitQuestionnaire({
      schoolId: schoolStudyId,
      teacherStudyId,
      background,
      timepoint,
      responses: payload,
    });
    setMsg(`Submitted ${timepoint} questionnaire (${payload.length} items).`);
  }

  return (
    <div className="space-y-3 md:space-y-4">
      <h1 className="text-lg md:text-2xl font-bold text-brand-800 leading-tight">
        Instrument D — Teacher Questionnaire
      </h1>
      <p className="text-xs md:text-sm text-slate-600">
        Rate each statement about the last four school weeks. No right or wrong answers.
      </p>

      {/* Section A: background */}
      <div className="card p-3 md:p-4 space-y-3">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base">Section A — Teacher Background</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Teacher Study ID</label>
            <input value={teacherStudyId} onChange={e => setTeacherStudyId(e.target.value)}
              placeholder="TCH – ____"
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">School Study ID</label>
            <input value={schoolStudyId} onChange={e => setSchoolStudyId(e.target.value)}
              placeholder="SCH – ____"
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
        </div>

        <div>
          <label className="block text-[10px] md:text-xs text-slate-500 mb-1">Administration point</label>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" name="tp" checked={timepoint === 'BASELINE'}
                onChange={() => setTimepoint('BASELINE')} className="accent-brand-600" />
              Baseline (Week 0)
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="tp" checked={timepoint === 'ENDLINE'}
                onChange={() => setTimepoint('ENDLINE')} className="accent-brand-600" />
              Endline (Week 12)
            </label>
          </div>
        </div>

        <div>
          <label className="block text-[10px] md:text-xs text-slate-500 mb-1">Grades taught (tick all that apply)</label>
          <div className="flex gap-4 text-sm">
            {[7, 8, 9].map(g => (
              <label key={g} className="flex items-center gap-2">
                <input type="checkbox" checked={gradesTaught.includes(g)}
                  onChange={() => toggleGrade(g)} className="accent-brand-600" />
                Grade {g}
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Main role</label>
            <select value={mainRole} onChange={e => setMainRole(e.target.value as any)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="">—</option>
              <option value="CLASS_TEACHER">Class teacher</option>
              <option value="LEARNING_AREA_TEACHER">Learning-area teacher</option>
              <option value="BOTH">Both</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Teaching experience</label>
            <select value={experience} onChange={e => setExperience(e.target.value as any)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="">—</option>
              <option value="<2">{'< 2 years'}</option>
              <option value="2-5">2–5 years</option>
              <option value="6-10">6–10 years</option>
              <option value=">10">{'> 10 years'}</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Gender</label>
            <select value={gender} onChange={e => setGender(e.target.value as 'M' | 'F' | '')}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="">—</option>
              <option value="M">Male</option>
              <option value="F">Female</option>
            </select>
          </div>
        </div>
      </div>

      {/* Progress + live scores */}
      <div className="card p-3 md:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="sm:ml-auto text-sm">
          <div className="text-xs text-slate-500">Progress</div>
          <div className="font-semibold text-brand-700">{progress.answered}/{progress.total} ({progress.pct}%)</div>
          <div className="w-full sm:w-48 h-1.5 bg-slate-200 rounded mt-1 overflow-hidden">
            <div className="h-full bg-brand-600 transition-all" style={{ width: `${progress.pct}%` }} />
          </div>
        </div>
      </div>

      {err && <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded text-sm">{err}</div>}
      {msg && <div className="bg-brand-50 border border-brand-200 text-brand-700 p-3 rounded text-sm">{msg}</div>}

      {/* Sections B–E */}
      {SUBS.map(sub => (
        <div key={sub.key} className="card overflow-hidden">
          <div className="bg-brand-50 px-3 md:px-4 py-2 font-semibold text-brand-800 text-sm border-b border-brand-100">
            {sub.label}
          </div>

          <div className="md:hidden divide-y divide-slate-100">
            {QUESTIONS.filter(q => q.subscale === sub.key).map(q => (
              <div key={q.itemNo} className="p-3">
                <div className="text-sm leading-snug text-slate-800">
                  <span className="text-slate-400 mr-1">{q.itemNo}.</span>
                  {q.text}
                </div>
                <div className="grid grid-cols-2 gap-1.5 mt-2">
                  {[1, 2, 3, 4].map(v => (
                    <button
                      key={v}
                      onClick={() => setVal(q.itemNo, v as 1 | 2 | 3 | 4)}
                      className={`py-2 px-2 rounded border text-xs font-medium transition text-left ${
                        responses[q.itemNo] === v
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-brand-50'
                      }`}>
                      <span className="font-bold mr-1">{v}</span>
                      {SCALE_LONG[v - 1]}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-xs text-slate-600">
                  <th className="text-left p-2 font-semibold">Statement</th>
                  {SCALE_LONG.map((l, i) => (
                    <th key={i} className="p-2 w-28 text-center font-semibold">
                      {i + 1}
                      <div className="font-normal text-[10px] text-slate-500">{l}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {QUESTIONS.filter(q => q.subscale === sub.key).map(q => (
                  <tr key={q.itemNo} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-2 text-slate-800">{q.itemNo}. {q.text}</td>
                    {[1, 2, 3, 4].map(v => (
                      <td key={v} className="p-2 text-center">
                        <input type="radio" name={`q${q.itemNo}`} checked={responses[q.itemNo] === v}
                          onChange={() => setVal(q.itemNo, v as 1 | 2 | 3 | 4)}
                          className="accent-brand-600 w-4 h-4" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {/* Live subscale scores (helpful for research team; hidden from teachers normally) */}
      <details className="card p-3 text-xs text-slate-600">
        <summary className="font-medium cursor-pointer">Live subscale scores (research team view)</summary>
        <div className="mt-2 grid grid-cols-2 md:grid-cols-5 gap-2">
          <ScoreChip label="Lead · Attendance" value={liveScores.LEAD_ATT} />
          <ScoreChip label="Lead · Assessment" value={liveScores.LEAD_ASM} />
          <ScoreChip label="Classroom climate" value={liveScores.CLIMATE} />
          <ScoreChip label="Parental engagement" value={liveScores.PARENT} />
          <ScoreChip label="School climate (mean)" value={liveScores.SCHOOL_CLIMATE} />
        </div>
        <p className="mt-2 text-[10px] text-slate-500">
          Subscale score = mean of items answered, range 1–4. Set to missing when ≥ 2 items in the subscale are unanswered.
          No item is reverse-scored.
        </p>
      </details>

      <button onClick={submit}
        className="w-full md:w-auto px-5 py-3 md:py-2.5 rounded bg-brand-600 text-white font-medium hover:bg-brand-700 transition">
        Submit questionnaire
      </button>
    </div>
  );
}

function ScoreChip({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded p-2">
      <div className="text-[10px] text-slate-500">{label}</div>
      <div className="font-bold text-brand-700 text-base">
        {value == null ? '—' : value.toFixed(2)}
      </div>
    </div>
  );
}