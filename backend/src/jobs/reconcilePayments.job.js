import { logger } from '../config/logger.js';
import * as ordersRepo from '../modules/orders/orders.repository.js';
import { processMercadoPagoPayment } from '../modules/payments/payments.service.js';

/**
 * Reconciles PENDING_PAYMENT orders older than 10 minutes against Mercado Pago API
 * by external_reference to recover any missed webhooks.
 */
export async function runReconcilePaymentsJob({ mpAdapter, mailerAdapter, minAgeMinutes = 10 }) {
  const pendingOrders = await ordersRepo.findPendingOrdersOlderThan(minAgeMinutes);
  let reconciled = 0;

  for (const order of pendingOrders) {
    try {
      const mpPayments = await mpAdapter.searchPaymentsByExternalReference(order.public_code);
      if (!Array.isArray(mpPayments) || mpPayments.length === 0) {
        continue;
      }

      const approved = mpPayments.find((p) => String(p.status).toLowerCase() === 'approved');
      const targetPayment = approved || mpPayments[0];

      await processMercadoPagoPayment(targetPayment, {
        mpAdapter,
        mailerAdapter,
        source: 'reconciliation',
      });
      reconciled += 1;
    } catch (error) {
      logger.error(
        { err: error, orderCode: order.public_code },
        'Failed reconciling pending order with Mercado Pago'
      );
    }
  }

  logger.info({ checked: pendingOrders.length, reconciled }, 'Completed reconcilePayments job');
  return { checked: pendingOrders.length, reconciled };
}
