/**
 * PawMart API Service Layer — Connected to Java 21 + Spring Boot + PostgreSQL
 * ---------------------------------------------------------------------------
 * Set `VITE_API_BASE_URL` in `.env` (default: http://localhost:8080/api).
 * Sends JWT Bearer tokens automatically when present in localStorage.
 */

export const API_CONFIG = {
  baseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  useBackend: import.meta.env.VITE_USE_BACKEND_API !== 'false',
  tokenStorageKey: 'pawmart_auth_token',
};

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem(API_CONFIG.tokenStorageKey);
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_CONFIG.baseUrl}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message =
      (data && typeof data === 'object' && (data.message || data.error)) ||
      (typeof data === 'string' && data) ||
      `HTTP ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.fieldErrors = data?.fieldErrors || null;
    throw err;
  }

  return data;
}

// --- Auth ---
export const registerApi = (payload) =>
  apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) });

export const loginApi = (payload) =>
  apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) });

export const googleLoginApi = (accessToken) =>
  apiRequest('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ accessToken }),
  });

// --- Categories & Products ---
export const fetchCategoriesApi = () => apiRequest('/categories');

export const fetchProductsApi = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      query.set(key, String(value));
    }
  });
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return apiRequest(`/products${suffix}`);
};

export const createProductApi = (payload) =>
  apiRequest('/products', { method: 'POST', body: JSON.stringify(payload) });

export const updateProductApi = (id, payload) =>
  apiRequest(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) });

export const deleteProductApi = (id) =>
  apiRequest(`/products/${id}`, { method: 'DELETE' });

// --- Cart ---
export const fetchCartApi = () => apiRequest('/cart');

export const addCartItemApi = (productId, quantity = 1) =>
  apiRequest('/cart/items', {
    method: 'POST',
    body: JSON.stringify({ productId: Number(productId), quantity: Number(quantity) }),
  });

export const mergeCartApi = (items) =>
  apiRequest('/cart/merge', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });

export const updateCartItemApi = (cartItemId, quantity) =>
  apiRequest(`/cart/items/${cartItemId}`, {
    method: 'PUT',
    body: JSON.stringify({ quantity: Number(quantity) }),
  });

export const removeCartItemApi = (cartItemId) =>
  apiRequest(`/cart/items/${cartItemId}`, { method: 'DELETE' });

// --- Profile & Saved Addresses ---
export const fetchProfileApi = () => apiRequest('/users/me');

export const updateProfileApi = (payload) =>
  apiRequest('/users/me', { method: 'PUT', body: JSON.stringify(payload) });

export const fetchAddressesApi = () => apiRequest('/addresses');

export const createAddressApi = (payload) =>
  apiRequest('/addresses', { method: 'POST', body: JSON.stringify(payload) });

export const updateAddressApi = (id, payload) =>
  apiRequest(`/addresses/${id}`, { method: 'PUT', body: JSON.stringify(payload) });

export const deleteAddressApi = (id) =>
  apiRequest(`/addresses/${id}`, { method: 'DELETE' });

// --- Wishlist ---
export const fetchWishlistApi = () => apiRequest('/wishlist');

export const addToWishlistApi = (productId) =>
  apiRequest(`/wishlist/${productId}`, { method: 'POST' });

export const removeFromWishlistApi = (productId) =>
  apiRequest(`/wishlist/${productId}`, { method: 'DELETE' });

// --- Orders ---
export const createOrderApi = (payload) =>
  apiRequest('/orders', { method: 'POST', body: JSON.stringify(payload) });

export const fetchMyOrdersApi = () => apiRequest('/orders');

export const fetchOrderByIdApi = (id) => apiRequest(`/orders/${id}`);

// --- Payments (Razorpay Test Mode) ---
export const fetchPaymentConfigApi = () => apiRequest('/payments/config');

export const createPaymentOrderApi = (payload) =>
  apiRequest('/payments/create-order', { method: 'POST', body: JSON.stringify(payload) });

export const verifyPaymentApi = (payload) =>
  apiRequest('/payments/verify', { method: 'POST', body: JSON.stringify(payload) });

export const markPaymentFailedApi = (razorpayOrderId) =>
  apiRequest('/payments/failed', {
    method: 'POST',
    body: JSON.stringify({ razorpayOrderId }),
  });

// --- Admin ---
export const fetchAdminDashboardApi = () => apiRequest('/admin/dashboard');

export const fetchAdminCustomersApi = () => apiRequest('/admin/customers');

export const fetchAdminMessagesApi = () => apiRequest('/admin/messages');

export const fetchAdminOrdersApi = () => apiRequest('/admin/orders');

export const updateOrderStatusApi = (orderId, status) =>
  apiRequest(`/admin/orders/${orderId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  });

// --- Contact & Newsletter ---
export const submitContactApi = (payload) =>
  apiRequest('/contact', { method: 'POST', body: JSON.stringify(payload) });

export const subscribeNewsletterApi = (email) =>
  apiRequest('/newsletter/subscribe', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });

// --- Shared Currency & Cart Calculations ---
export const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

export const DELIVERY_FEE = 99;
export const FREE_DELIVERY_THRESHOLD = 999;

export function calculateCartTotals(items = []) {
  const subtotal = items.reduce((sum, item) => {
    const unitPrice = item.discountPrice ?? item.price;
    return sum + unitPrice * item.quantity;
  }, 0);
  const deliveryFee =
    items.length === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const savings = items.reduce((sum, item) => {
    if (!item.discountPrice) return sum;
    return sum + (item.price - item.discountPrice) * item.quantity;
  }, 0);

  return {
    subtotal,
    deliveryFee,
    savings,
    total: subtotal + deliveryFee,
    freeDeliveryRemaining: Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal),
  };
}
