import api from '@/lib/axios';

export const categoriesAPI = {
  getAll: async (params?: {
    includeHidden?: boolean;
    flat?: boolean;
  }) => {
    const response = await api.get<any>('/categories', { params });
    return response.data;
  },
  
  getById: async (id: string) => {
    const response = await api.get<any>(`/categories/id/${id}`);
    return response.data;
  },
  
  create: async (data: {
    name: string;
    slug: string;
    description?: string;
    parentId?: string;
    image?: string;
    isVisible?: boolean;
    position?: number;
    seo?: { title?: string; description?: string };
  }) => {
    const response = await api.post<any>('/categories', data);
    return response.data;
  },
  
  update: async (id: string, data: any) => {
    const response = await api.put<any>(`/categories/${id}`, data);
    return response.data;
  },
  
  delete: async (id: string, moveProductsTo?: string) => {
    const response = await api.delete<any>(`/categories/${id}`, { 
      params: moveProductsTo ? { moveProductsTo } : undefined 
    });
    return response.data;
  },

  reorder: async (categories: { id: string; position: number }[]) => {
    const response = await api.put<any>('/categories/reorder', { categories });
    return response.data;
  },
};
