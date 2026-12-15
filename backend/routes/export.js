const express = require('express');
const { Parser } = require('json2csv');
const Learner = require('../models/Learner');
const School = require('../models/School');
const Attendance = require('../models/Attendance');
const Assessment = require('../models/Assessment');
const Fidelity = require('../models/Fidelity');
const Questionnaire = require('../models/Questionnaire');
const { auth } = require('../middleware/auth');
const { summarizeWeek, summarizeBlock } = require('../utils/scoring');

const router = express.Router();

// GET /api/export/learners.csv
router.get('/learners.csv', auth, async (req, res) => {
  try {
    const learners = await Learner.find().populate('school stream').sort({ studyId: 1 });
    const rows = [];
    for (const l of learners) {
      const att = await Attendance.find({ learner: l._id });
      const asm = await Assessment.find({ learner: l._id });
      const codes = att.map(a => a.code);
      const sAtt = summarizeWeek(codes);
      const sAsm = summarizeBlock(asm.map(a => a.code));
      const daysAbsent = sAtt.daysAbsentUnexcused + sAtt.daysAbsentExcused;
      rows.push({
        study_id: l.studyId,
        school_code: l.school?.schoolCode,
        condition: l.school?.condition,
        grade: l.grade,
        gender: l.gender,
        baseline_risk: l.baselineRisk,
        prior_att: l.priorTermAttendanceRate,
        prior_asm: l.priorTermAssessmentContinuity,
        term_expected_days: sAtt.expectedDays,
        term_days_present: sAtt.daysPresent,
        term_days_absent_unexcused: sAtt.daysAbsentUnexcused,
        term_days_absent_excused: sAtt.daysAbsentExcused,
        term_attendance_rate: sAtt.attendanceRate,
        chronic_absent: sAtt.expectedDays && daysAbsent / sAtt.expectedDays >= 0.10 ? 1 : 0,
        term_tasks_assigned: sAsm.tasksAssigned,
        term_submitted: sAsm.submitted,
        term_on_time: sAsm.onTime,
        term_continuity_rate: sAsm.continuityRate,
        term_on_time_rate: sAsm.onTimeRate,
      });
    }
    const csv = new Parser().parse(rows);
    res.header('Content-Type', 'text/csv');
    res.attachment('ldps_learners.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/export/fidelity.csv
router.get('/fidelity.csv', auth, async (req, res) => {
  try {
    const docs = await Fidelity.find().populate('school').sort({ 'school.schoolCode': 1, week: 1 });
    const rows = docs.map(d => ({
      school_code: d.school?.schoolCode,
      headteacher_study_id: d.headteacherStudyId,
      week: d.week,
      school_days_open: d.schoolDaysOpen,
      closed_all_week: d.schoolClosedAllWeek ? 1 : 0,
      weekly_score_pct: d.weeklyScorePct,
      fidelity_band: d.fidelityBand,
      learners_flagged: d.learnersFlagged,
      disruptions: (d.disruptions || []).join('|'),
      signature: d.signature,
      completed_at: d.completedAt,
      items_json: JSON.stringify(d.items),
    }));
    const csv = new Parser().parse(rows);
    res.header('Content-Type', 'text/csv');
    res.attachment('ldps_fidelity.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/export/questionnaires.csv
router.get('/questionnaires.csv', auth, async (req, res) => {
  try {
    const docs = await Questionnaire.find().populate('school').sort({ teacherStudyId: 1, timepoint: 1 });
    const rows = docs.map(q => ({
      teacher_study_id: q.teacherStudyId,
      school_study_id: q.schoolStudyId,
      timepoint: q.timepoint,
      grade_7: (q.background?.gradesTaught || []).includes(7) ? 1 : 0,
      grade_8: (q.background?.gradesTaught || []).includes(8) ? 1 : 0,
      grade_9: (q.background?.gradesTaught || []).includes(9) ? 1 : 0,
      main_role: q.background?.mainRole,
      experience: q.background?.teachingExperience,
      gender: q.background?.gender,
      LEAD_ATT: q.scores?.LEAD_ATT,
      LEAD_ASM: q.scores?.LEAD_ASM,
      CLIMATE: q.scores?.CLIMATE,
      PARENT: q.scores?.PARENT,
      SCHOOL_CLIMATE: q.scores?.SCHOOL_CLIMATE,
      responses_json: JSON.stringify(q.responses),
      submitted_at: q.submittedAt,
    }));
    const csv = new Parser().parse(rows);
    res.header('Content-Type', 'text/csv');
    res.attachment('ldps_questionnaires.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;