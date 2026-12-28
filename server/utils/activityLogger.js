import ActivityLog from '../models/ActivityLog.js';

export async function logActivity({ userId, action, entityType, entityId = null, description }) {
  try {
    if (!userId) return;
    await ActivityLog.create({
      userId,
      action,
      entityType,
      entityId,
      description,
    });
  } catch (err) {
    console.error('Activity log error:', err.message);
  }
}
