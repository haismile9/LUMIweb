// Backend API Client for LUMI Web
// Replace Shopify API with our own backend
import { API_BASE_URL } from './config';

const BACKEND_API_URL = API_BASE_URL;
const isDevelopment = process.env.NODE_ENV !== 'production';

function logBackendWarning(message: string, ...args: unknown[]) {
  if (isDevelopment) {
    console.warn(message, ...args);
  }
}

function logBackendError(message: string, ...args: unknown[]) {
  console.error(message, ...args);
}

// Generic fetch wrapper for backend API
async function backendFetch<T>(
  endpoint: string,
  options?: RequestInit & { requiresAuth?: boolean }
): Promise<T> {
  try {
    const baseUrl = BACKEND_API_URL.endsWith('/') ? BACKEND_API_URL.slice(0, -1) : BACKEND_API_URL;
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${baseUrl}${cleanEndpoint}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options?.headers as Record<string, string> || {}),
    };

    const response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
      next: { revalidate: isDevelopment ? 0 : 5 }, // Disable cache in dev for immediate updates
    });

    if (!response.ok) {
      const errorBody = await response.text();
      let errorMessage = `Backend API error: ${response.status}`;
      try {
        const parsedError = JSON.parse(errorBody);
        if (parsedError.message) {
          errorMessage = Array.isArray(parsedError.message) 
            ? parsedError.message.join(', ') 
            : parsedError.message;
        }
      } catch (e) {
        // Not JSON, use raw text
        if (errorBody) errorMessage = errorBody;
      }
      
      logBackendError(`Backend API HTTP error! Status: ${response.status}, Body: ${errorBody}`);
      throw new Error(errorMessage);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    logBackendError('Backend fetch error:', error);
    throw error;
  }
}

// Build query string from params
function buildQueryString(params: Record<string, any>): string {
  const searchParams = new URLSearchParams();
  
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      if (Array.isArray(value)) {
        searchParams.append(key, value.join(','));
      } else {
        searchParams.append(key, String(value));
      }
    }
  });
  
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

