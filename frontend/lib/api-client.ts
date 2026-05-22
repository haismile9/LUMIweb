// API client utilities for LUMI Web
import { API_BASE_URL, IMAGE_BASE_URL } from './api/config';

export { API_BASE_URL, IMAGE_BASE_URL };

// Helper to get full image URL
export function getImageUrl(url: string): string {
  if (!url) return '';
  // If already absolute URL, return as-is
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  // Prepend base URL for relative paths
  return `${IMAGE_BASE_URL}${url}`;
}

// Low-level fetch helper with base URL and auth token support
export async function apiFetch(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  const isFormDataBody = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!isFormDataBody && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  return fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });
}

// Helper for API requests
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await apiFetch(endpoint, options);

  // If 401 and not already trying to refresh, try to refresh once
  // Skip retry for login and refresh endpoints
  if (response.status === 401 && !endpoint.includes('/auth/refresh') && !endpoint.includes('/login') && !endpoint.includes('/auth/google')) {
    try {
      const refreshResponse = await apiFetch('/auth/refresh', { method: 'POST' });
      if (refreshResponse.ok) {
        // Retry original request
        const retryResponse = await apiFetch(endpoint, options);
        if (retryResponse.ok) {
          return retryResponse.json();
        }
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
    }
    
    // If refresh failed or retry failed, throw original error or handle logout
    // Note: In Next.js, logout usually happens via middleware or client-side check
    throw new Error('Unauthorized');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'API request failed');
  }

  return data;
}

// ========== Authentication APIs ==========

