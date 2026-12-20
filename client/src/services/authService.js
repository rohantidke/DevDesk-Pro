import api from './api.js';

export const authService = {
  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data.data;
  },
  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return data.data;
  },
  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data.data.user;
  },
  logout: async () => {
    const { data } = await api.post('/auth/logout');
    return data;
  },
};
