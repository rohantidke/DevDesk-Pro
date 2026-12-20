import api from './api.js';

export const notificationService = {
  list: async (params = {}) => {
    const { data } = await api.get('/notifications', { params });
    return {
      notifications: data.data.notifications,
      unreadCount: data.data.unreadCount,
      pagination: data.meta?.pagination,
    };
  },
  getUnreadCount: async () => {
    const { data } = await api.get('/notifications/unread-count');
    return data.data.unreadCount;
  },
  markAsRead: async (id) => {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data.data.notification;
  },
  markAllAsRead: async () => {
    const { data } = await api.patch('/notifications/read-all');
    return data.data;
  },
};
