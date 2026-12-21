import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { closePool } from './config/db.js';
import { createMercadoPagoAdapter } from './adapters/mercadoPago.adapter.js';
import { createMailerAdapter } from './adapters/mailer.adapter.js';
import { startScheduledJobs } from './jobs/index.js';

const mpAdapter = createMercadoPagoAdapter();
const mailerAdapter = createMailerAdapter();
const app = createApp({ mpAdapter, mailerAdapter });

const stopJobs = env.NODE_ENV !== 'test' ? startScheduledJobs({ mpAdapter, mailerAdapter }) : null;

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Mi Caucho backend listening');
});

async function gracefulShutdown(signal) {
  logger.info({ signal }, 'Shutting down backend server');
  if (stopJobs) stopJobs();
  server.close(async () => {
    await closePool();
    process.exit(0);
  });
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
