import api from './api.js';

export const slaService = {
  list: async () => {
    const { data } = await api.get('/sla');
    return data.data.policies;
  },
  upsert: async (priority, payload) => {
    const { data } = await api.put(`/sla/${priority}`, payload);
    return data.data.policy;
  },
};
