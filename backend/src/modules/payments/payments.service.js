import { getPool, withTransaction } from '../../config/db.js';
import {
  ERROR_CODES,
  MP_STATUS_MAP,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
} from '../../config/constants.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../utils/AppError.js';
import { notifyAdminAlert } from '../../utils/alerts.js';
import { generatePickupCode } from '../../utils/tokens.js';
import { renderNoStockApologyEmail, renderPaymentConfirmedEmail } from '../../emails/templates.js';
import { getPublicSettings } from '../settings/settings.service.js';
import * as ordersRepo from '../orders/orders.repository.js';
import * as paymentsRepo from './payments.repository.js';

class OutOfStockOnApprovalError extends Error {
  constructor(productId) {
    super(`Insufficient stock for product ${productId} on payment approval`);
    this.name = 'OutOfStockOnApprovalError';
    this.productId = productId;
  }
}

export function mapMercadoPagoStatus(mpStatus) {
  const normalized = String(mpStatus || '').toLowerCase();
  return MP_STATUS_MAP[normalized] || PAYMENT_STATUSES.PENDING;
}

export async function processMercadoPagoPayment(
  mpPayment,
  { mpAdapter, mailerAdapter, source = 'webhook' }
) {
  const mpPaymentId = mpPayment?.id ? String(mpPayment.id) : null;
  const externalReference = mpPayment?.external_reference;
  const mpStatus = String(mpPayment?.status || '').toLowerCase();
  const amount = Number(mpPayment?.transaction_amount || 0);
  const currency = String(mpPayment?.currency_id || '').toUpperCase();

  if (!mpPaymentId || !externalReference) {
    logger.warn(
      { mpPaymentId, externalReference, source },
      'Payment missing id or external_reference'
    );
    return { status: 'ignored_missing_reference' };
  }

  const pool = getPool();
  const order = await ordersRepo.findOrderByPublicCode(pool, externalReference);
  if (!order) {
    logger.warn(
      { mpPaymentId, externalReference, source },
      'Order not found for Mercado Pago payment'
    );
    return { status: 'ignored_order_not_found' };
  }

  if (currency !== 'ARS' || Math.abs(amount - Number(order.total)) > 0.01) {
    logger.error(
      {
        mpPaymentId,
        orderCode: order.public_code,
        expectedTotal: Number(order.total),
        receivedAmount: amount,
        receivedCurrency: currency,
      },
      'Security mismatch: Mercado Pago payment amount or currency does not match order'
    );
    return { status: 'rejected_amount_mismatch' };
  }

  const internalStatus = mapMercadoPagoStatus(mpStatus);
  await paymentsRepo.upsertPayment(pool, {
    orderId: order.id,
    mpPaymentId,
    status: internalStatus,
    statusDetail: mpPayment.status_detail || null,
    amount,
    paymentType: mpPayment.payment_type_id || null,
    rawResponse: mpPayment,
  });

  if (mpStatus === 'charged_back') {
    await paymentsRepo.markOrderNeedsAttention(pool, {
      orderId: order.id,
      reason: `CHARGEBACK (mp_payment_id=${mpPaymentId})`,
    });
    await notifyAdminAlert({
      mailerAdapter,
      alertType: 'CHARGEBACK',
      summary: `Se recibió un contracargo (charged_back) para el pedido ${order.public_code}.`,
      details: { orderCode: order.public_code, mpPaymentId, amount },
    });
    return { status: 'chargeback_flagged' };
  }

  if (mpStatus !== 'approved') {
    return { status: `recorded_${internalStatus.toLowerCase()}` };
  }

  // Payment is approved: atomically deduct stock (RN-05) or rollback + refund (RN-06)
  let outcome;
  try {
    outcome = await withTransaction(async (conn) => {
      const lockedOrder = await ordersRepo.findOrderByPublicCode(conn, externalReference, true);
      if (!lockedOrder || lockedOrder.status !== ORDER_STATUSES.PENDING_PAYMENT) {
        return { alreadyProcessed: true };
      }

      const items = await ordersRepo.listOrderItems(conn, lockedOrder.id);
      for (const item of items) {
        const affected = await paymentsRepo.decrementInventoryAtomic(
          conn,
          item.product_id,
          Number(item.quantity)
        );
        if (affected === 0) {
          throw new OutOfStockOnApprovalError(item.product_id);
        }
        await paymentsRepo.insertSaleMovement(conn, {
          productId: item.product_id,
          quantity: Number(item.quantity),
          orderId: lockedOrder.id,
          publicCode: lockedOrder.public_code,
        });
      }

      const pickupCode = generatePickupCode();
      await paymentsRepo.markOrderPaid(conn, {
        orderId: lockedOrder.id,
        pickupCode,
        reason: `Payment approved via ${source} (mp_payment_id=${mpPaymentId})`,
      });

      return {
        alreadyProcessed: false,
        order: {
          id: lockedOrder.id,
          publicCode: lockedOrder.public_code,
          customerFirstName: lockedOrder.customer_first_name,
          customerEmail: lockedOrder.customer_email,
          customerLocale: lockedOrder.customer_locale,
          total: Number(lockedOrder.total),
          pickupCode,
        },
        items: items.map((i) => ({
          productName: i.product_name,
          tireSize: i.tire_size,
          quantity: Number(i.quantity),
          lineTotal: Number(i.line_total),
        })),
      };
    });
  } catch (error) {
    if (error instanceof OutOfStockOnApprovalError) {
      // RN-06: transaction already rolled back — issue automatic total refund
      logger.warn(
        { orderCode: order.public_code, mpPaymentId, productId: error.productId },
        'RN-06 last-unit conflict on approval — initiating automatic refund'
      );

      try {
        await mpAdapter.refundTotalPayment(mpPaymentId, `rn06-refund-${order.id}`);
        await withTransaction(async (conn) => {
          await paymentsRepo.updatePaymentStatus(conn, mpPaymentId, PAYMENT_STATUSES.REFUNDED);
          await paymentsRepo.markOrderCancelledBySystem(conn, {
            orderId: order.id,
            fromStatus: ORDER_STATUSES.PENDING_PAYMENT,
            reason: 'Cancelled automatically: out of stock on payment approval (RN-06)',
          });
        });

        const settings = await getPublicSettings();
        const email = renderNoStockApologyEmail({
          order: {
            publicCode: order.public_code,
            customerFirstName: order.customer_first_name,
            customerLocale: order.customer_locale,
            total: Number(order.total),
          },
          settings,
        });
        await mailerAdapter.sendEmail({
          to: order.customer_email,
          subject: email.subject,
          html: email.html,
        });

        return { status: 'cancelled_out_of_stock_refunded' };
      } catch (refundError) {
        logger.error(
          { err: refundError, orderCode: order.public_code, mpPaymentId },
          'RN-06 automatic refund failed — flagging order needs_attention'
        );
        await paymentsRepo.markOrderNeedsAttention(pool, {
          orderId: order.id,
          reason: `AUTO_REFUND_FAILED_NO_STOCK (mp_payment_id=${mpPaymentId})`,
        });
        await notifyAdminAlert({
          mailerAdapter,
          alertType: 'NEEDS_ATTENTION_REFUND_FAILED',
          summary: `Falló el reembolso automático RN-06 del pedido ${order.public_code}. Requiere acción manual en Mercado Pago.`,
          details: { orderCode: order.public_code, mpPaymentId },
        });
        return { status: 'refund_failed_needs_attention' };
      }
    }
    throw error;
  }

  if (outcome.alreadyProcessed) {
    return { status: 'already_processed' };
  }

  try {
    const settings = await getPublicSettings();
    const email = renderPaymentConfirmedEmail({
      order: outcome.order,
      items: outcome.items,
      settings,
    });
    await mailerAdapter.sendEmail({
      to: outcome.order.customerEmail,
      subject: email.subject,
      html: email.html,
    });
  } catch (mailError) {
    logger.error(
      { err: mailError, orderCode: outcome.order.publicCode },
      'Failed to send payment confirmation email'
    );
  }

  return { status: 'paid', pickupCode: outcome.order.pickupCode };
}

