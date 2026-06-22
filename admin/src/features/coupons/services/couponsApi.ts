import api from '@/lib/axios';

export const couponsAPI = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: boolean;
  }) => {
    const response = await api.get<any>('/coupons', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get<any>(`/coupons/${id}`);
    return response.data;
  },

  create: async (data: {
    code: string;
    description?: string;
    type: 'PERCENTAGE' | 'FIXED_AMOUNT';
    value: number;
    minOrderAmount?: number;
    maxDiscountAmount?: number;
    usageLimit?: number;
    usageLimitPerUser?: number;
    startDate?: string;
    endDate?: string;
    isActive?: boolean;
  }) => {
    const response = await api.post<any>('/coupons', data);
    return response.data;
  },

  update: async (id: string, data: any) => {
    const response = await api.patch<any>(`/coupons/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete<any>(`/coupons/${id}`);
    return response.data;
  },

  validate: async (code: string, subtotal: number) => {
    const response = await api.post<any>('/coupons/validate', { code, subtotal });
    return response.data;
  },
};
