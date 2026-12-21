import { apiRequest } from './apiClient.js';

export const checkoutApi = {
  submitCheckout: (payload, idempotencyKey) =>
    apiRequest('/checkout', {
      method: 'POST',
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
      body: payload,
    }),

  getOrderStatus: (code, token) =>
    apiRequest(`/orders/${encodeURIComponent(code)}?token=${encodeURIComponent(token)}`),

  retryPayment: (code, token) =>
    apiRequest(`/orders/${encodeURIComponent(code)}/retry-payment`, {
      method: 'POST',
      body: { token },
    }),
};
