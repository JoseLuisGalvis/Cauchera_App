import {
  MercadoPagoConfig,
  Payment,
  PaymentRefund,
  Preference,
  WebhookSignatureValidator,
} from 'mercadopago';
import { env } from '../config/env.js';
import { BUSINESS_DEFAULTS, ERROR_CODES } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';

function isConfiguredToken(value) {
  return Boolean(value && value.trim() && !value.includes('[[DATO'));
}

function createClient() {
  if (!isConfiguredToken(env.MP_ACCESS_TOKEN)) {
    throw new AppError(
      ERROR_CODES.SERVICE_UNAVAILABLE,
      503,
      'Mercado Pago access token is not configured'
    );
  }
  return new MercadoPagoConfig({
    accessToken: env.MP_ACCESS_TOKEN.trim(),
    options: { timeout: 10000 },
  });
}

export function createMercadoPagoAdapter() {
  return {
    async createPreference({
      orderId,
      publicCode,
      accessToken,
      payerEmail,
      items,
      statementDescriptor = 'MI CAUCHO',
      idempotencyKey,
    }) {
      const client = createClient();
      const preferenceClient = new Preference(client);

      const now = new Date();
      const expiresAt = new Date(
        now.getTime() + BUSINESS_DEFAULTS.PAYMENT_EXPIRY_MINUTES * 60 * 1000
      );

      const orderUrl = `${env.FRONTEND_ORIGIN}/pedido/${encodeURIComponent(publicCode)}?token=${encodeURIComponent(accessToken)}`;
      const notificationUrl = isConfiguredToken(env.MP_NOTIFICATION_URL)
        ? env.MP_NOTIFICATION_URL.trim()
        : `${env.APP_URL}/api/v1/webhooks/mercadopago`;

      const isHttpsFrontend = orderUrl.startsWith('https://');
      const isHttpsWebhook = notificationUrl.startsWith('https://');

      const body = {
        items: items.map((item) => ({
          id: String(item.productId),
          title: `${item.productName} (${item.tireSize})`.slice(0, 250),
          quantity: Number(item.quantity),
          unit_price: Number(item.unitPrice),
          currency_id: 'ARS',
        })),
        external_reference: publicCode,
        payer: { email: payerEmail },
        back_urls: {
          success: orderUrl,
          failure: orderUrl,
          pending: orderUrl,
        },
        ...(isHttpsFrontend ? { auto_return: 'approved' } : {}),
        ...(isHttpsWebhook ? { notification_url: notificationUrl } : {}),
        expires: true,
        expiration_date_from: now.toISOString(),
        expiration_date_to: expiresAt.toISOString(),
        payment_methods: {
          excluded_payment_types: [{ id: 'ticket' }, { id: 'atm' }],
        },
        statement_descriptor: String(statementDescriptor).slice(0, 22),
      };

      const result = await preferenceClient.create({
        body,
        requestOptions: {
          idempotencyKey: String(idempotencyKey || orderId),
        },
      });

      return {
        preferenceId: result.id,
        initPoint: result.init_point,
      };
    },

    validateWebhookSignature({ xSignature, xRequestId, dataId }) {
      const secret = env.MP_WEBHOOK_SECRET;
      if (!isConfiguredToken(secret)) {
        return { valid: false, reason: 'WebhookSecretNotConfigured' };
      }

      try {
        WebhookSignatureValidator.validate({
          xSignature,
          xRequestId,
          dataId,
          secret: secret.trim(),
          toleranceSeconds: 300,
        });
        return { valid: true };
      } catch (error) {
        return {
          valid: false,
          reason: error?.reason || error?.message || 'InvalidSignature',
        };
      }
    },

    async getPayment(mpPaymentId) {
      const client = createClient();
      const paymentClient = new Payment(client);
      return paymentClient.get({ id: String(mpPaymentId) });
    },

    async searchPaymentsByExternalReference(publicCode) {
      const client = createClient();
      const paymentClient = new Payment(client);
      const result = await paymentClient.search({
        options: {
          external_reference: publicCode,
          sort: 'date_created',
          criteria: 'desc',
        },
      });
      return result?.results || [];
    },

    async refundTotalPayment(mpPaymentId, idempotencyKey) {
      const client = createClient();
      const refundClient = new PaymentRefund(client);
      return refundClient.total({
        payment_id: String(mpPaymentId),
        requestOptions: idempotencyKey ? { idempotencyKey: String(idempotencyKey) } : undefined,
      });
    },
  };
}
