const mongoose = require('mongoose');

const fidelityItemSchema = new mongoose.Schema({
  itemNo: { type: String, required: true }, // '1.1' .. '4.5'
  component: { type: String, enum: ['HUDDLE', 'PARENT', 'CHECKIN', 'RECOG'], required: true },
  code: { type: String, enum: ['F', 'P', 'N', 'NA'], required: true },
  rating: { type: Number, enum: [0, 1, 2, null], default: null },
  notApplicable: { type: Boolean, default: false },
  evidenceRecord: { type: String, default: '' },
  notes: { type: String, default: '' },
}, { _id: false });

const fidelitySchema = new mongoose.Schema({
  school: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true },
  headteacherStudyId: { type: String, required: true },
  week: { type: Number, min: 1, max: 12, required: true },
  weekStartDate: Date,
  weekEndDate: Date,
  schoolDaysOpen: { type: Number, min: 0, max: 5 },
  schoolClosedAllWeek: { type: Boolean, default: false },
  items: [fidelityItemSchema],
  weeklyScorePct: Number,
  fidelityBand: String,
  learnersFlagged: { type: Number, default: 0 },
  disruptions: [String],
  disruptionOther: String,
  mainBarrier: String,
  signature: String,
  completedAt: Date,
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  submittedAt: { type: Date, default: Date.now },
  auditedByResearcher: { type: Boolean, default: false },
  auditAgreementPct: Number,
}, { timestamps: true });

fidelitySchema.index({ school: 1, week: 1 }, { unique: true });

module.exports = mongoose.model('Fidelity', fidelitySchema);