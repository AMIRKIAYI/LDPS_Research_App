import type { AttendanceCode, AssessmentCode, FidelityItem } from '../types';

// ===========================================================================
// Instrument A — Attendance
// ===========================================================================

export interface WeeklyAttendanceSummary {
  daysPresent: number;          // P + L
  daysAbsentUnexcused: number;  // A
  daysAbsentExcused: number;    // E + S
  expectedDays: number;         // excludes C and days after T
  attendanceRate: number | null; // 1 decimal place
}

export function summarizeWeek(
  codesByDay: (AttendanceCode | undefined)[]
): WeeklyAttendanceSummary {
  let daysPresent = 0;
  let daysAbsentUnexcused = 0;
  let daysAbsentExcused = 0;
  let expectedDays = 0;
  let exited = false;

  for (const c of codesByDay) {
    if (exited) continue;
    if (c === undefined) continue;
    if (c === 'C') continue;
    if (c === 'T') { exited = true; continue; }
    expectedDays++;
    if (c === 'P' || c === 'L') daysPresent++;
    else if (c === 'A') daysAbsentUnexcused++;
    else if (c === 'E' || c === 'S') daysAbsentExcused++;
  }

  const attendanceRate = expectedDays === 0
    ? null
    : Math.round((daysPresent / expectedDays) * 1000) / 10;

  return { daysPresent, daysAbsentUnexcused, daysAbsentExcused, expectedDays, attendanceRate };
}

export const ATTENDANCE_CODE_LABELS: Record<AttendanceCode, string> = {
  P: 'Present',
  L: 'Late (present)',
  A: 'Absent, no explanation',
  E: 'Excused (non-illness)',
  S: 'Sick (documented)',
  T: 'Transfer / withdrawal (exit day only)',
  C: 'School closed',
};

export function attendanceRate(codes: AttendanceCode[]): number | null {
  return summarizeWeek(codes).attendanceRate;
}

export function isChronic(absentDays: number, expectedDays: number): boolean {
  return expectedDays > 0 && absentDays / expectedDays >= 0.1;
}

// ===========================================================================
// Instrument B — Assessment continuity (block-level)
// ===========================================================================

export interface BlockAssessmentSummary {
  tasksAssigned: number;
  submitted: number;
  onTime: number;
  continuityRate: number | null;
  onTimeRate: number | null;
  hasZeroAssigned: boolean;
}

export function summarizeBlock(
  codes: (AssessmentCode | undefined)[]
): BlockAssessmentSummary {
  let tasksAssigned = 0;
  let submitted = 0;
  let onTime = 0;

  for (const c of codes) {
    if (c === undefined || c === 'W' || c === 'X') continue;
    tasksAssigned++;
    if (c === 'S' || c === 'L') submitted++;
    if (c === 'S') onTime++;
  }

  const continuityRate = tasksAssigned === 0
    ? null
    : Math.round((submitted / tasksAssigned) * 1000) / 10;

  const onTimeRate = tasksAssigned === 0
    ? null
    : Math.round((onTime / tasksAssigned) * 1000) / 10;

  return {
    tasksAssigned,
    submitted,
    onTime,
    continuityRate,
    onTimeRate,
    hasZeroAssigned: tasksAssigned === 0,
  };
}

export function assessmentContinuity(codes: AssessmentCode[]): number | null {
  return summarizeBlock(codes).continuityRate;
}

export function onTimeRate(codes: AssessmentCode[]): number | null {
  return summarizeBlock(codes).onTimeRate;
}

export const ASSESSMENT_CODE_LABELS: Record<AssessmentCode, string> = {
  S: 'Submitted on time',
  L: 'Submitted late (within grace)',
  N: 'Not submitted',
  W: 'Withdrawn / not applicable',
  X: 'Not assigned',
};

// ===========================================================================
// Instrument C — Fidelity scoring
// ===========================================================================

export const FIDELITY_COMPONENT_LABELS: Record<FidelityItem['component'], string> = {
  HUDDLE:  'Weekly data huddle',
  PARENT:  'Early-warning parent protocol',
  CHECKIN: 'Teacher check-ins',
  RECOG:   'Recognition and problem-solving',
};

/**
 * Score one week. NA items (notApplicable or code === 'NA') are removed
 * from the denominator. Returns 0–100 (1 decimal), or null if every item is NA.
 */
export function scoreFidelityWeek(items: FidelityItem[]): number | null {
  let earned = 0;
  let possible = 0;
  for (const it of items) {
    if (it.notApplicable || it.code === 'NA') continue;
    possible += 2;
    earned += it.rating ?? 0;
  }
  return possible === 0 ? null : Math.round((earned / possible) * 1000) / 10;
}