// Products API
export const backendAPI = {
  // Get all products with filters
  async getProducts(params?: {
    page?: number;
    limit?: number;
    sort?: string;
    q?: string;
    categoryId?: string;
    minPrice?: number;
    maxPrice?: number;
    tags?: string[];
    isFeatured?: boolean;
  }) {
    const queryString = buildQueryString(params || {});
    return backendFetch<{
      data: any[];
      pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
      };
    }>(`/products${queryString}`);
  },

  // Get featured products
  async getFeaturedProducts(limit: number = 10) {
    return backendFetch<{ data: any[]; total: number }>(`/products/featured?limit=${limit}`);
  },

  // Search products
  async searchProducts(query: string, params?: {
    page?: number;
    limit?: number;
    categoryId?: string;
    minPrice?: number;
    maxPrice?: number;
  }) {
    const queryString = buildQueryString({ q: query, ...params });
    return backendFetch<{
      query: string;
      data: any[];
      pagination: any;
    }>(`/products/search${queryString}`);
  },

  // Get product by handle
  async getProduct(handle: string) {
    return backendFetch<any>(`/products/${handle}`);
  },

  // Get product by ID
  async getProductById(id: string) {
    return backendFetch<any>(`/products/id/${id}`);
  },

  // Get product variants
  async getProductVariants(productId: string) {
    return backendFetch<{ data: any[] }>(`/products/${productId}/variants`);
  },

  // Check variant availability
  async checkVariantAvailability(variantIds: string[]) {
    return backendFetch<{ data: any[] }>(`/products/variants/check-availability`, {
      method: 'POST',
      body: JSON.stringify({ variantIds }),
    });
  },

  // Categories API
  async getCategories(params?: {
    includeHidden?: boolean;
    parentId?: string;
    level?: number;
  }) {
    const queryString = buildQueryString(params || {});
    return backendFetch<{ data: any[] }>(`/categories${queryString}`);
  },

  async getCategory(slug: string) {
    return backendFetch<any>(`/categories/${slug}`);
  },

  async getCategoryProducts(slug: string, params?: {
    page?: number;
    limit?: number;
    sort?: string;
    includeChildren?: boolean;
  }) {
    const queryString = buildQueryString(params || {});
    return backendFetch<{
      category: any;
      data: any[];
      pagination: any;
    }>(`/categories/${slug}/products${queryString}`);
  },

  // Collections API
  async getCollections(params?: {
    isFeatured?: boolean;
    isVisible?: boolean;
  }) {
    const queryString = buildQueryString(params || {});
    return backendFetch<{ data: any[] }>(`/collections${queryString}`);
  },

  async getCollection(handle: string) {
    return backendFetch<any>(`/collections/${handle}`);
  },

  async getCollectionProducts(handle: string, params?: {
    page?: number;
    limit?: number;
    sort?: string;
  }) {
    const queryString = buildQueryString(params || {});
    return backendFetch<{
      collection: any;
      data: any[];
      pagination: any;
    }>(`/collections/${handle}/products${queryString}`);
  },

  // Cart API
  async getCart(cartId?: string, options?: RequestInit) {
    const queryString = cartId ? `?cartId=${cartId}` : '';
    return backendFetch<{ data: any }>(`/cart${queryString}`, options);
  },

  async createCart(sessionId?: string) {
    return backendFetch<{ data: any }>(`/cart`, {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    });
  },

  async addToCart(cartId: string, item: {
    productId: string;
    variantId?: string;
    quantity: number;
  }) {
    return backendFetch<{ success: boolean; data: any }>(`/cart/${cartId}/items`, {
      method: 'POST',
      body: JSON.stringify(item),
    });
  },

  async updateCartItem(cartId: string, itemId: string, quantity: number) {
    return backendFetch<{ success: boolean; data: any }>(`/cart/${cartId}/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    });
  },

  async removeFromCart(cartId: string, itemId: string) {
    return backendFetch<{ success: boolean; data: any }>(`/cart/${cartId}/items/${itemId}`, {
      method: 'DELETE',
    });
  },

  async clearCart(cartId: string) {
    return backendFetch<{ success: boolean }>(`/cart/${cartId}`, {
      method: 'DELETE',
    });
  },

  async mergeCarts(sessionCartId: string, userCartId?: string) {
    return backendFetch<{ data: any }>(`/cart/merge`, {
      method: 'POST',
      body: JSON.stringify({ sessionCartId, userCartId }),
    });
  },

  // Orders API
  async createOrder(orderData: {
    cartId: string;
    shippingAddressId?: string;
    newShippingAddress?: {
      name: string;
      phone?: string;
      address1: string;
      address2?: string;
      city: string;
      province?: string;
      zip?: string;
    };
    paymentMethod: string;
    customerNote?: string;
    couponCode?: string;
    shippingMethodCode?: string;
    email?: string;
    sessionId?: string;
  }) {
    // Call Next.js internal proxy API
    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to create order');
    }
    return data as { message: string; order: any };
  },

  async getOrderByNumber(orderNumber: string, email: string) {
    return backendFetch<{ data: any }>(`/orders/number/${orderNumber}?email=${encodeURIComponent(email)}`);
  },

  async cancelOrder(id: string, reason: string = 'Khách hàng hủy trên trang thanh toán', email?: string) {
    // Call Next.js internal proxy API
    const response = await fetch('/api/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: id, reason, email }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to cancel order');
    }
    return data as { message: string; data?: any };
  },

  // Shipping Methods API
  async getShippingMethods() {
    return backendFetch<Array<{
        id: string;
        code: string;
        name: string;
        description: string;
        price: string;
        estimatedDays: number;
        estimatedDaysMax?: number;
        isActive: boolean;
      }>>('/shipping-methods');
  },

  async calculateShipping(params: {
    shippingMethodCode: string;
    subtotal: number;
    city?: string;
    district?: string;
  }) {
    return backendFetch<{
      shippingMethod: any;
      shippingFee: number;
      estimatedDays: string;
    }>('/shipping-methods/calculate', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  // Coupons API
  async validateCoupon(code: string, subtotal: number) {
    return backendFetch<{
      isValid: boolean;
      coupon?: {
        id: string;
        code: string;
        type: string;
        value: number;
        maxDiscountAmount: number | null;
      };
      discountAmount?: number;
      eligibleSubtotal?: number;
      isFreeShipping?: boolean;
      message?: string;
    }>('/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal }),
    });
  },

  // Payment Methods API
  async getPaymentMethods() {
    return backendFetch<{
      methods: Array<{
        id: string;
        name: string;
        description: string;
        icon?: string;
        available: boolean;
      }>;
    }>('/payments/methods');
  },

  // VNPay Payment (unified payment endpoint)
  async createVNPayPayment(params: {
    orderId: string;
    amount: number;
    orderInfo?: string;
    returnUrl?: string;
    locale?: string;
    bankCode?: string;
  }) {
    return backendFetch<{
      success: boolean;
      paymentUrl: string;
    }>('/payments/create', {
      method: 'POST',
      body: JSON.stringify({
        orderId: params.orderId,
        method: 'VNPAY',
        bankCode: params.bankCode,
        locale: params.locale,
      }),
    });
  },

  // MoMo Payment (unified payment endpoint)
  async createMoMoPayment(params: {
    orderId: string;
    amount: number;
    orderInfo?: string;
    returnUrl?: string;
    notifyUrl?: string;
  }) {
    return backendFetch<{
      success: boolean;
      payUrl: string;
      deeplink?: string;
      qrCodeUrl?: string;
    }>('/payments/create', {
      method: 'POST',
      body: JSON.stringify({
        orderId: params.orderId,
        method: 'MOMO',
        requestType: 'captureWallet',
      }),
    });
  },

  // SePay Payment (unified payment endpoint)
  async createSePayPayment(params: {
    orderId: string;
  }) {
    return backendFetch<{
      success: boolean;
      checkoutURL: string;
      fields: Record<string, string>;
    }>('/payments/create', {
      method: 'POST',
      body: JSON.stringify({
        orderId: params.orderId,
        method: 'SEPAY',
      }),
    });
  },
};

export default backendAPI;

