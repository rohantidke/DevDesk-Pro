import api from './api.js';

export const incidentService = {
  list: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined),
    );
    const { data } = await api.get('/incidents', { params: cleanParams });
    return {
      incidents: data.data.incidents,
      pagination: data.meta?.pagination,
    };
  },
  getById: async (id) => {
    const { data } = await api.get(`/incidents/${id}`);
    return data.data.incident;
  },
  create: async (payload) => {
    const { data } = await api.post('/incidents', payload);
    return data.data.incident;
  },
  update: async (id, payload) => {
    const { data } = await api.patch(`/incidents/${id}`, payload);
    return data.data.incident;
  },
  assign: async (id, engineerId) => {
    const { data } = await api.patch(`/incidents/${id}/assign`, { engineerId });
    return data.data.incident;
  },
  updatePriority: async (id, priority) => {
    const { data } = await api.patch(`/incidents/${id}/priority`, { priority });
    return data.data.incident;
  },
  updateStatus: async (id, payload) => {
    const { data } = await api.patch(`/incidents/${id}/status`, payload);
    return data.data.incident;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/incidents/${id}`);
    return data.data;
  },
  listComments: async (incidentId) => {
    const { data } = await api.get(`/incidents/${incidentId}/comments`);
    return data.data.comments;
  },
  addComment: async (incidentId, payload) => {
    const { data } = await api.post(`/incidents/${incidentId}/comments`, payload);
    return data.data.comment;
  },
  updateComment: async (commentId, content) => {
    const { data } = await api.patch(`/comments/${commentId}`, { content });
    return data.data.comment;
  },
  deleteComment: async (commentId) => {
    const { data } = await api.delete(`/comments/${commentId}`);
    return data.data;
  },
  listActivity: async (incidentId, order = 'desc') => {
    const { data } = await api.get(`/incidents/${incidentId}/activity`, { params: { order } });
    return data.data.activity;
  },
};
