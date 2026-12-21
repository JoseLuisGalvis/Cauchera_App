import { apiRequest } from './apiClient.js';

export const adminApi = {
  login: (credentials) => apiRequest('/admin/auth/login', { method: 'POST', body: credentials }),
  logout: () => apiRequest('/admin/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/admin/auth/me'),

  getDashboard: () => apiRequest('/admin/dashboard'),

  listBrands: () => apiRequest('/admin/products/brands'),
  listProducts: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) query.set(k, String(v));
    });
    const qs = query.toString();
    return apiRequest(`/admin/products${qs ? `?${qs}` : ''}`);
  },
  getProduct: (id) => apiRequest(`/admin/products/${id}`),
  createProduct: (payload) => apiRequest('/admin/products', { method: 'POST', body: payload }),
  updateProduct: (id, payload) =>
    apiRequest(`/admin/products/${id}`, { method: 'PUT', body: payload }),
  toggleProductStatus: (id, isActive) =>
    apiRequest(`/admin/products/${id}/status`, { method: 'PATCH', body: { isActive } }),
  uploadProductImage: (id, file, { altEs, altEn, sortOrder = 0 } = {}) => {
    const formData = new FormData();
    formData.append('image', file);
    if (altEs) formData.append('altEs', altEs);
    if (altEn) formData.append('altEn', altEn);
    formData.append('sortOrder', String(sortOrder));
    return apiRequest(`/admin/products/${id}/images`, { method: 'POST', body: formData });
  },
  deleteProductImage: (id, imageId) =>
    apiRequest(`/admin/products/${id}/images/${imageId}`, { method: 'DELETE' }),

  listInventory: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null && v !== false) query.set(k, String(v));
    });
    const qs = query.toString();
    return apiRequest(`/admin/inventory${qs ? `?${qs}` : ''}`);
  },
  createInventoryMovement: (productId, payload) =>
    apiRequest(`/admin/inventory/${productId}/movements`, { method: 'POST', body: payload }),
  listInventoryMovements: (productId, page = 1) =>
    apiRequest(`/admin/inventory/${productId}/movements?page=${page}&limit=20`),
  updateMinStock: (productId, minStock) =>
    apiRequest(`/admin/inventory/${productId}/min-stock`, {
      method: 'PATCH',
      body: { minStock },
    }),

  getSettings: () => apiRequest('/admin/settings'),
  updateSettings: (payload) => apiRequest('/admin/settings', { method: 'PUT', body: payload }),

  listOrders: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null && v !== false) query.set(k, String(v));
    });
    const qs = query.toString();
    return apiRequest(`/admin/orders${qs ? `?${qs}` : ''}`);
  },
  getOrder: (id) => apiRequest(`/admin/orders/${id}`),
  updateOrderStatus: (id, payload) =>
    apiRequest(`/admin/orders/${id}/status`, { method: 'PATCH', body: payload }),
  deliverOrder: (id, payload) =>
    apiRequest(`/admin/orders/${id}/deliver`, { method: 'POST', body: payload }),
  refundOrder: (id, payload) =>
    apiRequest(`/admin/orders/${id}/refund`, { method: 'POST', body: payload }),
  verifyOrderPayment: (id) => apiRequest(`/admin/orders/${id}/verify-payment`, { method: 'POST' }),

  listWithdrawals: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) query.set(k, String(v));
    });
    const qs = query.toString();
    return apiRequest(`/admin/withdrawal-requests${qs ? `?${qs}` : ''}`);
  },
  updateWithdrawal: (id, payload) =>
    apiRequest(`/admin/withdrawal-requests/${id}`, { method: 'PATCH', body: payload }),
};
