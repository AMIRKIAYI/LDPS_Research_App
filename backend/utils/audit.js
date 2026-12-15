const AuditLog = require('../models/AuditLog');

async function logAudit({ user, action, collection, docId, before, after }) {
  try {
    await AuditLog.create({
      user: user?.id,
      action,
      collectionName: collection,
      docId,
      before,
      after,
    });
  } catch (err) {
    console.error('[audit] failed:', err.message);
  }
}

module.exports = { logAudit };