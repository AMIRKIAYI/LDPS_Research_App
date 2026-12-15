// backend/routes/learners.js
const express = require('express');
const Learner = require('../models/Learner');
const Stream = require('../models/Stream');
const School = require('../models/School');
const { auth, requireRole } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');

const router = express.Router();

// GET /api/learners?streamId=...&schoolId=...
router.get('/', auth, async (req, res) => {
  try {
    const filter = { active: true };
    if (req.query.streamId) filter.stream = req.query.streamId;
    if (req.query.schoolId) filter.school = req.query.schoolId;

    // Teachers/headteachers: only own school
    if (req.user.role === 'TEACHER' || req.user.role === 'HEADTEACHER') {
      filter.school = req.user.schoolId;
    }

    const learners = await Learner.find(filter).sort({ studyId: 1 });
    res.json(learners);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/learners/bulk-import  (RESEARCHER only)
router.post('/bulk-import', auth, requireRole('RESEARCHER'), async (req, res) => {
  try {
    const { rows } = req.body;
    if (!Array.isArray(rows) || !rows.length) {
      return res.status(400).json({ error: 'rows must be a non-empty array' });
    }

    // Pre-load streams and schools for lookup
    const streamCodes = [...new Set(rows.map(r => r.stream_code).filter(Boolean))];
    const streams = await Stream.find({ streamCode: { $in: streamCodes } });
    const streamByCode = Object.fromEntries(streams.map(s => [s.streamCode, s]));

    const results = { created: 0, updated: 0, skipped: 0, errors: [] };

    for (const row of rows) {
      try {
        // Validate required fields
        if (!row.study_id) throw new Error('study_id required');
        if (!row.stream_code) throw new Error('stream_code required');
        if (!row.grade || ![7, 8, 9].includes(Number(row.grade))) {
          throw new Error('grade must be 7, 8, or 9');
        }
        if (!row.gender || !['F', 'M'].includes(row.gender)) {
          throw new Error('gender must be F or M');
        }

        const stream = streamByCode[row.stream_code];
        if (!stream) throw new Error(`stream_code ${row.stream_code} not found`);
        if (stream.grade !== Number(row.grade)) {
          throw new Error(`grade ${row.grade} does not match stream grade ${stream.grade}`);
        }

        const doc = {
          studyId: row.study_id,
          stream: stream._id,
          school: stream.school,
          grade: Number(row.grade),
          gender: row.gender,
          priorTermAttendanceRate: row.prior_attendance != null ? Number(row.prior_attendance) : undefined,
          priorTermAssessmentContinuity: row.prior_assessment != null ? Number(row.prior_assessment) : undefined,
          active: row.active !== 'false' && row.active !== false,
        };

        const existing = await Learner.findOne({ studyId: row.study_id });
        if (existing) {
          await Learner.updateOne({ _id: existing._id }, { $set: doc });
          results.updated++;
        } else {
          await Learner.create(doc);
          results.created++;
        }
      } catch (e) {
        results.skipped++;
        results.errors.push({ study_id: row.study_id, error: e.message });
      }
    }

    await logAudit({
      user: req.user,
      action: 'LEARNERS_BULK_IMPORT',
      collection: 'Learner',
      after: results,
    });

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/learners  (RESEARCHER only) — add one manually
router.post('/', auth, requireRole('RESEARCHER'), async (req, res) => {
  try {
    const { studyId, streamId, gender, priorTermAttendanceRate, priorTermAssessmentContinuity } = req.body;
    if (!studyId || !streamId || !gender) {
      return res.status(400).json({ error: 'studyId, streamId, gender required' });
    }

    const stream = await Stream.findById(streamId);
    if (!stream) return res.status(400).json({ error: 'Stream not found' });

    // uniqueness check on studyId is enforced by schema
    const doc = await Learner.create({
      studyId,
      stream: stream._id,
      school: stream.school,
      grade: stream.grade,
      gender,
      priorTermAttendanceRate,
      priorTermAssessmentContinuity,
      active: true,
    });
    await logAudit({ user: req.user, action: 'LEARNER_ADD', collection: 'Learner', docId: doc._id });
    res.json(doc);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: 'A learner with this Study ID already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/learners/:id  (RESEARCHER only) — edit one
router.patch('/:id', auth, requireRole('RESEARCHER'), async (req, res) => {
  try {
    const allowed = [
      'gender', 'priorTermAttendanceRate', 'priorTermAssessmentContinuity', 'active',
    ];
    const update = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) update[k] = req.body[k];
    }
    const doc = await Learner.findByIdAndUpdate(req.params.id, { $set: update }, { new: true });
    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;