import api from './api.js';

export const userService = {
  list: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined),
    );
    const { data } = await api.get('/users', { params: cleanParams });
    return {
      users: data.data.users,
      pagination: data.meta?.pagination,
    };
  },
  listEngineers: async () => {
    const { data } = await api.get('/users/engineers');
    return data.data.engineers;
  },
  create: async (payload) => {
    const { data } = await api.post('/users', payload);
    return data.data.user;
  },
  update: async (id, payload) => {
    const { data } = await api.patch(`/users/${id}`, payload);
    return data.data.user;
  },
  updateProfile: async (payload) => {
    const { data } = await api.patch('/users/me', payload);
    return data.data.user;
  },
  changePassword: async (payload) => {
    const { data } = await api.patch('/users/me/password', payload);
    return data;
  },
};
