import api from './api.js';

export const dashboardService = {
  get: async (filters = null) => {
    const rawParams =
      filters && typeof filters === 'object' ? filters : filters ? { days: filters } : {};
    const params = Object.fromEntries(
      Object.entries(rawParams).filter(
        ([, value]) => value !== '' && value !== null && value !== undefined,
      ),
    );
    const { data } = await api.get('/dashboard', { params });
    return data.data;
  },
};
