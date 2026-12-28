import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { notifyUsers } from '../utils/notifier.js';
import { logActivity } from '../utils/activityLogger.js';

export async function getMyNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    res.json({ notification });
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany(
      { userId: req.user._id, isRead: false },
      { isRead: true }
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
}

export async function sendAnnouncement(req, res, next) {
  try {
    const { title, message, targetRole = 'parent', type = 'announcement' } = req.body;
    if (!title || !message) {
      return res.status(400).json({ message: 'Title and message are required' });
    }

    const userFilter = { isActive: true };
    if (targetRole !== 'all') {
      userFilter.role = targetRole;
    }

    const users = await User.find(userFilter).select('_id');
    const userIds = users.map((u) => u._id);

    await notifyUsers(userIds, { title: title.trim(), message: message.trim(), type });

    await logActivity({
      userId: req.user._id,
      action: 'SEND_ANNOUNCEMENT',
      entityType: 'Notification',
      description: `Sent announcement "${title}" to ${userIds.length} ${targetRole} user(s)`,
    });

    res.status(201).json({
      recipientCount: userIds.length,
      message: `Notification sent to ${userIds.length} user(s)`,
    });
  } catch (err) {
    next(err);
  }
}
