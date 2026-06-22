import api from '@/lib/axios';

export const reviewsAPI = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    productId?: string;
  }) => {
    const response = await api.get<any>('/reviews', { params });
    return response.data;
  },

  moderate: async (id: string, status: string, responseMessage?: string) => {
    // renamed 'response' parameter to 'responseMessage' to avoid shadowing the inner 'response' variable
    const response = await api.patch<any>(`/reviews/${id}/moderate`, { status, response: responseMessage });
    return response.data;
  },

  // Approve review photo (move from pending to public bucket)
  approvePhoto: async (filename: string) => {
    const response = await api.patch<any>(`/reviews/photos/${filename}/approve`);
    return response.data;
  },

  // Delete review photo
  deletePhoto: async (filename: string, bucket: 'pending' | 'public' = 'pending') => {
    const response = await api.delete<any>(`/reviews/photos/${filename}`, { params: { bucket } });
    return response.data;
  },
};
