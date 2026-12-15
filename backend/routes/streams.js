const express = require('express');
const Stream = require('../models/Stream');
const Learner = require('../models/Learner');
const { auth } = require('../middleware/auth');

const router = express.Router();

// GET /api/streams?schoolId=...
router.get('/', auth, async (req, res) => {
  try {
    const filter = {};
    if (req.query.schoolId) filter.school = req.query.schoolId;
    const streams = await Stream.find(filter).sort({ streamCode: 1 });
    res.json(streams);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/streams/:id/learners
router.get('/:id/learners', auth, async (req, res) => {
  try {
    const learners = await Learner.find({ stream: req.params.id, active: true }).sort({ studyId: 1 });
    res.json(learners);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;