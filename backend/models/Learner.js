const mongoose = require('mongoose');

const learnerSchema = new mongoose.Schema({
  studyId: { type: String, required: true, unique: true },
  stream: { type: mongoose.Schema.Types.ObjectId, ref: 'Stream', required: true },
  school: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true },
  grade: { type: Number, enum: [7, 8, 9], required: true },
  gender: { type: String, enum: ['F', 'M'], required: true },
  priorTermAttendanceRate: Number,
  priorTermAssessmentContinuity: Number,
  baselineRisk: { type: String, enum: ['HIGH', 'NOT_HIGH'], default: 'NOT_HIGH' },
  active: { type: Boolean, default: true },
}, { timestamps: true });

learnerSchema.pre('save', function (next) {
  if (this.priorTermAttendanceRate != null && this.priorTermAssessmentContinuity != null) {
    this.baselineRisk =
      (this.priorTermAttendanceRate < 90 || this.priorTermAssessmentContinuity < 80)
        ? 'HIGH' : 'NOT_HIGH';
  }
  next();
});

module.exports = mongoose.model('Learner', learnerSchema);