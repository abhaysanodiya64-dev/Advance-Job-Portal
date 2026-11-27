const ActivityLog = require('../models/ActivityLog');

const logActivity = async ({
  actor = null,
  actorRole = 'system',
  action,
  entityType = '',
  entityId = '',
  description,
  ipAddress = '',
  metadata = {},
}) => {
  try {
    await ActivityLog.create({
      actor,
      actorRole,
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      description,
      ipAddress,
      metadata,
    });
  } catch (err) {
    console.error('ActivityLog error:', err.message);
  }
};

module.exports = { logActivity };
