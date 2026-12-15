export type Role = 'RESEARCHER' | 'HEADTEACHER' | 'TEACHER' | 'COUNTY_OFFICER';
export type Condition = 'LDPS' | 'ROUTINE';
export type AttendanceCode = 'P' | 'L' | 'A' | 'E' | 'S' | 'T' | 'C';
export type AssessmentCode = 'S' | 'L' | 'N' | 'W' | 'X';
export type Timepoint = 'BASELINE' | 'ENDLINE';
export type BaselineRisk = 'HIGH' | 'NOT_HIGH';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  schoolId?: string;
  schoolCondition?: Condition;
  teacherRole?: 'CLASS_TEACHER' | 'LEARNING_AREA_TEACHER' | 'OTHER';
}

export interface School {
  _id: string;
  schoolCode: string;
  name: string;
  condition: Condition;
  pairId?: string;
  enrollmentG79: number;
  teachersG79: number;
  pupilTeacherRatio: number;
}

export interface Stream {
  _id: string;
  streamCode: string;
  schoolId: string;
  grade: 7 | 8 | 9;
  classTeacherId?: string;
}

export interface Learner {
  _id: string;
  studyId: string;
  streamId: string;
  schoolId: string;
  grade: 7 | 8 | 9;
  gender: 'F' | 'M';
  priorTermAttendanceRate?: number;
  priorTermAssessmentContinuity?: number;
  baselineRisk: BaselineRisk;
  active: boolean;
}

export interface AttendanceRecord {
  learnerId: string;
  date: string;
  code: AttendanceCode;
  notes?: string;
}

export interface AssessmentRecord {
  learnerId: string;
  learningArea: 'English' | 'Mathematics' | 'Integrated Science';
  block: 1 | 2 | 3;
  taskCode: string;
  code: AssessmentCode;
  notes?: string;
}

export interface AttendanceStatus {
  schoolId: string;
  week: number;
  total: number;
  verified: number;
  status: 'empty' | 'draft' | 'partial' | 'verified';
  perStream: {
    streamId: string;
    streamCode: string;
    total: number;
    verified: number;
    status: string;
  }[];
}

export interface AssessmentStatus {
  schoolId: string;
  block: number;
  learningArea: string;
  total: number;
  verified: number;
  status: 'empty' | 'draft' | 'partial' | 'verified';
  perStream: {
    streamId: string;
    streamCode: string;
    total: number;
    verified: number;
    status: string;
  }[];
}

export interface FidelityItem {
  itemNo: string;
  component: 'HUDDLE' | 'PARENT' | 'CHECKIN' | 'RECOG';
  code: 'F' | 'P' | 'N' | 'NA';
  rating: 0 | 1 | 2 | null;
  notApplicable: boolean;
  evidenceRecord: string;
  notes: string;
}

export interface FidelitySubmission {
  schoolId: string;
  headteacherStudyId: string;
  week: number;
  weekStartDate: string;
  weekEndDate: string;
  schoolDaysOpen: number;
  schoolClosedAllWeek: boolean;
  items: FidelityItem[];
  learnersFlagged: number;
  disruptions: string[];
  disruptionOther: string;
  mainBarrier: string;
  signature: string;
  completedAt: string;
}

export interface QuestionnaireResponse {
  itemNo: number;
  value: 1 | 2 | 3 | 4;
}

export interface QuestionnaireBackground {
  teacherStudyId: string;
  schoolStudyId: string;
  administrationPoint: 'BASELINE' | 'ENDLINE';
  gradesTaught: (7 | 8 | 9)[];
  mainRole: 'CLASS_TEACHER' | 'LEARNING_AREA_TEACHER' | 'BOTH';
  teachingExperience: '<2' | '2-5' | '6-10' | '>10';
  gender: 'M' | 'F';
}

export interface QuestionnaireSubmission {
  schoolId: string;
  teacherStudyId: string;
  background: QuestionnaireBackground;
  timepoint: Timepoint;
  responses: QuestionnaireResponse[];
}

export interface InterviewSection {
  section: 'OPENING' | 'DELIVERY' | 'BARRIERS' | 'DIFFERENCE' | 'SUSTAINABILITY';
  questionNo: number;
  questionText: string;
  response: string;
  recordsSighted: string;
}

export interface InterviewBackground {
  headteacherStudyId: string;
  schoolStudyId: string;
  studyArm: 'LDPS' | 'ROUTINE';
  gender: 'M' | 'F';
  highestQualification: 'DIPLOMA' | 'BACHELOR' | 'MASTER' | 'OTHER';
  totalTeachingExperience: '<5' | '5-10' | '11-20' | '>20';
  yearsAsHeadteacher: '<2' | '2-5' | '6-10' | '>10';
  numberOfStreams: number;
}

export interface InterviewDetails {
  interviewerId: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: 'IN_PERSON' | 'PHONE';
  language: 'ENGLISH' | 'KISWAHILI' | 'SOMALI';
  consent: 'WRITTEN' | 'VERBAL_RECORDED';
  audioRecording: 'YES_CONSENTED' | 'NO_NOTES_ONLY';
}

export interface InterviewSubmission {
  schoolId: string;
  background: InterviewBackground;
  details: InterviewDetails;
  sections: InterviewSection[];
  researcherNotes: string;
}

export interface RoutinePracticeSubmission {
  schoolId: string;
  headteacherStudyId: string;
  week: number;
  weekStartDate: string;
  weekEndDate: string;
  schoolDaysOpen: number;
  sectionB: {
    attendanceReview: string;
    absentFollowUp: string;
    learnersFollowedUp: number;
    missedTasksReviewed: string;
    catchUpArrangements: string;
    familiesContacted: number;
    contactModes: string[];
    contactPurpose: string;
    recognitionGiven: string;
    recordsSeen: Record<string, string>;
  };
  ldpsLikePractices: {
    fixedAlertRule: boolean;
    namedStaffAssignment: boolean;
    structuredCheckIns: boolean;
    problemSolvingMeetings: boolean;
  };
  disruptions: string[];
  disruptionOther: string;
  otherPractice: string;
  signature: string;
  completedAt: string;
}