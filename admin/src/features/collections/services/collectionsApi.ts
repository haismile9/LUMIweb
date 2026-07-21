import api from '@/lib/axios';

export interface Collection {
  id: string;
  title: string;
  handle: string;
  description?: string;
  imageUrl?: string;
  imageAlt?: string;
  seoTitle?: string;
  seoDescription?: string;
  isVisible: boolean;
  isFeatured: boolean;
  position: number;
  productCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CollectionsResponse {
  data: Collection[];
}
export const collectionsAPI = {
  getAll: async (params?: {
    isFeatured?: boolean;
    isVisible?: boolean;
  }): Promise<CollectionsResponse> => {
    const response = await api.get<CollectionsResponse>('/collections', { params });
    return response.data;
  },

  getById: async (id: string): Promise<Collection> => {
    const response = await api.get<Collection>(`/collections/id/${id}`);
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
  }): Promise<Collection> => {
    const response = await api.post<Collection>('/collections', data);
    return response.data;
  },

  update: async (id: string, data: Partial<Collection>): Promise<Collection> => {
    const response = await api.put<Collection>(`/collections/${id}`, data);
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