export interface ComponentScore {
  component: FidelityItem['component'];
  items: number;
  pointsEarned: number;
  pointsPossible: number;
  scorePct: number | null;
}

export function scoreFidelityByComponent(items: FidelityItem[]): ComponentScore[] {
  const components: FidelityItem['component'][] = ['HUDDLE', 'PARENT', 'CHECKIN', 'RECOG'];
  return components.map(comp => {
    const subset = items.filter(it => it.component === comp);
    const nonNa = subset.filter(it => !it.notApplicable && it.code !== 'NA');
    const pointsPossible = nonNa.length * 2;
    const pointsEarned = nonNa.reduce((a, b) => a + (b.rating ?? 0), 0);
    const scorePct = pointsPossible === 0
      ? null
      : Math.round((pointsEarned / pointsPossible) * 1000) / 10;
    return {
      component: comp,
      items: subset.length,
      pointsEarned,
      pointsPossible,
      scorePct,
    };
  });
}

export function fidelityBand(pct: number | null): 'High' | 'Moderate' | 'Low' | '—' {
  if (pct == null) return '—';
  if (pct >= 80) return 'High';
  if (pct >= 50) return 'Moderate';
  return 'Low';
}

export function computeFidelityIndex(weeklyScores: (number | null)[]): number {
  const valid = weeklyScores.filter((v): v is number => v !== null && v !== undefined);
  if (!valid.length) return 0;
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  return Math.round(mean * 10) / 10;
}

// ===========================================================================
// Instrument D — Teacher questionnaire scoring
// ===========================================================================

export type QuestionnaireSubscale = 'LEAD_ATT' | 'LEAD_ASM' | 'CLIMATE' | 'PARENT';

/**
 * Item numbers per subscale (1-indexed, matches paper form).
 */
export const QUESTIONNAIRE_SUBSCALE_ITEMS: Record<QuestionnaireSubscale, number[]> = {
  LEAD_ATT: [1, 2, 3, 4, 5, 6, 7],
  LEAD_ASM: [8, 9, 10, 11, 12, 13],
  CLIMATE:  [14, 15, 16, 17, 18, 19],
  PARENT:   [20, 21, 22, 23, 24],
};

/**
 * Subscale score = mean of items answered, but ONLY when ≤1 item missing.
 * If ≥2 items missing, the subscale is set to null (missing).
 * Range: 1–4. No reverse-scored items.
 */
export function scoreQuestionnaireSubscale(
  subscale: QuestionnaireSubscale,
  responses: { itemNo: number; value: 1 | 2 | 3 | 4 }[]
): number | null {
  const expected = QUESTIONNAIRE_SUBSCALE_ITEMS[subscale];
  const answered = expected
    .map(n => responses.find(r => r.itemNo === n)?.value)
    .filter((v): v is number => v !== undefined);

  const missing = expected.length - answered.length;
  if (missing >= 2) return null;
  if (answered.length === 0) return null;

  const mean = answered.reduce((a, b) => a + b, 0) / answered.length;
  return Math.round(mean * 100) / 100; // 2 decimal places
}

export interface QuestionnaireSubscaleScores {
  LEAD_ATT: number | null;
  LEAD_ASM: number | null;
  CLIMATE: number | null;
  PARENT: number | null;
  /** Mean of LEAD_ATT + LEAD_ASM + CLIMATE — the school climate mediator. */
  SCHOOL_CLIMATE: number | null;
}

export function scoreQuestionnaire(
  responses: { itemNo: number; value: 1 | 2 | 3 | 4 }[]
): QuestionnaireSubscaleScores {
  const LEAD_ATT = scoreQuestionnaireSubscale('LEAD_ATT', responses);
  const LEAD_ASM = scoreQuestionnaireSubscale('LEAD_ASM', responses);
  const CLIMATE  = scoreQuestionnaireSubscale('CLIMATE', responses);
  const PARENT   = scoreQuestionnaireSubscale('PARENT', responses);

  const climateParts = [LEAD_ATT, LEAD_ASM, CLIMATE].filter((v): v is number => v !== null);
  const SCHOOL_CLIMATE = climateParts.length === 0
    ? null
    : Math.round((climateParts.reduce((a, b) => a + b, 0) / climateParts.length) * 100) / 100;

  return { LEAD_ATT, LEAD_ASM, CLIMATE, PARENT, SCHOOL_CLIMATE };
}