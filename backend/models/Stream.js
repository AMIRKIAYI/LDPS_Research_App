const mongoose = require('mongoose');

const streamSchema = new mongoose.Schema({
  streamCode: { type: String, required: true, unique: true },
  school: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true },
  grade: { type: Number, enum: [7, 8, 9], required: true },
  classTeacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Stream', streamSchema);