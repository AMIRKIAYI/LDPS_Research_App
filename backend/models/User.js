const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  name: { type: String, required: true },
  role: { type: String, enum: ['RESEARCHER', 'HEADTEACHER', 'TEACHER', 'COUNTY_OFFICER'], required: true },
  school: { type: mongoose.Schema.Types.ObjectId, ref: 'School' },
  teacherRole: { type: String, enum: ['CLASS_TEACHER', 'LEARNING_AREA_TEACHER', 'OTHER'] },
  active: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);