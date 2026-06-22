import api from '@/lib/axios';

export const usersAPI = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
  }) => {
    const response = await api.get<any>('/users', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get<any>(`/users/${id}`);
    return response.data;
  },

  create: async (data: any) => {
    const response = await api.post<any>('/users', data);
    return response.data;
  },

  update: async (id: string, data: any) => {
    const response = await api.put<any>(`/users/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete<any>(`/users/${id}`);
    return response.data;
  },
};
