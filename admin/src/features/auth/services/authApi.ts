import api from '@/lib/axios';

export const authAPI = {
  login: async (data: { email: string; password: string }) => {
    const response = await api.post<any>('/auth/admin/login', data);
    return response.data;
  },
  logout: async () => {
    const response = await api.post<any>('/auth/admin/logout');
    return response.data;
  },
  getMe: async () => {
    const response = await api.get<any>('/users/me');
    return response.data;
  },
};
