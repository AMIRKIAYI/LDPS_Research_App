const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  learner: { type: mongoose.Schema.Types.ObjectId, ref: 'Learner', required: true },
  stream: { type: mongoose.Schema.Types.ObjectId, ref: 'Stream', required: true },
  school: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true },
  date: { type: Date, required: true },
  code: { type: String, enum: ['P', 'L', 'A', 'E', 'S', 'T', 'C'], required: true },
  week: { type: Number, min: 1, max: 12, required: true },
  notes: String,
  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedByHead: { type: Boolean, default: false },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: Date,
  verifiedSignature: String,
}, { timestamps: true });

attendanceSchema.index({ learner: 1, date: 1 }, { unique: true });
attendanceSchema.index({ school: 1, week: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);