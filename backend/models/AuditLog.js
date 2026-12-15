const mongoose = require('mongoose');

const auditSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: String,
  collectionName: String,
  docId: mongoose.Schema.Types.ObjectId,
  before: Object,
  after: Object,
  at: { type: Date, default: Date.now },
});

module.exports = mongoose.model('AuditLog', auditSchema);