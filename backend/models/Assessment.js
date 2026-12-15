const mongoose = require('mongoose');

const assessmentSchema = new mongoose.Schema({
  learner: { type: mongoose.Schema.Types.ObjectId, ref: 'Learner', required: true },
  stream: { type: mongoose.Schema.Types.ObjectId, ref: 'Stream' },
  school: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true },
  learningArea: { type: String, enum: ['English', 'Mathematics', 'Integrated Science'], required: true },
  block: { type: Number, enum: [1, 2, 3], required: true },
  taskCode: { type: String, required: true },
  code: { type: String, enum: ['S', 'L', 'N', 'W', 'X'], required: true },
  notes: String,
  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedByHead: { type: Boolean, default: false },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: Date,
  verifiedSignature: String,
}, { timestamps: true });

assessmentSchema.index({ learner: 1, learningArea: 1, block: 1, taskCode: 1 }, { unique: true });
assessmentSchema.index({ school: 1, block: 1, learningArea: 1 });

module.exports = mongoose.model('Assessment', assessmentSchema);