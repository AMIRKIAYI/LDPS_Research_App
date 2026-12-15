import type {
  School, Learner, Stream, AttendanceRecord, AssessmentRecord,
  FidelitySubmission, QuestionnaireSubmission, RoutinePracticeSubmission,
  InterviewSection, User, AttendanceStatus, AssessmentStatus,
} from '../types';

export const mockSchools: School[] = [
  { _id: 's1', schoolCode: 'GAR-T-01', name: 'Garissa Primary A', condition: 'LDPS', pairId: 'P1', enrollmentG79: 210, teachersG79: 12, pupilTeacherRatio: 17.5 },
  { _id: 's2', schoolCode: 'GAR-T-02', name: 'Garissa Primary B', condition: 'ROUTINE', pairId: 'P1', enrollmentG79: 205, teachersG79: 11, pupilTeacherRatio: 18.6 },
  { _id: 's3', schoolCode: 'GAR-T-03', name: 'Township Junior 1', condition: 'LDPS', pairId: 'P2', enrollmentG79: 220, teachersG79: 13, pupilTeacherRatio: 16.9 },
  { _id: 's4', schoolCode: 'GAR-T-04', name: 'Township Junior 2', condition: 'ROUTINE', pairId: 'P2', enrollmentG79: 215, teachersG79: 12, pupilTeacherRatio: 17.9 },
  { _id: 's5', schoolCode: 'GAR-T-05', name: 'Central Junior A', condition: 'LDPS', pairId: 'P3', enrollmentG79: 200, teachersG79: 11, pupilTeacherRatio: 18.2 },
  { _id: 's6', schoolCode: 'GAR-T-06', name: 'Central Junior B', condition: 'ROUTINE', pairId: 'P3', enrollmentG79: 198, teachersG79: 10, pupilTeacherRatio: 19.8 },
  { _id: 's7', schoolCode: 'GAR-T-07', name: 'East Junior A', condition: 'LDPS', pairId: 'P4', enrollmentG79: 225, teachersG79: 13, pupilTeacherRatio: 17.3 },
  { _id: 's8', schoolCode: 'GAR-T-08', name: 'East Junior B', condition: 'ROUTINE', pairId: 'P4', enrollmentG79: 220, teachersG79: 12, pupilTeacherRatio: 18.3 },
];

export const mockStreams: Stream[] = mockSchools.flatMap(s => ([
  { _id: `${s._id}-g7a`, streamCode: `${s.schoolCode}-G7A`, schoolId: s._id, grade: 7 },
  { _id: `${s._id}-g8a`, streamCode: `${s.schoolCode}-G8A`, schoolId: s._id, grade: 8 },
  { _id: `${s._id}-g9a`, streamCode: `${s.schoolCode}-G9A`, schoolId: s._id, grade: 9 },
]));

export const mockLearners: Learner[] = (() => {
  const out: Learner[] = [];
  let n = 1;
  for (const st of mockStreams) {
    for (let i = 0; i < 8; i++) {
      const att = 70 + Math.floor(Math.random() * 30);
      const asm = 60 + Math.floor(Math.random() * 40);
      const high = att < 90 || asm < 80;
      out.push({
        _id: `L${n}`,
        studyId: `LDPS-${String(n).padStart(5, '0')}`,
        streamId: st._id,
        schoolId: st.schoolId,
        grade: st.grade,
        gender: Math.random() > 0.5 ? 'F' : 'M',
        priorTermAttendanceRate: att,
        priorTermAssessmentContinuity: asm,
        baselineRisk: high ? 'HIGH' : 'NOT_HIGH',
        active: true,
      });
      n++;
    }
  }
  return out;
})();

const fakeUsers: Record<string, { password: string; user: User }> = {
  'researcher@ldps.ke': { password: 'demo', user: {
    id: 'u1', email: 'researcher@ldps.ke', name: 'Dr. Researcher', role: 'RESEARCHER',
  } },
  'head.gar-t-01@ldps.ke': { password: 'demo', user: {
    id: 'u2', email: 'head.gar-t-01@ldps.ke', name: 'Headteacher GAR-T-01',
    role: 'HEADTEACHER', schoolId: 's1', schoolCondition: 'LDPS',
  } },
  'head.gar-t-02@ldps.ke': { password: 'demo', user: {
    id: 'u3', email: 'head.gar-t-02@ldps.ke', name: 'Headteacher GAR-T-02',
    role: 'HEADTEACHER', schoolId: 's2', schoolCondition: 'ROUTINE',
  } },
  'teacher1@ldps.ke': { password: 'demo', user: {
    id: 'u4', email: 'teacher1@ldps.ke', name: 'Teacher One',
    role: 'TEACHER', schoolId: 's1', schoolCondition: 'LDPS', teacherRole: 'CLASS_TEACHER',
  } },
  'officer@garissa.go.ke': { password: 'demo', user: {
    id: 'u5', email: 'officer@garissa.go.ke', name: 'County Officer',
    role: 'COUNTY_OFFICER',
  } },
};