export async function receiveMercadoPagoWebhook({
  headers,
  query,
  body,
  mpAdapter,
  mailerAdapter,
  syncProcessing = false,
}) {
  const xSignature = headers['x-signature'];
  const xRequestId = headers['x-request-id'];
  const dataId = query['data.id'] || query.id || body?.data?.id || body?.id;

  const validation = mpAdapter.validateWebhookSignature({
    xSignature,
    xRequestId,
    dataId: dataId ? String(dataId) : undefined,
  });

  if (!validation.valid) {
    logger.warn(
      { reason: validation.reason, xRequestId, dataId },
      'Rejected Mercado Pago webhook with invalid signature'
    );
    throw new AppError(ERROR_CODES.UNAUTHORIZED, 401, 'Invalid webhook signature');
  }

  const topic = query.type || query.topic || body?.type || body?.topic || 'payment';
  const eventId = String(body?.id || xRequestId || `${topic}:${dataId}`);

  const { inserted } = await paymentsRepo.insertWebhookEventIfNew({
    provider: 'mercadopago',
    eventId,
    topic,
    payload: { query, body },
  });

  if (!inserted) {
    return { duplicate: true, eventId };
  }

  const runProcessing = async () => {
    try {
      if (String(topic).includes('payment') && dataId) {
        const mpPayment = await mpAdapter.getPayment(String(dataId));
        await processMercadoPagoPayment(mpPayment, {
          mpAdapter,
          mailerAdapter,
          source: 'webhook',
        });
      }
      await paymentsRepo.markWebhookEventResult(eventId, null);
    } catch (error) {
      logger.error({ err: error, eventId, dataId }, 'Webhook async processing error');
      await paymentsRepo.markWebhookEventResult(eventId, error.message);
      await notifyAdminAlert({
        mailerAdapter,
        alertType: 'WEBHOOK_PROCESSING_FAILED',
        summary: `Error al procesar webhook de Mercado Pago (${eventId}).`,
        details: { eventId, dataId: dataId || null, error: error.message },
      });
    }
  };

  if (syncProcessing) {
    await runProcessing();
  } else {
    setImmediate(runProcessing);
  }

  return { duplicate: false, eventId };
}
