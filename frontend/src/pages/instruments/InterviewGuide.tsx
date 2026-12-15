import { useEffect, useState } from 'react';
import { mockApi } from '../../api/mock';
import type { InterviewBackground, InterviewDetails, InterviewSection, School } from '../../types';

interface QuestionDef {
  section: InterviewSection['section'];
  questionNo: number;
  questionText: string;
  prompts: string[]; // interviewer hints, not shown as form labels
}

const QUESTION_SET: QuestionDef[] = [
  // Section 1 — Opening
  {
    section: 'OPENING', questionNo: 1,
    questionText: 'Looking back over these 12 weeks, how would you describe the term for your school?',
    prompts: ['Let the headteacher set out, in their own words, what mattered most during the term.'],
  },

  // Section 2 — Delivering the routines
  {
    section: 'DELIVERY', questionNo: 2,
    questionText: 'Take me through a typical weekly data huddle. Who attended, what did you look at, and what was decided?',
    prompts: ['Routine 1: weekly data huddle.'],
  },
  {
    section: 'DELIVERY', questionNo: 3,
    questionText: 'When a learner was flagged, how did the school reach the family, and what happened then?',
    prompts: ['Routine 2: early-warning parent contact.'],
  },
  {
    section: 'DELIVERY', questionNo: 4,
    questionText: 'Tell me about the check-ins teachers held with flagged learners.',
    prompts: ['Routine 3: teacher check-ins.'],
  },
  {
    section: 'DELIVERY', questionNo: 5,
    questionText: 'How did the school recognise progress, and how did it handle learners who kept being flagged?',
    prompts: ['Routine 4: recognition and structured problem-solving.'],
  },

  // Section 3 — Barriers and adaptations
  {
    section: 'BARRIERS', questionNo: 6,
    questionText: 'What made it hard to keep the routines going, and what did you change to make them work?',
    prompts: ['Staffing, time, drought, insecurity, family mobility, and adaptations.'],
  },

  // Section 4 — What made a difference, and for whom
  {
    section: 'DIFFERENCE', questionNo: 7,
    questionText: 'Which routine do you think made the most difference to attendance or submission, and how did it work?',
    prompts: ['Perceived mechanism.'],
  },
  {
    section: 'DIFFERENCE', questionNo: 8,
    questionText: 'Did the routines seem to work differently for girls and boys, or for learners who were already at high risk?',
    prompts: ['Gender and baseline-risk moderation.'],
  },

  // Section 5 — Sustainability and closing
  {
    section: 'SUSTAINABILITY', questionNo: 9,
    questionText: 'If the study ended today, which routines would your school keep, and what would it need to keep them?',
    prompts: ['Sustainability, resources, external support.'],
  },
  {
    section: 'SUSTAINABILITY', questionNo: 10,
    questionText: 'Is there anything about this term that we have not talked about and that you think is important?',
    prompts: ['Open closing.'],
  },
];

const SECTION_LABEL: Record<InterviewSection['section'], string> = {
  OPENING: 'Section 1 — Opening',
  DELIVERY: 'Section 2 — Delivering the routines',
  BARRIERS: 'Section 3 — Barriers and adaptations',
  DIFFERENCE: 'Section 4 — What made a difference, and for whom',
  SUSTAINABILITY: 'Section 5 — Sustainability and closing',
};

const SECTION_ORDER: InterviewSection['section'][] = [
  'OPENING', 'DELIVERY', 'BARRIERS', 'DIFFERENCE', 'SUSTAINABILITY',
];

const STREAM_SECTION_HINT: Record<InterviewSection['section'], string> = {
  OPENING: 'Builds rapport and lets the headteacher set out, in their own words, what mattered most.',
  DELIVERY: 'Moves through the four LDPS routines in the order they occur each week.',
  BARRIERS: 'What got in the way and how the school responded.',
  DIFFERENCE: 'How the routines worked, and whether they worked differently for different learners.',
  SUSTAINABILITY: 'Looks forward, ending on the headteacher’s own judgement of what is worth keeping.',
};

