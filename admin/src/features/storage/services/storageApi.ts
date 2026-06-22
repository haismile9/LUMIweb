import api from '@/lib/axios';

export const storageAPI = {
  upload: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    // axios interceptor handle content-type natively for FormData
    const response = await api.post<any>('/storage/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  uploadMultiple: async (files: File[]) => {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    const response = await api.post<any>('/storage/upload-multiple', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};
