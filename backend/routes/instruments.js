const express = require('express');
const Attendance = require('../models/Attendance');
const Assessment = require('../models/Assessment');
const Fidelity = require('../models/Fidelity');
const RoutinePractice = require('../models/RoutinePractice');
const Questionnaire = require('../models/Questionnaire');
const Interview = require('../models/Interview');
const Learner = require('../models/Learner');
const Stream = require('../models/Stream');
const { auth, requireRole } = require('../middleware/auth');
const { scoreFidelityWeek, fidelityBand, scoreQuestionnaire } = require('../utils/scoring');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// ===== Instrument A — Attendance =====

router.post('/attendance/bulk', auth, requireRole('TEACHER', 'HEADTEACHER', 'RESEARCHER'), async (req, res) => {
  try {
    const { streamId, schoolId, week, records } = req.body;
    if (!records || !records.length) return res.status(400).json({ error: 'No records' });

    // Ownership: teachers/headteachers only for their own school
    if (req.user.role !== 'RESEARCHER' && String(req.user.schoolId) !== String(schoolId)) {
      return res.status(403).json({ error: 'You can only submit for your own school' });
    }

    const ops = records.map(r => ({
      updateOne: {
        filter: { learner: r.learnerId, date: new Date(r.date) },
        update: {
          $set: {
            code: r.code, stream: streamId, school: schoolId,
            week, notes: r.notes || '',
            enteredBy: req.user.id, verifiedByHead: false,
          },
        },
        upsert: true,
      },
    }));
    const result = await Attendance.bulkWrite(ops);
    await logAudit({ user: req.user, action: 'ATTENDANCE_BULK', collection: 'Attendance', after: { count: ops.length } });
    res.json({ ok: true, count: ops.length, modified: result.modifiedCount, upserted: result.upsertedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/attendance/verify', auth, requireRole('HEADTEACHER', 'RESEARCHER'), async (req, res) => {
  try {
    const { schoolId, week, signature } = req.body;

    if (req.user.role === 'HEADTEACHER' && String(req.user.schoolId) !== String(schoolId)) {
      return res.status(403).json({ error: 'Headteachers can only verify their own school' });
    }

    const result = await Attendance.updateMany(
      { school: schoolId, week, verifiedByHead: false },
      {
        $set: {
          verifiedByHead: true,
          verifiedBy: req.user.id,
          verifiedAt: new Date(),
          verifiedSignature: signature || req.user.email,
        },
      }
    );

    await logAudit({
      user: req.user, action: 'ATTENDANCE_VERIFY', collection: 'Attendance',
      after: { schoolId, week, modified: result.modifiedCount },
    });

    res.json({ ok: true, modified: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/attendance/status', auth, requireRole('HEADTEACHER', 'RESEARCHER', 'TEACHER'), async (req, res) => {
  try {
    const { schoolId, week } = req.query;
    if (!schoolId || !week) return res.status(400).json({ error: 'schoolId and week required' });

    if (req.user.role !== 'RESEARCHER' && String(req.user.schoolId) !== String(schoolId)) {
      return res.status(403).json({ error: 'You can only view your own school' });
    }

    const total = await Attendance.countDocuments({ school: schoolId, week: Number(week) });
    const verified = await Attendance.countDocuments({ school: schoolId, week: Number(week), verifiedByHead: true });
    const streamIds = await Attendance.distinct('stream', { school: schoolId, week: Number(week) });

    const perStream = await Promise.all(streamIds.map(async (streamId) => {
      const t = await Attendance.countDocuments({ school: schoolId, week: Number(week), stream: streamId });
      const v = await Attendance.countDocuments({ school: schoolId, week: Number(week), stream: streamId, verifiedByHead: true });
      const st = await Stream.findById(streamId).select('streamCode');
      return {
        streamId, streamCode: st?.streamCode ?? '?',
        total: t, verified: v,
        status: t === 0 ? 'empty' : v === t ? 'verified' : v === 0 ? 'draft' : 'partial',
      };
    }));

    res.json({
      schoolId, week: Number(week),
      total, verified,
      status: total === 0 ? 'empty' : verified === total ? 'verified' : verified === 0 ? 'draft' : 'partial',
      perStream,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== Instrument B — Assessment =====

router.post('/assessment/bulk', auth, requireRole('TEACHER', 'HEADTEACHER', 'RESEARCHER'), async (req, res) => {
  try {
    const { schoolId, records } = req.body;
    if (!records || !records.length) return res.status(400).json({ error: 'No records' });

    if (req.user.role !== 'RESEARCHER' && String(req.user.schoolId) !== String(schoolId)) {
      return res.status(403).json({ error: 'You can only submit for your own school' });
    }

    const learnerIds = [...new Set(records.map(r => r.learnerId))];
    const learners = await Learner.find({ _id: { $in: learnerIds } }).select('_id stream');
    const streamMap = Object.fromEntries(learners.map(l => [String(l._id), l.stream]));

    const ops = records.map(r => ({
      updateOne: {
        filter: { learner: r.learnerId, learningArea: r.learningArea, block: r.block, taskCode: r.taskCode },
        update: {
          $set: {
            code: r.code, school: schoolId, stream: streamMap[r.learnerId],
            notes: r.notes || '', enteredBy: req.user.id, verifiedByHead: false,
          },
        },
        upsert: true,
      },
    }));
    const result = await Assessment.bulkWrite(ops);
    await logAudit({ user: req.user, action: 'ASSESSMENT_BULK', collection: 'Assessment', after: { count: ops.length } });
    res.json({ ok: true, count: ops.length, modified: result.modifiedCount, upserted: result.upsertedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/assessment/verify', auth, requireRole('HEADTEACHER', 'RESEARCHER'), async (req, res) => {
  try {
    const { schoolId, block, learningArea, signature } = req.body;

    if (req.user.role === 'HEADTEACHER' && String(req.user.schoolId) !== String(schoolId)) {
      return res.status(403).json({ error: 'Headteachers can only verify their own school' });
    }

    const result = await Assessment.updateMany(
      { school: schoolId, block, learningArea, verifiedByHead: false },
      {
        $set: {
          verifiedByHead: true,
          verifiedBy: req.user.id,
          verifiedAt: new Date(),
          verifiedSignature: signature || req.user.email,
        },
      }
    );
    await logAudit({
      user: req.user, action: 'ASSESSMENT_VERIFY', collection: 'Assessment',
      after: { schoolId, block, learningArea, modified: result.modifiedCount },
    });
    res.json({ ok: true, modified: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/assessment/status', auth, requireRole('HEADTEACHER', 'RESEARCHER', 'TEACHER'), async (req, res) => {
  try {
    const { schoolId, block, learningArea } = req.query;
    if (!schoolId || !block || !learningArea) return res.status(400).json({ error: 'schoolId, block, learningArea required' });

    if (req.user.role !== 'RESEARCHER' && String(req.user.schoolId) !== String(schoolId)) {
      return res.status(403).json({ error: 'You can only view your own school' });
    }

    const total = await Assessment.countDocuments({ school: schoolId, block: Number(block), learningArea });
    const verified = await Assessment.countDocuments({ school: schoolId, block: Number(block), learningArea, verifiedByHead: true });
    const streamIds = await Assessment.distinct('stream', { school: schoolId, block: Number(block), learningArea });

    const perStream = await Promise.all(streamIds.map(async (streamId) => {
      const t = await Assessment.countDocuments({ school: schoolId, block: Number(block), learningArea, stream: streamId });
      const v = await Assessment.countDocuments({ school: schoolId, block: Number(block), learningArea, stream: streamId, verifiedByHead: true });
      const st = await Stream.findById(streamId).select('streamCode');
      return {
        streamId, streamCode: st?.streamCode ?? '?',
        total: t, verified: v,
        status: t === 0 ? 'empty' : v === t ? 'verified' : v === 0 ? 'draft' : 'partial',
      };
    }));

    res.json({
      schoolId, block: Number(block), learningArea,
      total, verified,
      status: total === 0 ? 'empty' : verified === total ? 'verified' : verified === 0 ? 'draft' : 'partial',
      perStream,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== Instrument C — Fidelity =====

router.post('/fidelity', auth, requireRole('HEADTEACHER', 'RESEARCHER'), async (req, res) => {
  try {
    const payload = req.body;
    if (req.user.role === 'HEADTEACHER' && String(req.user.schoolId) !== String(payload.schoolId)) {
      return res.status(403).json({ error: 'You can only submit for your own school' });
    }
    const items = payload.items || [];

    for (const it of items) {
      if (it.code === 'F' && !(it.evidenceRecord || '').trim()) {
        return res.status(400).json({ error: `Item ${it.itemNo}: F requires evidence record` });
      }
      if ((it.code === 'P' || it.code === 'N') && !(it.notes || '').trim()) {
        return res.status(400).json({ error: `Item ${it.itemNo}: ${it.code} requires a note` });
      }
    }

    const weeklyScorePct = scoreFidelityWeek(items);
    const band = fidelityBand(weeklyScorePct);

    const doc = await Fidelity.findOneAndUpdate(
      { school: payload.schoolId, week: payload.week },
      {
        $set: {
          school: payload.schoolId,
          headteacherStudyId: payload.headteacherStudyId,
          week: payload.week,
          weekStartDate: payload.weekStartDate ? new Date(payload.weekStartDate) : null,
          weekEndDate: payload.weekEndDate ? new Date(payload.weekEndDate) : null,
          schoolDaysOpen: payload.schoolDaysOpen,
          schoolClosedAllWeek: payload.schoolClosedAllWeek || false,
          items,
          weeklyScorePct,
          fidelityBand: band,
          learnersFlagged: payload.learnersFlagged ?? 0,
          disruptions: payload.disruptions || [],
          disruptionOther: payload.disruptionOther || '',
          mainBarrier: payload.mainBarrier || '',
          signature: payload.signature || '',
          completedAt: payload.completedAt ? new Date(payload.completedAt) : new Date(),
          submittedBy: req.user.id,
          submittedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );
    await logAudit({ user: req.user, action: 'FIDELITY_SUBMIT', collection: 'Fidelity', docId: doc._id });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== Instrument D — Questionnaire =====

router.post('/questionnaire', auth, requireRole('TEACHER', 'HEADTEACHER', 'RESEARCHER'), async (req, res) => {
  try {
    const payload = req.body;
    const responses = payload.responses || [];
    if (!responses.length) return res.status(400).json({ error: 'No responses' });

    const scores = scoreQuestionnaire(responses);

    const doc = await Questionnaire.findOneAndUpdate(
      { teacherStudyId: payload.teacherStudyId, timepoint: payload.timepoint },
      {
        $set: {
          teacher: req.user.id,
          school: payload.schoolId,
          teacherStudyId: payload.teacherStudyId,
          schoolStudyId: payload.schoolId,
          timepoint: payload.timepoint,
          background: payload.background || {},
          responses,
          scores,
          submittedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );
    await logAudit({ user: req.user, action: 'QUESTIONNAIRE_SUBMIT', collection: 'Questionnaire', docId: doc._id });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== Instrument E — Interview =====

router.post('/interview', auth, requireRole('RESEARCHER', 'HEADTEACHER'), async (req, res) => {
  try {
    const payload = req.body;
    if (req.user.role === 'HEADTEACHER' && String(req.user.schoolId) !== String(payload.schoolId)) {
      return res.status(403).json({ error: 'You can only submit for your own school' });
    }
    const doc = await Interview.create({
      school: payload.schoolId,
      background: payload.background || {},
      details: { ...payload.details, date: payload.details?.date ? new Date(payload.details.date) : null },
      sections: payload.sections || [],
      researcherNotes: payload.researcherNotes || '',
    });
    await logAudit({ user: req.user, action: 'INTERVIEW_SUBMIT', collection: 'Interview', docId: doc._id });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== Instrument F — Routine Practice =====

router.post('/routine-practice', auth, requireRole('HEADTEACHER', 'RESEARCHER'), async (req, res) => {
  try {
    const payload = req.body;
    if (req.user.role === 'HEADTEACHER' && String(req.user.schoolId) !== String(payload.schoolId)) {
      return res.status(403).json({ error: 'You can only submit for your own school' });
    }
    const doc = await RoutinePractice.findOneAndUpdate(
      { school: payload.schoolId, week: payload.week },
      {
        $set: {
          school: payload.schoolId,
          headteacherStudyId: payload.headteacherStudyId,
          week: payload.week,
          weekStartDate: payload.weekStartDate ? new Date(payload.weekStartDate) : null,
          weekEndDate: payload.weekEndDate ? new Date(payload.weekEndDate) : null,
          schoolDaysOpen: payload.schoolDaysOpen,
          sectionB: payload.sectionB || {},
          ldpsLikePractices: payload.ldpsLikePractices || {},
          disruptions: payload.disruptions || [],
          disruptionOther: payload.disruptionOther || '',
          otherPractice: payload.otherPractice || '',
          signature: payload.signature || '',
          completedAt: payload.completedAt ? new Date(payload.completedAt) : new Date(),
          submittedBy: req.user.id,
        },
      },
      { upsert: true, new: true }
    );
    await logAudit({ user: req.user, action: 'ROUTINE_SUBMIT', collection: 'RoutinePractice', docId: doc._id });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;