// Server-side scoring mirrors frontend/src/utils/scoring.ts

function summarizeWeek(codesByDay) {
  let daysPresent = 0, daysAbsentUnexcused = 0, daysAbsentExcused = 0, expectedDays = 0, exited = false;
  for (const c of codesByDay) {
    if (exited) continue;
    if (c === undefined || c === null) continue;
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

function summarizeBlock(codes) {
  let tasksAssigned = 0, submitted = 0, onTime = 0;
  for (const c of codes) {
    if (!c || c === 'W' || c === 'X') continue;
    tasksAssigned++;
    if (c === 'S' || c === 'L') submitted++;
    if (c === 'S') onTime++;
  }
  return {
    tasksAssigned, submitted, onTime,
    continuityRate: tasksAssigned === 0 ? null : Math.round((submitted / tasksAssigned) * 1000) / 10,
    onTimeRate: tasksAssigned === 0 ? null : Math.round((onTime / tasksAssigned) * 1000) / 10,
    hasZeroAssigned: tasksAssigned === 0,
  };
}

function scoreFidelityWeek(items) {
  let earned = 0, possible = 0;
  for (const it of items) {
    if (it.notApplicable || it.code === 'NA') continue;
    possible += 2;
    earned += it.rating ?? 0;
  }
  return possible === 0 ? null : Math.round((earned / possible) * 1000) / 10;
}

function fidelityBand(pct) {
  if (pct == null) return '—';
  if (pct >= 80) return 'High';
  if (pct >= 50) return 'Moderate';
  return 'Low';
}

function scoreQuestionnaireSubscale(expectedItems, responses) {
  const answered = expectedItems
    .map(n => responses.find(r => r.itemNo === n)?.value)
    .filter(v => v !== undefined);
  if (expectedItems.length - answered.length >= 2) return null;
  if (!answered.length) return null;
  return Math.round((answered.reduce((a, b) => a + b, 0) / answered.length) * 100) / 100;
}

function scoreQuestionnaire(responses) {
  const LEAD_ATT = scoreQuestionnaireSubscale([1,2,3,4,5,6,7], responses);
  const LEAD_ASM = scoreQuestionnaireSubscale([8,9,10,11,12,13], responses);
  const CLIMATE  = scoreQuestionnaireSubscale([14,15,16,17,18,19], responses);
  const PARENT   = scoreQuestionnaireSubscale([20,21,22,23,24], responses);
  const SCHOOL_CLIMATE =
    LEAD_ATT != null && LEAD_ASM != null && CLIMATE != null
      ? Math.round(((LEAD_ATT + LEAD_ASM + CLIMATE) / 3) * 100) / 100
      : null;
  return { LEAD_ATT, LEAD_ASM, CLIMATE, PARENT, SCHOOL_CLIMATE };
}

module.exports = {
  summarizeWeek, summarizeBlock,
  scoreFidelityWeek, fidelityBand,
  scoreQuestionnaire, scoreQuestionnaireSubscale,
};