export default function InterviewGuide() {
  const [schools, setSchools] = useState<School[]>([]);
  const [schoolId, setSchoolId] = useState('');

  // Section A background
  const [htStudyId, setHtStudyId] = useState('');
  const [studyArm, setStudyArm] = useState<'LDPS' | 'ROUTINE' | ''>('');
  const [gender, setGender] = useState<'M' | 'F' | ''>('');
  const [qualification, setQualification] = useState<InterviewBackground['highestQualification'] | ''>('');
  const [totalExp, setTotalExp] = useState<InterviewBackground['totalTeachingExperience'] | ''>('');
  const [yearsHT, setYearsHT] = useState<InterviewBackground['yearsAsHeadteacher'] | ''>('');
  const [numStreams, setNumStreams] = useState<string>('');

  // Interview details
  const [interviewerId, setInterviewerId] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [mode, setMode] = useState<InterviewDetails['mode']>('IN_PERSON');
  const [language, setLanguage] = useState<InterviewDetails['language']>('ENGLISH');
  const [consent, setConsent] = useState<InterviewDetails['consent']>('WRITTEN');
  const [audio, setAudio] = useState<InterviewDetails['audioRecording']>('YES_CONSENTED');

  // Responses per question
  const [responses, setResponses] = useState<Record<number, { response: string; recordsSighted: string }>>({});
  const [researcherNotes, setResearcherNotes] = useState('');

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => { mockApi.getSchools().then(setSchools); }, []);

  // Auto-fill studyArm from the school record when school changes
  useEffect(() => {
    const s = schools.find(x => x._id === schoolId);
    if (s) setStudyArm(s.condition);
  }, [schoolId, schools]);

  const schoolObj = schools.find(s => s._id === schoolId);
  const isRoutine = schoolObj?.condition === 'ROUTINE';

  function update(qno: number, patch: Partial<{ response: string; recordsSighted: string }>) {
    setResponses(r => ({
      ...r,
      [qno]: { response: '', recordsSighted: '', ...(r[qno] ?? {}), ...patch },
    }));
  }

  async function submit() {
    setErr('');
    if (!schoolId) { setErr('Select a school.'); return; }
    if (!htStudyId.trim()) { setErr('Headteacher Study ID is required.'); return; }
    if (!studyArm) { setErr('Study arm is required.'); return; }
    if (!gender) { setErr('Gender is required.'); return; }
    if (!qualification) { setErr('Highest qualification is required.'); return; }
    if (!totalExp) { setErr('Total teaching experience is required.'); return; }
    if (!yearsHT) { setErr('Years as headteacher is required.'); return; }
    if (!numStreams || Number(numStreams) < 0) { setErr('Number of Grade 7–9 streams is required.'); return; }
    if (!interviewerId.trim()) { setErr('Interviewer ID is required.'); return; }
    if (!date) { setErr('Interview date is required.'); return; }
    if (!startTime) { setErr('Start time is required.'); return; }
    if (!endTime) { setErr('End time is required.'); return; }

    // Validate: at least the main question answered for each section
    const missingQ = QUESTION_SET.filter(q => !responses[q.questionNo]?.response.trim());
    if (missingQ.length) {
      setErr(`Question(s) ${missingQ.map(q => q.questionNo).join(', ')} not yet recorded.`);
      return;
    }

    const background: InterviewBackground = {
      headteacherStudyId: htStudyId,
      schoolStudyId: schoolObj?.schoolCode ?? '',
      studyArm: studyArm as 'LDPS' | 'ROUTINE',
      gender: gender as 'M' | 'F',
      highestQualification: qualification as any,
      totalTeachingExperience: totalExp as any,
      yearsAsHeadteacher: yearsHT as any,
      numberOfStreams: Number(numStreams),
    };
    const details: InterviewDetails = {
      interviewerId, date,
      startTime, endTime,
      mode, language, consent,
      audioRecording: audio,
    };
    const sections: InterviewSection[] = QUESTION_SET.map(q => ({
      section: q.section,
      questionNo: q.questionNo,
      questionText: q.questionText,
      response: responses[q.questionNo]?.response ?? '',
      recordsSighted: responses[q.questionNo]?.recordsSighted ?? '',
    }));

    await mockApi.submitInterview({
      schoolId,
      background,
      details,
      sections,
      researcherNotes,
    } as any);
    setMsg('Interview recorded.');
  }

  return (
    <div className="space-y-3 md:space-y-4">
      <h1 className="text-lg md:text-2xl font-bold text-brand-800 leading-tight">
        Instrument E — Headteacher Endline Interview
      </h1>

      {/* Pick school */}
      <div className="card p-3 md:p-4">
        <label className="block text-[10px] md:text-xs text-slate-500">School</label>
        <select value={schoolId} onChange={e => setSchoolId(e.target.value)}
          className="mt-1 w-full md:w-80 px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
          <option value="">— Select school —</option>
          {schools.map(s => <option key={s._id} value={s._id}>{s.schoolCode} ({s.condition})</option>)}
        </select>
        {isRoutine && (
          <div className="mt-2 text-xs bg-amber-50 border border-amber-200 text-amber-800 p-2 rounded">
            <b>Routine practice school:</b> ask every question about the school’s usual practice.
            Example: “How did the school follow up absent learners this term?”
          </div>
        )}
      </div>

      {/* Section A: background */}
      <div className="card p-3 md:p-4 space-y-3">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base">Section A — Headteacher Background</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Headteacher Study ID</label>
            <input value={htStudyId} onChange={e => setHtStudyId(e.target.value)}
              placeholder="HT – ____"
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">School Study ID</label>
            <div className="mt-1 px-2 py-2 border border-slate-200 rounded bg-slate-50 text-sm font-mono">
              {schoolObj?.schoolCode ?? 'SCH – ____'}
            </div>
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Study arm</label>
            <div className="mt-1 flex gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" name="arm" checked={studyArm === 'LDPS'} readOnly />
                LDPS
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="arm" checked={studyArm === 'ROUTINE'} readOnly />
                Routine practice
              </label>
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Auto-filled from the school record.</div>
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
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Highest qualification</label>
            <select value={qualification} onChange={e => setQualification(e.target.value as any)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="">—</option>
              <option value="DIPLOMA">Diploma</option>
              <option value="BACHELOR">Bachelor’s</option>
              <option value="MASTER">Master’s</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Total teaching experience</label>
            <select value={totalExp} onChange={e => setTotalExp(e.target.value as any)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="">—</option>
              <option value="<5">{'< 5 years'}</option>
              <option value="5-10">5–10 years</option>
              <option value="11-20">11–20 years</option>
              <option value=">20">{'> 20 years'}</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Years as a headteacher</label>
            <select value={yearsHT} onChange={e => setYearsHT(e.target.value as any)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="">—</option>
              <option value="<2">{'< 2 years'}</option>
              <option value="2-5">2–5 years</option>
              <option value="6-10">6–10 years</option>
              <option value=">10">{'> 10 years'}</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Number of Grade 7–9 streams in the school</label>
            <input type="number" min={0} value={numStreams} onChange={e => setNumStreams(e.target.value)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
        </div>
      </div>

      {/* Interview details */}
      <div className="card p-3 md:p-4 space-y-3">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base">Interview Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Interviewer ID</label>
            <input value={interviewerId} onChange={e => setInterviewerId(e.target.value)}
              placeholder="RES – ____"
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Date</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Start time</label>
            <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">End time</label>
            <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Mode</label>
            <select value={mode} onChange={e => setMode(e.target.value as InterviewDetails['mode'])}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="IN_PERSON">In person</option>
              <option value="PHONE">Phone</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Language</label>
            <select value={language} onChange={e => setLanguage(e.target.value as InterviewDetails['language'])}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="ENGLISH">English</option>
              <option value="KISWAHILI">Kiswahili</option>
              <option value="SOMALI">Somali</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Consent</label>
            <select value={consent} onChange={e => setConsent(e.target.value as InterviewDetails['consent'])}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="WRITTEN">Written form signed</option>
              <option value="VERBAL_RECORDED">Verbal consent recorded</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Audio recording</label>
            <select value={audio} onChange={e => setAudio(e.target.value as InterviewDetails['audioRecording'])}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="YES_CONSENTED">Yes, consented</option>
              <option value="NO_NOTES_ONLY">No, detailed notes only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sections 1–5 */}
      {SECTION_ORDER.map(sec => {
        const secQuestions = QUESTION_SET.filter(q => q.section === sec);
        return (
          <div key={sec} className="card overflow-hidden">
            <div className="bg-brand-50 px-3 md:px-4 py-2 border-b border-brand-100">
              <div className="font-semibold text-brand-800 text-sm md:text-base">
                {SECTION_LABEL[sec]}
              </div>
              <div className="text-[10px] md:text-xs text-slate-600 mt-0.5">
                {STREAM_SECTION_HINT[sec]}
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {secQuestions.map(q => (
                <div key={q.questionNo} className="p-3 md:p-4">
                  <div className="text-sm font-medium leading-snug text-slate-800">
                    <span className="text-slate-400 mr-1">Q{q.questionNo}.</span>
                    {q.questionText}
                  </div>
                  {q.prompts.length > 0 && (
                    <div className="text-[11px] text-slate-500 mt-1 italic">
                      {q.prompts.join(' · ')}
                    </div>
                  )}

                  <textarea
                    value={responses[q.questionNo]?.response ?? ''}
                    onChange={e => update(q.questionNo, { response: e.target.value })}
                    rows={3}
                    placeholder="Response notes"
                    className="mt-2 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none"
                  />

                  <input
                    value={responses[q.questionNo]?.recordsSighted ?? ''}
                    onChange={e => update(q.questionNo, { recordsSighted: e.target.value })}
                    placeholder="Records sighted (e.g. attendance register, huddle minutes, parent contact log)"
                    className="mt-2 w-full px-2 py-1.5 border border-slate-300 rounded text-xs focus:ring-2 focus:ring-brand-400 outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* Researcher notes */}
      <div className="card p-3 md:p-4">
        <label className="block text-sm font-medium text-slate-700">
          Researcher notes (context, observations, consent details)
        </label>
        <textarea value={researcherNotes} onChange={e => setResearcherNotes(e.target.value)} rows={3}
          className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
      </div>

      {err && <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded text-sm">{err}</div>}
      {msg && <div className="bg-brand-50 border border-brand-200 text-brand-700 p-3 rounded text-sm">{msg}</div>}

      <button onClick={submit}
        className="w-full md:w-auto px-5 py-3 md:py-2.5 rounded bg-brand-600 text-white font-medium hover:bg-brand-700 transition">
        Save interview
      </button>
    </div>
  );
}