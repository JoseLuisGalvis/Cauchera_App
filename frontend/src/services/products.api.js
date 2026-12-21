import { apiRequest } from './apiClient.js';

export const productsApi = {
  list: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null && v !== false) {
        query.set(k, String(v));
      }
    });
    const qs = query.toString();
    return apiRequest(`/products${qs ? `?${qs}` : ''}`);
  },
  getBySlug: (slug) => apiRequest(`/products/${encodeURIComponent(slug)}`),
  getFilters: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) {
        query.set(k, String(v));
      }
    });
    const qs = query.toString();
    return apiRequest(`/filters${qs ? `?${qs}` : ''}`);
  },
  getPublicSettings: () => apiRequest('/settings/public'),
};
