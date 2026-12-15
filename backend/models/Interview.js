const mongoose = require('mongoose');

const interviewSectionSchema = new mongoose.Schema({
  section: { type: String, enum: ['OPENING', 'DELIVERY', 'BARRIERS', 'DIFFERENCE', 'SUSTAINABILITY'] },
  questionNo: Number,
  questionText: String,
  response: String,
  recordsSighted: String,
}, { _id: false });

const interviewSchema = new mongoose.Schema({
  school: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true },
  background: {
    headteacherStudyId: String,
    schoolStudyId: String,
    studyArm: { type: String, enum: ['LDPS', 'ROUTINE'] },
    gender: String,
    highestQualification: String,
    totalTeachingExperience: String,
    yearsAsHeadteacher: String,
    numberOfStreams: Number,
  },
  details: {
    interviewerId: String,
    date: Date,
    startTime: String,
    endTime: String,
    mode: String,
    language: String,
    consent: String,
    audioRecording: String,
  },
  sections: [interviewSectionSchema],
  researcherNotes: String,
  transcript: String,
  summary: String,
  memberChecked: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Interview', interviewSchema);