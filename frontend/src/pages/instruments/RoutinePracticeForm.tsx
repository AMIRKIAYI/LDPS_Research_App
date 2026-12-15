import { useEffect, useMemo, useState } from 'react';
import { mockApi } from '../../api/mock';
import type { RoutinePracticeSubmission, School } from '../../types';

const CONTACT_MODES = [
  { key: 'PHONE', label: 'Phone call' },
  { key: 'SMS', label: 'SMS' },
  { key: 'HOME_VISIT', label: 'Home visit' },
  { key: 'COMMUNITY_LINK', label: 'Community link' },
  { key: 'OTHER', label: 'Other' },
];

const DISRUPTIONS = [
  { key: 'CLOSURE', label: 'Closure day(s)' },
  { key: 'DROUGHT', label: 'Drought / flood' },
  { key: 'INSECURITY', label: 'Insecurity' },
  { key: 'STAFF_ABSENCE', label: 'Staff absence' },
];

export default function RoutinePracticeForm() {
  const [schools, setSchools] = useState<School[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [headteacherStudyId, setHeadteacherStudyId] = useState('');
  const [week, setWeek] = useState(1);
  const [weekStart, setWeekStart] = useState('');
  const [weekEnd, setWeekEnd] = useState('');
  const [schoolDaysOpen, setSchoolDaysOpen] = useState<number>(5);

  // Section B
  const [attendanceReview, setAttendanceReview] = useState('');
  const [absentFollowUp, setAbsentFollowUp] = useState('');
  const [learnersFollowedUp, setLearnersFollowedUp] = useState<string>('');
  const [missedTasksReviewed, setMissedTasksReviewed] = useState('');
  const [catchUpArrangements, setCatchUpArrangements] = useState('');
  const [familiesContacted, setFamiliesContacted] = useState<string>('');
  const [contactModes, setContactModes] = useState<string[]>([]);
  const [contactPurpose, setContactPurpose] = useState('');
  const [recognitionGiven, setRecognitionGiven] = useState('');
  const [recordsSeen, setRecordsSeen] = useState<Record<string, string>>({});

  // Section C
  const [flag, setFlag] = useState({
    fixedAlertRule: false,
    namedStaffAssignment: false,
    structuredCheckIns: false,
    problemSolvingMeetings: false,
  });

  // Section D
  const [disruptions, setDisruptions] = useState<string[]>([]);
  const [disruptionOther, setDisruptionOther] = useState('');
  const [otherPractice, setOtherPractice] = useState('');
  const [signature, setSignature] = useState('');
  const [completedAt, setCompletedAt] = useState('');

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    mockApi.getSchools().then(s => setSchools(s.filter(x => x.condition === 'ROUTINE')));
  }, []);

  // Prefill week dates
  useEffect(() => {
    const termStart = new Date(new Date().getFullYear(), 0, 5);
    const start = new Date(termStart);
    start.setDate(termStart.getDate() + (week - 1) * 7);
    const end = new Date(start);
    end.setDate(start.getDate() + 4);
    setWeekStart(start.toISOString().slice(0, 10));
    setWeekEnd(end.toISOString().slice(0, 10));
  }, [week]);

  const contaminationCount = useMemo(
    () => Object.values(flag).filter(Boolean).length,
    [flag]
  );

  function setRecordSeen(itemNo: string, value: string) {
    setRecordsSeen(r => ({ ...r, [itemNo]: value }));
  }

  function toggleList<T extends string>(list: T[], key: T, setter: (l: T[]) => void) {
    setter(list.includes(key) ? list.filter(x => x !== key) : [...list, key]);
  }

  async function submit() {
    setErr('');
    if (!schoolId) { setErr('Select a routine practice school.'); return; }
    if (!headteacherStudyId.trim()) { setErr('Headteacher Study ID is required.'); return; }
    if (!signature.trim()) { setErr('Headteacher signature is required in Section D.'); return; }

    const payload: RoutinePracticeSubmission = {
      schoolId,
      headteacherStudyId,
      week,
      weekStartDate: weekStart,
      weekEndDate: weekEnd,
      schoolDaysOpen,
      sectionB: {
        attendanceReview,
        absentFollowUp,
        learnersFollowedUp: Number(learnersFollowedUp) || 0,
        missedTasksReviewed,
        catchUpArrangements,
        familiesContacted: Number(familiesContacted) || 0,
        contactModes,
        contactPurpose,
        recognitionGiven,
        recordsSeen,
      },
      ldpsLikePractices: flag,
      disruptions,
      disruptionOther,
      otherPractice,
      signature,
      completedAt: completedAt || new Date().toISOString(),
    };

    await mockApi.submitRoutinePractice(payload);
    setMsg(`Week ${week} recorded (contamination ${contaminationCount}/4).`);
  }

  return (
    <div className="space-y-3 md:space-y-4">
      <h1 className="text-lg md:text-2xl font-bold text-brand-800 leading-tight">
        Instrument F — Routine Practice Documentation
      </h1>
      <p className="text-xs md:text-sm text-slate-600">
        Routine practice (comparison) schools only. Record what the school actually did this week.
      </p>

      {/* Section A */}
      <div className="card p-3 md:p-4 space-y-3">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base">Section A — School and Week Identification</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">School Study ID</label>
            <select value={schoolId} onChange={e => setSchoolId(e.target.value)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              <option value="">— Select routine school —</option>
              {schools.map(s => <option key={s._id} value={s._id}>{s.schoolCode}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] md:text-xs text-slate-500">Headteacher Study ID</label>
            <input value={headteacherStudyId} onChange={e => setHeadteacherStudyId(e.target.value)}
              placeholder="HT – ____"
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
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
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none">
              {[5, 4, 3, 2, 1, 0].map(d => <option key={d} value={d}>{d} of 5</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Section B: Practices this week */}
      <div className="card p-3 md:p-4 space-y-4">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base">Section B — Practices This Week</h2>

        {/* 1. Attendance follow-up */}
        <div>
          <div className="bg-brand-50 px-3 py-1.5 rounded-t border border-brand-200 text-brand-800 font-semibold text-sm">
            1. Attendance follow-up
          </div>
          <div className="border border-brand-200 border-t-0 rounded-b divide-y divide-slate-100">
            <div className="p-3 grid md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600">1.1 How did school leaders review attendance this week?</label>
                <textarea value={attendanceReview} onChange={e => setAttendanceReview(e.target.value)} rows={2}
                  className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
                <input value={recordsSeen['1.1'] ?? ''} onChange={e => setRecordSeen('1.1', e.target.value)}
                  placeholder="Record seen (e.g. register page 12)"
                  className="mt-1 w-full px-2 py-1 border border-slate-200 rounded text-xs focus:ring-2 focus:ring-brand-400 outline-none" />
              </div>
              <div>
                <label className="block text-xs text-slate-600">1.2 How were absent learners followed up?</label>
                <textarea value={absentFollowUp} onChange={e => setAbsentFollowUp(e.target.value)} rows={2}
                  className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
                <input value={recordsSeen['1.2'] ?? ''} onChange={e => setRecordSeen('1.2', e.target.value)}
                  placeholder="Record seen"
                  className="mt-1 w-full px-2 py-1 border border-slate-200 rounded text-xs focus:ring-2 focus:ring-brand-400 outline-none" />
              </div>
            </div>
            <div className="p-3">
              <label className="block text-xs text-slate-600">1.3 Number of learners followed up for absence this week</label>
              <input type="number" min={0} value={learnersFollowedUp} onChange={e => setLearnersFollowedUp(e.target.value)}
                className="mt-1 w-32 px-2 py-1.5 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
            </div>
          </div>
        </div>

        {/* 2. Assessment follow-up */}
        <div>
          <div className="bg-brand-50 px-3 py-1.5 rounded-t border border-brand-200 text-brand-800 font-semibold text-sm">
            2. Assessment follow-up
          </div>
          <div className="border border-brand-200 border-t-0 rounded-b divide-y divide-slate-100">
            <div className="p-3">
              <label className="block text-xs text-slate-600">2.1 Were missed assessment tasks reviewed by school leaders?</label>
              <textarea value={missedTasksReviewed} onChange={e => setMissedTasksReviewed(e.target.value)} rows={2}
                className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
              <input value={recordsSeen['2.1'] ?? ''} onChange={e => setRecordSeen('2.1', e.target.value)}
                placeholder="Record seen"
                className="mt-1 w-full px-2 py-1 border border-slate-200 rounded text-xs focus:ring-2 focus:ring-brand-400 outline-none" />
            </div>
            <div className="p-3">
              <label className="block text-xs text-slate-600">2.2 Were catch-up arrangements made for missed tasks?</label>
              <textarea value={catchUpArrangements} onChange={e => setCatchUpArrangements(e.target.value)} rows={2}
                className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
              <input value={recordsSeen['2.2'] ?? ''} onChange={e => setRecordSeen('2.2', e.target.value)}
                placeholder="Record seen"
                className="mt-1 w-full px-2 py-1 border border-slate-200 rounded text-xs focus:ring-2 focus:ring-brand-400 outline-none" />
            </div>
          </div>
        </div>

        {/* 3. Parent contact */}
        <div>
          <div className="bg-brand-50 px-3 py-1.5 rounded-t border border-brand-200 text-brand-800 font-semibold text-sm">
            3. Parent contact
          </div>
          <div className="border border-brand-200 border-t-0 rounded-b divide-y divide-slate-100">
            <div className="p-3">
              <label className="block text-xs text-slate-600">3.1 Number of families contacted about absence or missed work</label>
              <input type="number" min={0} value={familiesContacted} onChange={e => setFamiliesContacted(e.target.value)}
                className="mt-1 w-32 px-2 py-1.5 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
            </div>
            <div className="p-3">
              <label className="block text-xs text-slate-600 mb-1">3.2 Main mode of contact (tick all that apply)</label>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
                {CONTACT_MODES.map(m => (
                  <label key={m.key} className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={contactModes.includes(m.key)}
                      onChange={() => toggleList(contactModes, m.key, setContactModes)}
                      className="accent-brand-600" />
                    {m.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="p-3">
              <label className="block text-xs text-slate-600">3.3 Main purpose of contact</label>
              <textarea value={contactPurpose} onChange={e => setContactPurpose(e.target.value)} rows={2}
                className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
              <input value={recordsSeen['3.3'] ?? ''} onChange={e => setRecordSeen('3.3', e.target.value)}
                placeholder="Record seen"
                className="mt-1 w-full px-2 py-1 border border-slate-200 rounded text-xs focus:ring-2 focus:ring-brand-400 outline-none" />
            </div>
          </div>
        </div>

        {/* 4. Recognition */}
        <div>
          <div className="bg-brand-50 px-3 py-1.5 rounded-t border border-brand-200 text-brand-800 font-semibold text-sm">
            4. Recognition
          </div>
          <div className="border border-brand-200 border-t-0 rounded-b">
            <div className="p-3">
              <label className="block text-xs text-slate-600">4.1 Was any learner or stream recognised for attendance or submission?</label>
              <textarea value={recognitionGiven} onChange={e => setRecognitionGiven(e.target.value)} rows={2}
                className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
              <input value={recordsSeen['4.1'] ?? ''} onChange={e => setRecordSeen('4.1', e.target.value)}
                placeholder="Record seen"
                className="mt-1 w-full px-2 py-1 border border-slate-200 rounded text-xs focus:ring-2 focus:ring-brand-400 outline-none" />
            </div>
          </div>
        </div>
      </div>

      {/* Section C: LDPS-like practice check */}
      <div className="card p-3 md:p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-brand-800 text-sm md:text-base">
            Section C — LDPS-Like Practice Check
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Count of Yes:</span>
            <span className={`px-2 py-1 rounded text-xs font-bold ${
              contaminationCount === 0 ? 'bg-brand-100 text-brand-800'
                : contaminationCount >= 2 ? 'bg-red-100 text-red-800'
                : 'bg-amber-100 text-amber-800'
            }`}>
              {contaminationCount}/4
            </span>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <CheckRow no="5.1" label="Use a fixed alert rule (for example, a set number of days absent) to decide which learners to follow up."
            checked={flag.fixedAlertRule} onChange={v => setFlag(f => ({ ...f, fixedAlertRule: v }))} />
          <CheckRow no="5.2" label="Assign each learner needing follow-up to a named staff member."
            checked={flag.namedStaffAssignment} onChange={v => setFlag(f => ({ ...f, namedStaffAssignment: v }))} />
          <CheckRow no="5.3" label="Hold structured check-ins with learners that set a goal and a dated catch-up plan."
            checked={flag.structuredCheckIns} onChange={v => setFlag(f => ({ ...f, structuredCheckIns: v }))} />
          <CheckRow no="5.4" label="Hold a problem-solving meeting for learners absent or missing work for two or more weeks."
            checked={flag.problemSolvingMeetings} onChange={v => setFlag(f => ({ ...f, problemSolvingMeetings: v }))} />
        </div>

        {contaminationCount >= 2 && (
          <div className="mt-3 text-xs bg-red-50 border border-red-200 text-red-700 p-2 rounded">
            <b>High contamination ({contaminationCount}/4):</b> this routine school is doing LDPS-like work. Flag for sensitivity analysis.
          </div>
        )}
      </div>

      {/* Section D: Context and signature */}
      <div className="card p-3 md:p-4 space-y-3">
        <h2 className="font-semibold text-brand-800 text-sm md:text-base">Section D — Context and Signature</h2>

        <div>
          <label className="block text-xs text-slate-600 mb-1">Disruption this week (tick all that apply)</label>
          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={disruptions.length === 0}
                onChange={() => setDisruptions([])} className="accent-brand-600" />
              None
            </label>
            {DISRUPTIONS.map(d => (
              <label key={d.key} className="flex items-center gap-1.5">
                <input type="checkbox" checked={disruptions.includes(d.key)}
                  onChange={() => toggleList(disruptions, d.key, setDisruptions)}
                  className="accent-brand-600" />
                {d.label}
              </label>
            ))}
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={disruptions.includes('OTHER')}
                onChange={() => toggleList(disruptions, 'OTHER', setDisruptions)}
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

        <div>
          <label className="block text-xs text-slate-600">Any other attendance or assessment practice used this week</label>
          <textarea value={otherPractice} onChange={e => setOtherPractice(e.target.value)} rows={2}
            className="mt-1 w-full px-2 py-1.5 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-600">Headteacher signature (type full name)</label>
            <input value={signature} onChange={e => setSignature(e.target.value)}
              placeholder="e.g. Ahmed M. Hassan"
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
          <div>
            <label className="block text-xs text-slate-600">Date and time completed</label>
            <input type="datetime-local" value={completedAt} onChange={e => setCompletedAt(e.target.value)}
              className="mt-1 w-full px-2 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-brand-400 outline-none" />
          </div>
        </div>
      </div>

      {err && <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded text-sm">{err}</div>}
      {msg && <div className="bg-brand-50 border border-brand-200 text-brand-700 p-3 rounded text-sm">{msg}</div>}

      <button onClick={submit} disabled={!schoolId}
        className="w-full md:w-auto px-5 py-3 md:py-2.5 rounded bg-brand-600 text-white font-medium hover:bg-brand-700 disabled:opacity-50 transition">
        Submit week {week}
      </button>
    </div>
  );
}

function CheckRow({
  no, label, checked, onChange,
}: { no: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start gap-2 p-2 rounded hover:bg-brand-50 cursor-pointer border border-slate-200">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)}
        className="mt-0.5 w-4 h-4 accent-brand-600" />
      <span className="text-sm text-slate-800">
        <span className="font-mono text-xs text-brand-700 font-semibold mr-1">{no}</span>
        {label}
      </span>
    </label>
  );
}