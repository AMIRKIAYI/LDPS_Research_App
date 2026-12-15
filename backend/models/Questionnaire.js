const mongoose = require('mongoose');

const questionnaireSchema = new mongoose.Schema({
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  school: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true },
  teacherStudyId: { type: String, required: true },
  schoolStudyId: { type: String, required: true },
  timepoint: { type: String, enum: ['BASELINE', 'ENDLINE'], required: true },
  background: {
    administrationPoint: String,
    gradesTaught: [Number],
    mainRole: String,
    teachingExperience: String,
    gender: String,
  },
  responses: [{ itemNo: Number, value: Number, _id: false }],
  scores: {
    LEAD_ATT: { type: Number, default: null },
    LEAD_ASM: { type: Number, default: null },
    CLIMATE: { type: Number, default: null },
    PARENT: { type: Number, default: null },
    SCHOOL_CLIMATE: { type: Number, default: null },
  },
  submittedAt: { type: Date, default: Date.now },
}, { timestamps: true });

questionnaireSchema.index({ teacherStudyId: 1, timepoint: 1 }, { unique: true });

module.exports = mongoose.model('Questionnaire', questionnaireSchema);