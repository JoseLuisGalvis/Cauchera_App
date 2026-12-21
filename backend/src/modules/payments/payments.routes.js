import { Router } from 'express';
import { createPaymentsController } from './payments.controller.js';

export function createWebhooksRouter({ mpAdapter, mailerAdapter, syncWebhookProcessing = false }) {
  const router = Router();
  const controller = createPaymentsController({
    mpAdapter,
    mailerAdapter,
    syncWebhookProcessing,
  });

  router.post('/mercadopago', controller.handleMercadoPagoWebhook);
  return router;
}
