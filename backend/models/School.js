const mongoose = require('mongoose');

const schoolSchema = new mongoose.Schema({
  schoolCode: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  condition: { type: String, enum: ['LDPS', 'ROUTINE'], required: true },
  pairId: String,
  enrollmentG79: { type: Number, default: 0 },
  teachersG79: { type: Number, default: 0 },
  pupilTeacherRatio: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('School', schoolSchema);