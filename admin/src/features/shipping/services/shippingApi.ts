import api from '@/lib/axios';

export const shippingMethodsAPI = {
  getAll: async (params?: {
    isActive?: boolean;
  }) => {
    const response = await api.get<any>('/shipping-methods', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get<any>(`/shipping-methods/${id}`);
    return response.data;
  },

  create: async (data: {
    code: string;
    name: string;
    description?: string;
    price: number;
    freeShippingThreshold?: number;
    estimatedDays?: number;
    estimatedDaysMax?: number;
    isActive?: boolean;
  }) => {
    const response = await api.post<any>('/shipping-methods', data);
    return response.data;
  },

  update: async (id: string, data: any) => {
    const response = await api.put<any>(`/shipping-methods/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete<any>(`/shipping-methods/${id}`);
    return response.data;
  },

  calculate: async (params: {
    shippingMethodCode: string;
    subtotal: number;
    city?: string;
    district?: string;
  }) => {
    const response = await api.post<any>('/shipping-methods/calculate', params);
    return response.data;
  },
};
