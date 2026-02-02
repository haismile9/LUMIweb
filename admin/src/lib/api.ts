// API client for admin dashboard
const API_BASE_URL = 'http://127.0.0.1:5002/api';
export const IMAGE_BASE_URL = 'http://127.0.0.1:5002';

// Helper to get full image URL
export function getImageUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  return `${IMAGE_BASE_URL}${url}`;
}

// Get auth token from Redux persist store
function getAuthToken(): string | null {
  try {
    const persistRoot = localStorage.getItem('persist:root');
    if (!persistRoot) return null;
    
    const parsed = JSON.parse(persistRoot);
    if (!parsed.auth) return null;
    
    const authState = JSON.parse(parsed.auth);
    return authState.token || null;
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
}

// Create headers with auth token
function getHeaders(includeContentType = true): HeadersInit {
  const headers: HeadersInit = {};
  
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }
  
  return headers;
}

// Generic API call handler
async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(!options.body || !(options.body instanceof FormData)),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Network error' }));
    throw new Error(error.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// Products API
export const productsAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    categoryId?: string;
    sort?: string;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.categoryId) queryParams.append('categoryId', params.categoryId);
    if (params?.sort) queryParams.append('sort', params.sort);
    
    return apiCall<any>(`/products?${queryParams}`);
  },

  getById: (id: string) => apiCall<any>(`/products/id/${id}`),

  create: (data: FormData) => 
    apiCall<any>('/products', {
      method: 'POST',
      body: data,
    }),

  update: (id: string, data: FormData) =>
    apiCall<any>(`/products/${id}`, {
      method: 'PUT',
      body: data,
    }),

  delete: (id: string) =>
    apiCall<any>(`/products/${id}`, {
      method: 'DELETE',
    }),
};

