const express = require('express');
const School = require('../models/School');
const Learner = require('../models/Learner');
const Attendance = require('../models/Attendance');
const Assessment = require('../models/Assessment');
const Fidelity = require('../models/Fidelity');
const RoutinePractice = require('../models/RoutinePractice');
const { auth } = require('../middleware/auth');
const { summarizeWeek, summarizeBlock } = require('../utils/scoring');

const router = express.Router();

// GET /api/analysis/did-summary
router.get('/did-summary', auth, async (req, res) => {
  try {
    const schools = await School.find({ active: true }).sort({ schoolCode: 1 });
    const out = [];
    for (const s of schools) {
      const learners = await Learner.find({ school: s._id, active: true });
      let attSum = 0, asmSum = 0, n = 0;
      for (const l of learners) {
        const att = await Attendance.find({ learner: l._id });
        const asm = await Assessment.find({ learner: l._id });
        const attCodes = att.map(a => a.code);
        const asmCodes = asm.map(a => a.code);
        const sAtt = summarizeWeek(attCodes);
        const sAsm = summarizeBlock(asmCodes);
        if (sAtt.attendanceRate != null) {
          attSum += sAtt.attendanceRate;
          asmSum += sAsm.continuityRate ?? 0;
          n++;
        }
      }
      out.push({
        schoolCode: s.schoolCode,
        condition: s.condition,
        n,
        meanAttendance: n ? +(attSum / n).toFixed(1) : null,
        meanAssessmentContinuity: n ? +(asmSum / n).toFixed(1) : null,
        priorTermAttendance: s.enrollmentG79, // placeholder; replace with real prior-term avg
      });
    }
    res.json(out);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analysis/fidelity-summary
router.get('/fidelity-summary', auth, async (req, res) => {
  try {
    const schools = await School.find({ condition: 'LDPS', active: true }).sort({ schoolCode: 1 });
    const out = [];
    for (const s of schools) {
      const fids = await Fidelity.find({ school: s._id }).sort({ week: 1 });
      const valid = fids.map(f => f.weeklyScorePct).filter(v => v != null);
      const index = valid.length ? +(valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(1) : null;
      out.push({
        schoolCode: s.schoolCode,
        weeksSubmitted: fids.length,
        fidelityIndex: index,
        weeklyScores: fids.map(f => ({ week: f.week, pct: f.weeklyScorePct, band: f.fidelityBand })),
      });
    }
    res.json(out);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/analysis/contamination-summary
router.get('/contamination-summary', auth, async (req, res) => {
  try {
    const schools = await School.find({ condition: 'ROUTINE', active: true }).sort({ schoolCode: 1 });
    const out = [];
    for (const s of schools) {
      const rps = await RoutinePractice.find({ school: s._id }).sort({ week: 1 });
      const total = rps.reduce((a, r) => a + (r.ldpsLikeCount || 0), 0);
      out.push({
        schoolCode: s.schoolCode,
        weeksSubmitted: rps.length,
        totalContaminationEvents: total,
        weeklyCounts: rps.map(r => ({ week: r.week, count: r.ldpsLikeCount })),
      });
    }
    res.json(out);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;