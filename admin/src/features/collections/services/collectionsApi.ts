import api from '@/lib/axios';

export const collectionsAPI = {
  getAll: async (params?: {
    isFeatured?: boolean;
    isVisible?: boolean;
  }) => {
    const response = await api.get<any>('/collections', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get<any>(`/collections/id/${id}`);
    return response.data;
  },

  create: async (data: {
    title: string;
    handle: string;
    description?: string;
    imageUrl?: string;
    isFeatured?: boolean;
    isVisible?: boolean;
    sortOrder?: string;
    seo?: { title?: string; description?: string };
  }) => {
    const response = await api.post<any>('/collections', data);
    return response.data;
  },

  update: async (id: string, data: any) => {
    const response = await api.put<any>(`/collections/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete<any>(`/collections/${id}`);
    return response.data;
  },

  addProducts: async (id: string, productIds: string[]) => {
    const response = await api.post<any>(`/collections/${id}/products`, { productIds });
    return response.data;
  },

  removeProducts: async (id: string, productIds: string[]) => {
    // Axios delete with body
    const response = await api.delete<any>(`/collections/${id}/products`, { data: { productIds } });
    return response.data;
  },
};
