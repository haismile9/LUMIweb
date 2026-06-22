import api from '@/lib/axios';

export const productsAPI = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    categoryId?: string;
    sort?: string;
    status?: string;
  }) => {
    const response = await api.get<any>('/products', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get<any>(`/products/admin/id/${id}`);
    return response.data;
  },

  create: async (data: any) => {
    const response = await api.post<any>('/products', data);
    return response.data;
  },

  update: async (id: string, data: any) => {
    const response = await api.put<any>(`/products/${id}`, data);
    return response.data;
  },

  updateVariants: async (productId: string, variants: any[]) => {
    const response = await api.put<any>(`/products/${productId}/variants`, { variants });
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete<any>(`/products/${id}`);
    return response.data;
  },

  hardDelete: async (id: string) => {
    const response = await api.delete<any>(`/products/${id}`, { params: { permanent: true } });
    return response.data;
  },

  restore: async (id: string) => {
    const response = await api.put<any>(`/products/${id}/restore`);
    return response.data;
  },
};
