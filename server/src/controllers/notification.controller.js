import {
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notification.service.js';
import { sendResponse } from '../utils/apiResponse.js';

export const list = async (req, res) => {
  const result = await listNotifications(req.user._id, req.validatedQuery);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Notifications fetched successfully.',
    data: {
      notifications: result.notifications,
      unreadCount: result.unreadCount,
    },
    meta: { pagination: result.pagination },
  });
};

export const unreadCount = async (req, res) => {
  const result = await getUnreadNotificationCount(req.user._id);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Unread count fetched successfully.',
    data: result,
  });
};

export const markRead = async (req, res) => {
  const notification = await markNotificationAsRead(req.validatedParams.id, req.user._id);

  return sendResponse(res, {
    statusCode: 200,
    message: 'Notification marked as read.',
    data: { notification },
  });
};

export const markAllRead = async (req, res) => {
  const result = await markAllNotificationsAsRead(req.user._id);

  return sendResponse(res, {
    statusCode: 200,
    message: 'All notifications marked as read.',
    data: result,
  });
};