// Categories API
export const categoriesAPI = {
  getAll: (params?: {
    includeHidden?: boolean;
    flat?: boolean;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.includeHidden) queryParams.append('includeHidden', 'true');
    if (params?.flat) queryParams.append('flat', 'true');
    
    return apiCall<any>(`/categories?${queryParams}`);
  },
  
  getById: (id: string) => apiCall<any>(`/categories/id/${id}`),
  
  create: (data: {
    name: string;
    slug: string;
    description?: string;
    parentId?: string;
    image?: string;
    isVisible?: boolean;
    position?: number;
    seo?: { title?: string; description?: string };
  }) =>
    apiCall<any>('/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  update: (id: string, data: any) =>
    apiCall<any>(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  delete: (id: string, moveProductsTo?: string) => {
    const queryParams = new URLSearchParams();
    if (moveProductsTo) queryParams.append('moveProductsTo', moveProductsTo);
    
    return apiCall<any>(`/categories/${id}?${queryParams}`, {
      method: 'DELETE',
    });
  },

  reorder: (categories: { id: string; position: number }[]) =>
    apiCall<any>('/categories/reorder', {
      method: 'PUT',
      body: JSON.stringify({ categories }),
    }),
};

// Collections API
export const collectionsAPI = {
  getAll: (params?: {
    isFeatured?: boolean;
    isVisible?: boolean;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.isFeatured !== undefined) queryParams.append('isFeatured', params.isFeatured.toString());
    if (params?.isVisible !== undefined) queryParams.append('isVisible', params.isVisible.toString());
    
    return apiCall<any>(`/collections?${queryParams}`);
  },

  getById: (id: string) => apiCall<any>(`/collections/id/${id}`),

  create: (data: {
    title: string;
    handle: string;
    description?: string;
    imageUrl?: string;
    isFeatured?: boolean;
    isVisible?: boolean;
    sortOrder?: string;
    seo?: { title?: string; description?: string };
  }) =>
    apiCall<any>('/collections', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: any) =>
    apiCall<any>(`/collections/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    apiCall<any>(`/collections/${id}`, {
      method: 'DELETE',
    }),

  addProducts: (id: string, productIds: string[]) =>
    apiCall<any>(`/collections/${id}/products`, {
      method: 'POST',
      body: JSON.stringify({ productIds }),
    }),

  removeProducts: (id: string, productIds: string[]) =>
    apiCall<any>(`/collections/${id}/products`, {
      method: 'DELETE',
      body: JSON.stringify({ productIds }),
    }),
};

// Orders API
export const ordersAPI = {
  getStats: () => apiCall<any>('/orders/stats/summary'),

  getAll: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    paymentStatus?: string;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.status && params.status !== 'all') queryParams.append('status', params.status);
    if (params?.search) queryParams.append('search', params.search);
    if (params?.paymentStatus) queryParams.append('paymentStatus', params.paymentStatus);
    
    return apiCall<any>(`/orders?${queryParams}`);
  },

  getById: (id: string) => apiCall<any>(`/orders/${id}`),

  updateStatus: (id: string, status: string) =>
    apiCall<any>(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  updatePaymentStatus: (id: string, paymentStatus: string, transactionId?: string) =>
    apiCall<any>(`/orders/${id}/payment-status`, {
      method: 'PATCH',
      body: JSON.stringify({ paymentStatus, transactionId }),
    }),

  updateTracking: (id: string, data: {
    trackingNumber?: string;
    trackingCompany?: string;
    trackingUrl?: string;
  }) =>
    apiCall<any>(`/orders/${id}/tracking`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
};

// Coupons API
export const couponsAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: boolean;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.isActive !== undefined) queryParams.append('isActive', params.isActive.toString());
    
    return apiCall<any>(`/coupons?${queryParams}`);
  },

  getById: (id: string) => apiCall<any>(`/coupons/${id}`),

  create: (data: {
    code: string;
    description?: string;
    discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
    discountValue: number;
    minOrderValue?: number;
    maxDiscountAmount?: number;
    usageLimit?: number;
    usageLimitPerUser?: number;
    startDate?: string;
    endDate?: string;
    isActive?: boolean;
  }) =>
    apiCall<any>('/coupons', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: any) =>
    apiCall<any>(`/coupons/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    apiCall<any>(`/coupons/${id}`, {
      method: 'DELETE',
    }),

  validate: (code: string, subtotal: number) =>
    apiCall<any>('/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal }),
    }),
};

// Shipping Methods API
export const shippingMethodsAPI = {
  getAll: (params?: {
    isActive?: boolean;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.isActive !== undefined) queryParams.append('isActive', params.isActive.toString());
    
    return apiCall<any>(`/shipping-methods?${queryParams}`);
  },

  getById: (id: string) => apiCall<any>(`/shipping-methods/${id}`),

  create: (data: {
    code: string;
    name: string;
    description?: string;
    basePrice: number;
    freeShippingThreshold?: number;
    estimatedDays?: string;
    isActive?: boolean;
  }) =>
    apiCall<any>('/shipping-methods', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: any) =>
    apiCall<any>(`/shipping-methods/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    apiCall<any>(`/shipping-methods/${id}`, {
      method: 'DELETE',
    }),

  calculate: (params: {
    shippingMethodCode: string;
    subtotal: number;
    city?: string;
    district?: string;
  }) =>
    apiCall<any>('/shipping-methods/calculate', {
      method: 'POST',
      body: JSON.stringify(params),
    }),
};

// Users API
export const usersAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.role) queryParams.append('role', params.role);
    
    return apiCall<any>(`/users?${queryParams}`);
  },

  getById: (id: string) => apiCall<any>(`/users/${id}`),

  create: (data: any) =>
    apiCall<any>('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: any) =>
    apiCall<any>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    apiCall<any>(`/users/${id}`, {
      method: 'DELETE',
    }),
};

// Dashboard/Stats API
export const statsAPI = {
  getDashboard: () => {
    // For now, we'll aggregate from multiple endpoints
    return Promise.all([
      apiCall<any>('/products?limit=1'),
      apiCall<any>('/orders?limit=1'),
      apiCall<any>('/users?limit=1'),
    ]).then(([products, orders, users]) => ({
      totalProducts: products.pagination?.total || 0,
      totalOrders: orders.pagination?.total || 0,
      totalUsers: users.pagination?.total || 0,
      totalRevenue: 0, // Calculate from orders if needed
    }));
  },
};

// Reviews API
export const reviewsAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    productId?: string;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.status) queryParams.append('status', params.status);
    if (params?.productId) queryParams.append('productId', params.productId);
    
    return apiCall<any>(`/reviews?${queryParams}`);
  },

  moderate: (id: string, status: string, response?: string) =>
    apiCall<any>(`/reviews/${id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ status, response }),
    }),

  // Approve review photo (move from pending to public bucket)
  approvePhoto: (filename: string) =>
    apiCall<any>(`/reviews/photos/${filename}/approve`, {
      method: 'PATCH',
    }),

  // Delete review photo
  deletePhoto: (filename: string, bucket: 'pending' | 'public' = 'pending') => {
    const queryParams = new URLSearchParams();
    queryParams.append('bucket', bucket);
    
    return apiCall<any>(`/reviews/photos/${filename}?${queryParams}`, {
      method: 'DELETE',
    });
  },
};

// Pages API (CMS)
export const pagesAPI = {
  getAll: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.status) queryParams.append('status', params.status);
    
    return apiCall<any>(`/pages?${queryParams}`);
  },

  getById: (id: string) => apiCall<any>(`/pages/id/${id}`),

  create: (data: {
    title: string;
    handle: string;
    body: string;
    bodySummary?: string;
    status?: string;
    seoTitle?: string;
    seoDescription?: string;
  }) =>
    apiCall<any>('/pages', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: any) =>
    apiCall<any>(`/pages/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    apiCall<any>(`/pages/${id}`, {
      method: 'DELETE',
    }),

  publish: (id: string) =>
    apiCall<any>(`/pages/${id}/publish`, {
      method: 'PATCH',
    }),

  unpublish: (id: string) =>
    apiCall<any>(`/pages/${id}/unpublish`, {
      method: 'PATCH',
    }),
};

// Settings API
export const settingsAPI = {
  getAll: () => apiCall<any>('/settings'),

  getByKey: (key: string) => apiCall<any>(`/settings/${key}`),

  create: (data: {
    key: string;
    value: string;
    type: 'string' | 'number' | 'boolean' | 'json';
    description?: string;
  }) =>
    apiCall<any>('/settings', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (key: string, data: { value: string; description?: string }) =>
    apiCall<any>(`/settings/${key}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  bulkUpdate: (updates: { key: string; value: string }[]) =>
    apiCall<any>('/settings/bulk', {
      method: 'PUT',
      body: JSON.stringify({ updates }),
    }),

  delete: (key: string) =>
    apiCall<any>(`/settings/${key}`, {
      method: 'DELETE',
    }),
};
