const mongoose = require('mongoose');

const routineSchema = new mongoose.Schema({
  school: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true },
  headteacherStudyId: String,
  week: { type: Number, min: 1, max: 12, required: true },
  weekStartDate: Date,
  weekEndDate: Date,
  schoolDaysOpen: { type: Number, min: 0, max: 5 },
  sectionB: {
    attendanceReview: String,
    absentFollowUp: String,
    learnersFollowedUp: Number,
    missedTasksReviewed: String,
    catchUpArrangements: String,
    familiesContacted: Number,
    contactModes: [String],
    contactPurpose: String,
    recognitionGiven: String,
    recordsSeen: { type: Map, of: String },
  },
  ldpsLikePractices: {
    fixedAlertRule: Boolean,
    namedStaffAssignment: Boolean,
    structuredCheckIns: Boolean,
    problemSolvingMeetings: Boolean,
  },
  ldpsLikeCount: { type: Number, min: 0, max: 4, default: 0 },
  disruptions: [String],
  disruptionOther: String,
  otherPractice: String,
  signature: String,
  completedAt: Date,
  researcherReceivedAt: Date,
  researcherEnteredBy: String,
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

routineSchema.index({ school: 1, week: 1 }, { unique: true });
routineSchema.pre('save', function (next) {
  const f = this.ldpsLikePractices || {};
  this.ldpsLikeCount = [f.fixedAlertRule, f.namedStaffAssignment, f.structuredCheckIns, f.problemSolvingMeetings]
    .filter(Boolean).length;
  next();
});

module.exports = mongoose.model('RoutinePractice', routineSchema);