const express = require('express');
const School = require('../models/School');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    let filter = { active: true };
    if (req.user.role === 'HEADTEACHER' || req.user.role === 'TEACHER') {
      if (!req.user.schoolId) return res.json([]);
      filter._id = req.user.schoolId;
    }
    const schools = await School.find(filter).sort({ schoolCode: 1 });
    res.json(schools);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    if ((req.user.role === 'HEADTEACHER' || req.user.role === 'TEACHER') &&
        String(req.user.schoolId) !== String(req.params.id)) {
      return res.status(403).json({ error: 'You can only view your own school' });
    }
    const school = await School.findById(req.params.id);
    if (!school) return res.status(404).json({ error: 'Not found' });
    res.json(school);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;