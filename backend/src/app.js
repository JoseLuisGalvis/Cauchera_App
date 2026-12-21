import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pinoHttp from 'pino-http';
import { API_PREFIX, ERROR_CODES } from './config/constants.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { checkDbHealth } from './config/db.js';
import { AppError } from './utils/AppError.js';
import { requestIdMiddleware } from './middlewares/requestId.js';
import { createSessionMiddleware } from './middlewares/session.js';
import { notFoundMiddleware } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { createAdminAuthRouter } from './modules/admin-auth/adminAuth.routes.js';
import {
  createAdminDashboardRouter,
  createAdminSettingsRouter,
  createPublicSettingsRouter,
} from './modules/settings/settings.routes.js';
import {
  createAdminProductsRouter,
  createPublicFiltersRouter,
  createPublicProductsRouter,
} from './modules/products/products.routes.js';
import { createAdminInventoryRouter } from './modules/inventory/inventory.routes.js';
import {
  createAdminOrdersRouter,
  createPublicCheckoutRouter,
  createPublicOrdersRouter,
} from './modules/orders/orders.routes.js';
import { createWebhooksRouter } from './modules/payments/payments.routes.js';
import {
  createAdminWithdrawalsRouter,
  createPublicWithdrawalsRouter,
} from './modules/withdrawals/withdrawals.routes.js';
import { createMercadoPagoAdapter } from './adapters/mercadoPago.adapter.js';
import { createMailerAdapter } from './adapters/mailer.adapter.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../uploads');

export function createApp({
  checkDb = checkDbHealth,
  sessionMiddleware = null,
  enableSession = true,
  loginRateLimitMax = 5,
  skipRateLimit = false,
  mpAdapter = createMercadoPagoAdapter(),
  mailerAdapter = createMailerAdapter(),
  syncWebhookProcessing = false,
} = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(requestIdMiddleware);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.id,
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
    })
  );

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", 'https://sdk.mercadopago.com'],
          connectSrc: ["'self'", 'https://api.mercadopago.com'],
          imgSrc: ["'self'", 'data:', 'https:'],
          styleSrc: ["'self'", "'unsafe-inline'"],
          frameSrc: ["'self'", 'https://www.mercadopago.com.ar', 'https://www.mercadopago.com'],
        },
      },
    })
  );

  app.use(
    cors({
      origin: env.FRONTEND_ORIGIN,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.use(
    '/uploads',
    express.static(uploadsDir, {
      maxAge: '7d',
      immutable: true,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  if (sessionMiddleware) {
    app.use(sessionMiddleware);
  } else if (enableSession) {
    app.use(createSessionMiddleware());
  }

  app.get(`${API_PREFIX}/health`, async (_req, res, next) => {
    try {
      const dbOk = await checkDb();
      if (!dbOk) {
        return next(
          new AppError(ERROR_CODES.SERVICE_UNAVAILABLE, 503, 'Database health check failed')
        );
      }
      return res.status(200).json({
        status: 'ok',
        db: 'up',
        timestamp: new Date().toISOString(),
      });
    } catch {
      return next(
        new AppError(ERROR_CODES.SERVICE_UNAVAILABLE, 503, 'Database connection unavailable')
      );
    }
  });

  app.use(`${API_PREFIX}/products`, createPublicProductsRouter());
  app.use(`${API_PREFIX}/filters`, createPublicFiltersRouter());
  app.use(`${API_PREFIX}/settings`, createPublicSettingsRouter());
  app.use(`${API_PREFIX}/checkout`, createPublicCheckoutRouter({ mpAdapter, skipRateLimit }));
  app.use(`${API_PREFIX}/orders`, createPublicOrdersRouter({ mpAdapter, skipRateLimit }));
  app.use(
    `${API_PREFIX}/withdrawal-requests`,
    createPublicWithdrawalsRouter({ mailerAdapter, skipRateLimit })
  );
  app.use(
    `${API_PREFIX}/webhooks`,
    createWebhooksRouter({ mpAdapter, mailerAdapter, syncWebhookProcessing })
  );
  app.use(`${API_PREFIX}/admin/auth`, createAdminAuthRouter({ loginRateLimitMax, skipRateLimit }));
  app.use(`${API_PREFIX}/admin/dashboard`, createAdminDashboardRouter());
  app.use(`${API_PREFIX}/admin/products`, createAdminProductsRouter());
  app.use(`${API_PREFIX}/admin/inventory`, createAdminInventoryRouter());
  app.use(`${API_PREFIX}/admin/orders`, createAdminOrdersRouter({ mpAdapter, mailerAdapter }));
  app.use(`${API_PREFIX}/admin/withdrawal-requests`, createAdminWithdrawalsRouter());
  app.use(`${API_PREFIX}/admin/settings`, createAdminSettingsRouter());

  app.use(notFoundMiddleware);
  app.use(errorHandler);

  return app;
}
