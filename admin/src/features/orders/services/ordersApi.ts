import api from '@/lib/axios';

export const ordersAPI = {
  getStats: async () => {
    const response = await api.get<any>('/orders/stats/summary');
    return response.data;
  },

  getAll: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    paymentStatus?: string;
  }) => {
    // Axios params object automatically strips out undefined values if configured, 
    // but manually cleaning them ensures predictable behavior, or we can just pass params directly
    // since axios ignores undefined.
    const cleanParams: Record<string, any> = {};
    if (params?.page) cleanParams.page = params.page;
    if (params?.limit) cleanParams.limit = params.limit;
    if (params?.status && params.status !== 'all') cleanParams.status = params.status;
    if (params?.search) cleanParams.search = params.search;
    if (params?.paymentStatus) cleanParams.paymentStatus = params.paymentStatus;
    
    const response = await api.get<any>('/orders', { params: cleanParams });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get<any>(`/orders/${id}`);
    return response.data;
  },

  updateStatus: async (id: string, status: string) => {
    const response = await api.patch<any>(`/orders/${id}/status`, { status });
    return response.data;
  },

  updatePaymentStatus: async (id: string, paymentStatus: string, transactionId?: string) => {
    const response = await api.patch<any>(`/orders/${id}/payment-status`, { paymentStatus, transactionId });
    return response.data;
  },

  updateTracking: async (id: string, data: {
    trackingNumber?: string;
    trackingCompany?: string;
    trackingUrl?: string;
  }) => {
    const response = await api.patch<any>(`/orders/${id}/tracking`, data);
    return response.data;
  },
};
