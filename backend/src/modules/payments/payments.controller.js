import * as service from './payments.service.js';

export function createPaymentsController({
  mpAdapter,
  mailerAdapter,
  syncWebhookProcessing = false,
}) {
  return {
    async handleMercadoPagoWebhook(req, res, next) {
      try {
        const result = await service.receiveMercadoPagoWebhook({
          headers: req.headers,
          query: req.query,
          body: req.body,
          mpAdapter,
          mailerAdapter,
          syncProcessing: syncWebhookProcessing,
        });
        return res.status(200).json({ received: true, duplicate: result.duplicate });
      } catch (error) {
        return next(error);
      }
    },
  };
}
