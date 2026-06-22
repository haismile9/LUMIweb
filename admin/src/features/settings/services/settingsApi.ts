import api from '@/lib/axios';

export const settingsAPI = {
  getAll: async () => {
    const response = await api.get<any>('/settings');
    return response.data;
  },

  getByKey: async (key: string) => {
    const response = await api.get<any>(`/settings/${key}`);
    return response.data;
  },

  create: async (data: {
    key: string;
    value: string;
    type: 'string' | 'number' | 'boolean' | 'json';
    description?: string;
  }) => {
    const response = await api.post<any>('/settings', data);
    return response.data;
  },

  update: async (key: string, data: { value: string; description?: string }) => {
    const response = await api.put<any>(`/settings/${key}`, data);
    return response.data;
  },

  bulkUpdate: async (updates: { key: string; value: string }[]) => {
    const response = await api.put<any>('/settings/bulk', { updates });
    return response.data;
  },

  delete: async (key: string) => {
    const response = await api.delete<any>(`/settings/${key}`);
    return response.data;
  },
};
