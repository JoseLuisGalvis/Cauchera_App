import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { AppError } from '../src/utils/AppError.js';

describe('Backend base & /api/v1/health', () => {
  it('returns 200 when database check succeeds', async () => {
    const app = createApp({ checkDb: async () => true, enableSession: false });
    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.db).toBe('up');
    expect(response.body.timestamp).toBeTruthy();
    expect(response.headers['x-request-id']).toBeTruthy();
  });

  it('returns 503 with standard error shape when database is unavailable', async () => {
    const app = createApp({
      checkDb: async () => {
        throw new Error('ECONNREFUSED');
      },
      enableSession: false,
    });
    const response = await request(app).get('/api/v1/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Database connection unavailable',
      },
    });
  });

  it('returns 404 with standard error shape for unknown routes', async () => {
    const app = createApp({ checkDb: async () => true, enableSession: false });
    const response = await request(app).get('/api/v1/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('constructs operational AppError instances cleanly', () => {
    const error = new AppError('STOCK_INSUFFICIENT', 409, 'Not enough stock', [{ productId: 1 }]);
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe('STOCK_INSUFFICIENT');
    expect(error.httpStatus).toBe(409);
    expect(error.details).toEqual([{ productId: 1 }]);
  });
});
