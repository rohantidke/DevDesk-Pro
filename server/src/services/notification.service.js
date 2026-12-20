import { Notification } from '../models/notification.model.js';
import { User } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';

const NOTIFICATION_PREF_MAP = Object.freeze({
  incident_assigned: 'incidentAssigned',
  status_changed: 'statusChanged',
  priority_changed: 'priorityChanged',
  comment_added: 'commentAdded',
  sla_warning: 'slaAlerts',
  sla_breached: 'slaAlerts',
});

const isNotificationAllowed = async (recipient, type) => {
  const prefKey = NOTIFICATION_PREF_MAP[type];
  if (!prefKey) return true;

  try {
    const queryOrDoc = User.findById(recipient);
    const selected =
      typeof queryOrDoc?.select === 'function' ? queryOrDoc.select('preferences') : queryOrDoc;
    const recipientUser =
      typeof selected?.lean === 'function' ? await selected.lean() : await selected;
    return recipientUser?.preferences?.notifications?.[prefKey] !== false;
  } catch {
    return true;
  }
};

const extractRefId = (ref) => {
  if (!ref) return null;
  if (typeof ref === 'object' && ref._id) return String(ref._id);
  return String(ref);
};

/**
 * Safely persist an in-app notification without breaking primary workflows
 * if notification creation fails transiently. Respects recipient notification preferences.
 */
export const createNotification = async ({
  recipient,
  incident = null,
  type,
  title,
  message,
}) => {
  if (!recipient) return null;

  const allowed = await isNotificationAllowed(recipient, type);
  if (!allowed) return null;

  try {
    return await Notification.create({
      recipient,
      incident,
      type,
      title,
      message,
    });
  } catch (error) {
    console.error(`Notification creation skipped: ${error.message}`);
    return null;
  }
};

/**
 * Notify incident stakeholders (reporter and/or assigned engineer), excluding the actor
 * and skipping the reporter on internal notes.
 */
export const notifyIncidentStakeholders = async ({
  incident,
  actorId,
  type,
  title,
  message,
  includeReporter = true,
  includeEngineer = true,
}) => {
  const actorStr = actorId ? String(actorId) : null;
  const recipients = new Set();

  if (includeReporter) {
    const reporterId = extractRefId(incident.reporter);
    if (reporterId && reporterId !== actorStr) {
      recipients.add(reporterId);
    }
  }

  if (includeEngineer) {
    const engineerId = extractRefId(incident.assignedEngineer);
    if (engineerId && engineerId !== actorStr) {
      recipients.add(engineerId);
    }
  }

  if (recipients.size === 0) {
    return [];
  }

  return Promise.all(
    Array.from(recipients).map((recipient) =>
      createNotification({
        recipient,
        incident: incident._id,
        type,
        title,
        message,
      }),
    ),
  );
};

export const listNotifications = async (userId, { unreadOnly = false, page = 1, limit = 20 }) => {
  const filter = { recipient: userId };
  if (unreadOnly) {
    filter.isRead = false;
  }

  const skip = (page - 1) * limit;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('incident', 'incidentId title status priority'),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  return {
    notifications: notifications.map((n) => (typeof n.toJSON === 'function' ? n.toJSON() : n)),
    unreadCount,
    pagination: {
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      limit,
    },
  };
};

export const getUnreadNotificationCount = async (userId) => {
  const unreadCount = await Notification.countDocuments({ recipient: userId, isRead: false });
  return { unreadCount };
};

export const markNotificationAsRead = async (notificationId, userId) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { isRead: true, readAt: new Date() },
    { new: true },
  );

  if (!notification) {
    throw ApiError.notFound('Notification not found.');
  }

  return typeof notification.toJSON === 'function' ? notification.toJSON() : notification;
};

export const markAllNotificationsAsRead = async (userId) => {
  const result = await Notification.updateMany(
    { recipient: userId, isRead: false },
    { isRead: true, readAt: new Date() },
  );

  return { modifiedCount: result?.modifiedCount || 0 };
};
