import api from '@/lib/axios';

export const statsAPI = {
  getDashboard: async (period: 'weekly' | 'monthly' = 'weekly') => {
    const response = await api.get<any>('/stats/dashboard', { params: { period } });
    return response.data;
  },

  getRevenue: async (params?: {
    startDate?: string;
    endDate?: string;
    groupBy?: 'daily' | 'weekly';
  }) => {
    const response = await api.get<any>('/stats/revenue', { params });
    return response.data;
  },
};
