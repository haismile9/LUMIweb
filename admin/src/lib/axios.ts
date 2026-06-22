import axios, { AxiosError } from 'axios';
import { toast } from 'sonner';
import { useAuthStore } from '../store/useAuthStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
export const IMAGE_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');

// Helper to get full image URL
export function getImageUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  return `${IMAGE_BASE_URL}${url}`;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

function handleUnauthorized() {
  toast.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  useAuthStore.getState().logout();
  window.location.href = '/login';
}

export async function refreshAccessToken(): Promise<boolean> {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/auth/admin/refresh`,
      {},
      { withCredentials: true }
    );
    if (response.data?.accessToken) {
      useAuthStore.getState().setAccessToken(response.data.accessToken);
      return true;
    }
    return false;
  } catch (error) {
    return false;
  }
}

api.interceptors.request.use(
  (config) => {
    const { accessToken } = useAuthStore.getState();
    if (accessToken) {
      config.headers['Authorization'] = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as any;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/admin/refresh') &&
      !originalRequest.url?.includes('/auth/admin/login')
    ) {
      if (isRefreshing) {
        return new Promise(function (resolve, reject) {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers['Authorization'] = 'Bearer ' + token;
            return api(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const response = await axios.post(
          `${API_BASE_URL}/auth/admin/refresh`,
          {},
          { withCredentials: true }
        );

        if (response.status === 200 || response.status === 201) {
          const newAccessToken = response.data.accessToken;
          useAuthStore.getState().setAccessToken(newAccessToken);
          
          processQueue(null, newAccessToken);
          originalRequest.headers['Authorization'] = 'Bearer ' + newAccessToken;
          
          return api(originalRequest);
        }
      } catch (refreshError) {
        processQueue(refreshError, null);
        handleUnauthorized();
        // Throw lỗi để code phía sau biết
      } finally {
        isRefreshing = false;
      }
    }

    // Map AxiosError to native Error for backward compatibility with React components
    // that expect error.message
    const message = (error.response?.data as any)?.message || error.message || 'Lỗi kết nối đến máy chủ';
    const mappedError = new Error(message);
    return Promise.reject(mappedError);
  }
);

export default api;