export const authApi = {
  // Login
  login: async (
    email: string,
    password: string,
    options?: { sessionCartId?: string | null; userCartId?: string | null }
  ) => {
    const payload = {
      email,
      password,
      ...(options?.sessionCartId ? { sessionCartId: options.sessionCartId } : {}),
      ...(options?.userCartId ? { userCartId: options.userCartId } : {}),
    };

    return apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Login with Google ID token
  loginWithGoogle: async (
    idToken: string,
    options?: { sessionCartId?: string | null; userCartId?: string | null }
  ) => {
    const payload = {
      idToken,
      ...(options?.sessionCartId ? { sessionCartId: options.sessionCartId } : {}),
      ...(options?.userCartId ? { userCartId: options.userCartId } : {}),
    };

    return apiRequest('/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Register
  register: async (data: { email: string; password: string; name: string; phone?: string }) => {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Get current user
  getMe: async () => {
    return apiRequest('/users/me');
  },

  // Logout
  logout: async () => {
    return apiRequest('/auth/logout', { method: 'POST' });
  },

  // Forgot password
  forgotPassword: async (email: string) => {
    return apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  // Reset password
  resetPassword: async (token: string, newPassword: string) => {
    return apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
  },

  // Verify email
  verifyEmail: async (token: string) => {
    return apiRequest('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  },

  // Resend verification email
  resendVerification: async (email?: string) => {
    return apiRequest('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify(email ? { email } : {}),
    });
  },

  // Refresh token
  refreshToken: async () => {
    return apiRequest('/auth/refresh', { method: 'POST' });
  },

  // Get user sessions
  getSessions: async () => {
    return apiRequest('/auth/sessions');
  },

  // Revoke session
  revokeSession: async (sessionId: string) => {
    return apiRequest(`/auth/sessions/${sessionId}`, { method: 'DELETE' });
  },

  // Update profile
  updateProfile: async (data: { name?: string; email?: string; phone?: string }) => {
    return apiRequest('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  // Change password
  changePassword: async (currentPassword: string, newPassword: string, confirmPassword = newPassword) => {
    return apiRequest('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
    });
  },
};

// ========== Pages (CMS) APIs ==========

export const pagesApi = {
  // Get page by handle (public)
  getByHandle: async (handle: string) => {
    return apiRequest(`/pages/handle/${handle}`);
  },

  // Get all pages (admin)
  getAll: async (params?: { page?: number; limit?: number; status?: string; search?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return apiRequest(`/pages?${query}`);
  },
};

// ========== Orders APIs ==========

export const ordersApi = {
  // Get my orders
  getMyOrders: async (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams(params as any).toString();
    return apiRequest(`/orders/my?${query}`);
  },

  // Get order by number
  getByNumber: async (orderNumber: string, email?: string) => {
    const query = email ? `?email=${encodeURIComponent(email)}` : '';
    return apiRequest(`/orders/number/${orderNumber}${query}`);
  },

  // Create order
  createOrder: async (orderData: any) => {
    return apiRequest('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData),
    });
  },

  // Cancel order
  cancelOrder: async (orderId: string, reason: string) => {
    return apiRequest(`/orders/${orderId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },
};

// ========== Addresses APIs ==========

export const addressesApi = {
  // Get all addresses
  getAll: async () => {
    return apiRequest('/addresses');
  },

  // Get address by ID
  getById: async (id: string) => {
    return apiRequest(`/addresses/${id}`);
  },

  // Create address
  create: async (data: any) => {
    return apiRequest('/addresses', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Update address
  update: async (id: string, data: any) => {
    return apiRequest(`/addresses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // Delete address
  delete: async (id: string) => {
    return apiRequest(`/addresses/${id}`, { method: 'DELETE' });
  },

  // Set default address
  setDefault: async (id: string) => {
    return apiRequest(`/addresses/${id}/default`, { method: 'PATCH' });
  },
};

// ========== Wishlist APIs ==========

export const wishlistApi = {
  // Get wishlist
  getAll: async (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams(params as any).toString();
    return apiRequest(`/wishlist?${query}`);
  },

  // Add to wishlist
  add: async (productId: string) => {
    return apiRequest('/wishlist', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    });
  },

  // Remove from wishlist
  remove: async (productId: string) => {
    return apiRequest(`/wishlist/${productId}`, { method: 'DELETE' });
  },

  // Check if in wishlist
  check: async (productId: string) => {
    return apiRequest(`/wishlist/check/${productId}`);
  },

  // Clear wishlist
  clear: async () => {
    return apiRequest('/wishlist', { method: 'DELETE' });
  },
};

// ========== Reviews APIs ==========

export const reviewsApi = {
  // Get my reviews
  getMyReviews: async (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams(params as any).toString();
    return apiRequest(`/reviews/me?${query}`);
  },

  // Get product reviews
  getProductReviews: async (productId: string, params?: any) => {
    const query = new URLSearchParams(params as any).toString();
    return apiRequest(`/reviews/product/${productId}?${query}`);
  },

  // Create review
  create: async (data: {
    productId: string;
    rating: number;
    title: string;
    content: string;
    images?: string[];
  }) => {
    return apiRequest('/reviews', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Update review
  update: async (id: string, data: any) => {
    return apiRequest(`/reviews/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // Delete review
  delete: async (id: string) => {
    return apiRequest(`/reviews/${id}`, { method: 'DELETE' });
  },

  // Mark review helpful
  markHelpful: async (id: string, helpful: boolean) => {
    return apiRequest(`/reviews/${id}/vote`, {
      method: 'PATCH',
      body: JSON.stringify({ isHelpful: helpful }),
    });
  },

  // Upload review photos
  uploadPhotos: async (files: File[]) => {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('photos', file);
    });

    const response = await fetch(`${API_BASE_URL}/reviews/upload-photos`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Upload failed');
    }

    return response.json();
  },

  // Check review status for products
  checkStatus: async (productIds: string[]) => {
    return apiRequest('/reviews/check-status', {
      method: 'POST',
      body: JSON.stringify({ productIds }),
    });
  },
};

// ========== Settings APIs (Admin) ==========

export const settingsApi = {
  // Get all settings
  getAll: async () => {
    return apiRequest('/settings');
  },

  // Get setting by key
  getByKey: async (key: string) => {
    return apiRequest(`/settings/${key}`);
  },
};

export default {
  auth: authApi,
  pages: pagesApi,
  orders: ordersApi,
  addresses: addressesApi,
  wishlist: wishlistApi,
  reviews: reviewsApi,
  settings: settingsApi,
};

