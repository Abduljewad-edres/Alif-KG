import Notification from '../models/Notification.js';

export async function createNotification({ userId, title, message, type = 'system' }) {
  try {
    if (!userId) return null;
    return await Notification.create({
      userId,
      title,
      message,
      type,
    });
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
}

export async function notifyUsers(userIds, payload) {
  const uniqueIds = [...new Set(userIds.filter(Boolean).map(String))];
  return Promise.all(uniqueIds.map((userId) => createNotification({ ...payload, userId })));
}
