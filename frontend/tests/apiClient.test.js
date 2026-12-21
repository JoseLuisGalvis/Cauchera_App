import { describe, it, expect, vi, afterEach } from 'vitest';
import { ApiError, apiRequest } from '../src/services/apiClient.js';

describe('apiClient native fetch wrapper', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns parsed JSON on successful responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );

    const data = await apiRequest('/health');
    expect(data).toEqual({ status: 'ok' });
  });

  it('throws structured ApiError when backend responds with error JSON', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: 'STOCK_INSUFFICIENT', message: 'Not enough stock', details: [{ id: 1 }] },
        }),
        {
          status: 409,
          headers: { 'content-type': 'application/json' },
        }
      )
    );

    try {
      await apiRequest('/checkout', { method: 'POST', body: {} });
      expect.fail('Expected ApiError to be thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        name: 'ApiError',
        status: 409,
        code: 'STOCK_INSUFFICIENT',
        message: 'Not enough stock',
        details: [{ id: 1 }],
      });
    }
  });
});
