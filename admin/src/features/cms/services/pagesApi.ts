import api from '@/lib/axios';

export const pagesAPI = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }) => {
    const response = await api.get<any>('/pages', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get<any>(`/pages/${id}`);
    return response.data;
  },

  create: async (data: {
    title: string;
    handle: string;
    body: string;
    bodySummary?: string;
    status?: string;
    seoTitle?: string;
    seoDescription?: string;
  }) => {
    const response = await api.post<any>('/pages', data);
    return response.data;
  },

  update: async (id: string, data: any) => {
    const response = await api.put<any>(`/pages/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete<any>(`/pages/${id}`);
    return response.data;
  },

  publish: async (id: string) => {
    const response = await api.patch<any>(`/pages/${id}/publish`);
    return response.data;
  },

  unpublish: async (id: string) => {
    const response = await api.patch<any>(`/pages/${id}/unpublish`);
    return response.data;
  },
};