export const mockApi = {
  async login(email: string, password: string) {
    const u = fakeUsers[email];
    if (!u || u.password !== password) throw new Error('Invalid credentials');
    return { token: 'mock-token-' + u.user.id, user: u.user };
  },

  async getSchools(): Promise<School[]> { return mockSchools; },
  async getStreams(schoolId: string): Promise<Stream[]> { return mockStreams.filter(s => s.schoolId === schoolId); },
  async getLearners(streamId: string): Promise<Learner[]> { return mockLearners.filter(l => l.streamId === streamId); },

  async submitAttendance(payload: { streamId: string; schoolId: string; week: number; records: AttendanceRecord[] }) {
    console.log('[mock] attendance', payload.records.length);
    await new Promise(r => setTimeout(r, 300));
    return { ok: true, count: payload.records.length };
  },

  async verifyAttendance(payload: { schoolId: string; week: number; signature?: string }) {
    console.log('[mock] verify attendance', payload);
    await new Promise(r => setTimeout(r, 200));
    return { ok: true, modified: 123 };
  },

  async attendanceStatus(schoolId: string, week: number): Promise<AttendanceStatus> {
    const streams = mockStreams.filter(s => s.schoolId === schoolId);
    const verifiedAll = week < 3;
    return {
      schoolId, week,
      total: streams.length * 40,
      verified: verifiedAll ? streams.length * 40 : 0,
      status: verifiedAll ? 'verified' : 'draft',
      perStream: streams.map(st => ({
        streamId: st._id, streamCode: st.streamCode,
        total: 40, verified: verifiedAll ? 40 : 0,
        status: verifiedAll ? 'verified' : 'draft',
      })),
    };
  },

  async submitAssessment(payload: { schoolId: string; week: number; records: AssessmentRecord[] }) {
    console.log('[mock] assessment', payload.records.length);
    await new Promise(r => setTimeout(r, 300));
    return { ok: true, count: payload.records.length };
  },

  async verifyAssessment(payload: { schoolId: string; block: number; learningArea: string; signature?: string }) {
    console.log('[mock] verify assessment', payload);
    await new Promise(r => setTimeout(r, 200));
    return { ok: true, modified: 96 };
  },

  async assessmentStatus(schoolId: string, block: number, learningArea: string): Promise<AssessmentStatus> {
    const streams = mockStreams.filter(s => s.schoolId === schoolId);
    const verifiedAll = block === 1;
    return {
      schoolId, block, learningArea,
      total: streams.length * 8 * 8,
      verified: verifiedAll ? streams.length * 8 * 8 : 0,
      status: verifiedAll ? 'verified' : 'draft',
      perStream: streams.map(st => ({
        streamId: st._id, streamCode: st.streamCode,
        total: 64, verified: verifiedAll ? 64 : 0,
        status: verifiedAll ? 'verified' : 'draft',
      })),
    };
  },

  async submitFidelity(payload: FidelitySubmission) {
    console.log('[mock] fidelity', payload);
    await new Promise(r => setTimeout(r, 300));
    return { ok: true };
  },
  async submitQuestionnaire(payload: QuestionnaireSubmission) {
    console.log('[mock] questionnaire', payload);
    await new Promise(r => setTimeout(r, 300));
    return { ok: true };
  },
  async submitInterview(payload: { schoolId: string; sections: InterviewSection[] }) {
    console.log('[mock] interview', payload);
    await new Promise(r => setTimeout(r, 300));
    return { ok: true };
  },
  async submitRoutinePractice(payload: RoutinePracticeSubmission) {
    console.log('[mock] routine practice', payload);
    await new Promise(r => setTimeout(r, 300));
    return { ok: true };
  },
  // Add to mockApi:
async getLearnersBySchool(schoolId: string): Promise<Learner[]> {
  return mockLearners.filter(l => l.schoolId === schoolId);
},

async bulkImportLearners(payload: { rows: any[] }): Promise<{ created: number; updated: number; skipped: number; errors: any[] }> {
  console.log('[mock] bulk import', payload.rows.length);
  await new Promise(r => setTimeout(r, 300));
  return { created: payload.rows.length, updated: 0, skipped: 0, errors: [] };
},

async addLearner(payload: { studyId: string; streamId: string; gender: 'F' | 'M'; priorTermAttendanceRate?: number; priorTermAssessmentContinuity?: number }) {
  console.log('[mock] add learner', payload);
  await new Promise(r => setTimeout(r, 200));
  return { ok: true };
},
};