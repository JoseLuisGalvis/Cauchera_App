import crypto from 'node:crypto';
import { getPool, withTransaction } from '../../config/db.js';
import {
  ALLOWED_ORDER_TRANSITIONS,
  BUSINESS_DEFAULTS,
  ERROR_CODES,
  ORDER_STATUSES,
} from '../../config/constants.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../utils/AppError.js';
import { notifyAdminAlert } from '../../utils/alerts.js';
import { recordAuditLog } from '../../utils/audit.js';
import { renderOrderCancelledEmail, renderReadyForPickupEmail } from '../../emails/templates.js';
import { getPublicSettings } from '../settings/settings.service.js';
import { markOrderNeedsAttention } from '../payments/payments.repository.js';
import { processMercadoPagoPayment } from '../payments/payments.service.js';
import * as repo from './orders.repository.js';

export function canTransitionOrderStatus(fromStatus, toStatus) {
  const allowed = ALLOWED_ORDER_TRANSITIONS[fromStatus];
  if (!allowed) return false;
  return allowed.includes(toStatus);
}

export function computePickupDeadline(readyAt) {
  if (!readyAt) return null;
  const date = new Date(readyAt);
  return new Date(date.getTime() + BUSINESS_DEFAULTS.PICKUP_DEADLINE_DAYS * 24 * 60 * 60 * 1000);
}

function safeComparePickupCode(input, expected) {
  if (!input || !expected) return false;
  const a = Buffer.from(String(input).trim().toUpperCase(), 'utf8');
  const b = Buffer.from(String(expected).trim().toUpperCase(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function mapAdminOrderSummary(row) {
  const deadline = computePickupDeadline(row.ready_at);
  return {
    id: Number(row.id),
    code: row.public_code,
    status: row.status,
    total: Number(row.total),
    totalUnits: Number(row.total_units || 0),
    pickupCode: row.pickup_code || null,
    latestPaymentStatus: row.latest_payment_status || 'NONE',
    needsAttention: Boolean(row.needs_attention),
    attentionReason: row.attention_reason || null,
    isExpiredPickup: Boolean(row.is_expired_pickup),
    customer: {
      firstName: row.customer_first_name,
      lastName: row.customer_last_name,
      email: row.customer_email,
      phone: row.customer_phone,
      dni: row.customer_dni,
      locale: row.customer_locale,
    },
    readyAt: row.ready_at ? new Date(row.ready_at).toISOString() : null,
    pickupDeadlineAt: deadline ? deadline.toISOString() : null,
    pickupReminderSentAt: row.pickup_reminder_sent_at
      ? new Date(row.pickup_reminder_sent_at).toISOString()
      : null,
    deliveredAt: row.delivered_at ? new Date(row.delivered_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function computeAllowedActions(order) {
  const actions = [];
  if (order.status === ORDER_STATUSES.PENDING_PAYMENT) {
    actions.push('VERIFY_PAYMENT', 'CANCEL_UNPAID');
  } else if (order.status === ORDER_STATUSES.PAID) {
    actions.push('MARK_PREPARING', 'REFUND');
  } else if (order.status === ORDER_STATUSES.PREPARING) {
    actions.push('MARK_READY_FOR_PICKUP');
  } else if (order.status === ORDER_STATUSES.READY_FOR_PICKUP) {
    actions.push('DELIVER', 'REFUND');
  }
  if (order.needs_attention && !actions.includes('VERIFY_PAYMENT')) {
    actions.push('VERIFY_PAYMENT');
  }
  return actions;
}

export async function listAdminOrders({
  status,
  needsAttention,
  expiredPickup,
  q,
  page = 1,
  limit = 12,
}) {
  const { rows, total } = await repo.listAdminOrders(getPool(), {
    status,
    needsAttention,
    expiredPickup,
    q,
    page,
    limit,
    pickupDeadlineDays: BUSINESS_DEFAULTS.PICKUP_DEADLINE_DAYS,
  });

  return {
    items: rows.map(mapAdminOrderSummary),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getAdminOrderDetail(orderId) {
  const pool = getPool();
  const order = await repo.findOrderById(pool, orderId);
  if (!order) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Order not found');
  }

  const [items, payments, history] = await Promise.all([
    repo.listOrderItems(pool, order.id),
    repo.listOrderPayments(pool, order.id),
    repo.listOrderStatusHistoryWithAdmin(pool, order.id),
  ]);

  const deadline = computePickupDeadline(order.ready_at);
  const isExpiredPickup = Boolean(
    order.status === ORDER_STATUSES.READY_FOR_PICKUP && deadline && deadline.getTime() < Date.now()
  );

  return {
    id: Number(order.id),
    code: order.public_code,
    status: order.status,
    total: Number(order.total),
    preferenceId: order.preference_id || null,
    pickupCode: order.pickup_code || null,
    needsAttention: Boolean(order.needs_attention),
    attentionReason: order.attention_reason || null,
    isExpiredPickup,
    allowedActions: computeAllowedActions(order),
    customer: {
      firstName: order.customer_first_name,
      lastName: order.customer_last_name,
      email: order.customer_email,
      phone: order.customer_phone,
      dni: order.customer_dni,
      locale: order.customer_locale,
    },
    readyAt: order.ready_at ? new Date(order.ready_at).toISOString() : null,
    pickupDeadlineAt: deadline ? deadline.toISOString() : null,
    pickupReminderSentAt: order.pickup_reminder_sent_at
      ? new Date(order.pickup_reminder_sent_at).toISOString()
      : null,
    deliveredAt: order.delivered_at ? new Date(order.delivered_at).toISOString() : null,
    createdAt: new Date(order.created_at).toISOString(),
    updatedAt: new Date(order.updated_at).toISOString(),
    items: items.map((i) => ({
      id: Number(i.id),
      productId: Number(i.product_id),
      sku: i.sku,
      productName: i.product_name,
      tireSize: i.tire_size,
      unitPrice: Number(i.unit_price),
      quantity: Number(i.quantity),
      lineTotal: Number(i.line_total),
    })),
    payments: payments.map((p) => ({
      id: Number(p.id),
      mpPaymentId: p.mp_payment_id,
      status: p.status,
      statusDetail: p.status_detail || null,
      amount: Number(p.amount),
      paymentType: p.payment_type || null,
      createdAt: new Date(p.created_at).toISOString(),
      updatedAt: new Date(p.updated_at).toISOString(),
    })),
    history: history.map((h) => ({
      id: Number(h.id),
      fromStatus: h.from_status,
      toStatus: h.to_status,
      actorType: h.actor_type,
      adminId: h.admin_id ? Number(h.admin_id) : null,
      adminEmail: h.admin_email || null,
      reason: h.reason || null,
      at: new Date(h.created_at).toISOString(),
    })),
  };
}

export async function transitionAdminOrderStatus(
  orderId,
  { status: targetStatus, reason },
  { adminId, ip, mailerAdapter }
) {
  const result = await withTransaction(async (conn) => {
    const order = await repo.findOrderById(conn, orderId, true);
    if (!order) {
      throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Order not found');
    }

    if (!canTransitionOrderStatus(order.status, targetStatus)) {
      throw new AppError(
        ERROR_CODES.CONFLICT,
        409,
        `Invalid order status transition from ${order.status} to ${targetStatus}`
      );
    }

    if (
      targetStatus === ORDER_STATUSES.CANCELLED &&
      order.status !== ORDER_STATUSES.PENDING_PAYMENT
    ) {
      throw new AppError(
        ERROR_CODES.CONFLICT,
        409,
        'Paid orders must be cancelled via the refund endpoint'
      );
    }

    const setReadyAt = targetStatus === ORDER_STATUSES.READY_FOR_PICKUP;
    await repo.updateOrderStatusAdmin(conn, {
      orderId: order.id,
      status: targetStatus,
      setReadyAt,
    });

    await repo.insertOrderStatusHistory(conn, {
      orderId: order.id,
      fromStatus: order.status,
      toStatus: targetStatus,
      actorType: 'ADMIN',
      adminId,
      reason: reason || null,
    });

    await recordAuditLog(conn, {
      adminId,
      action: 'ORDER_STATUS_CHANGE',
      entity: 'order',
      entityId: order.id,
      beforeData: { status: order.status },
      afterData: { status: targetStatus, reason: reason || null },
      ip,
    });

    const items = await repo.listOrderItems(conn, order.id);
    const updated = await repo.findOrderById(conn, order.id);
    return { updated, items };
  });

  if (mailerAdapter && targetStatus === ORDER_STATUSES.READY_FOR_PICKUP) {
    try {
      const settings = await getPublicSettings();
      const deadlineDate = computePickupDeadline(result.updated.ready_at || new Date());
      const email = renderReadyForPickupEmail({
        order: {
          publicCode: result.updated.public_code,
          customerFirstName: result.updated.customer_first_name,
          customerLocale: result.updated.customer_locale,
          pickupCode: result.updated.pickup_code,
          total: Number(result.updated.total),
        },
        items: result.items.map((i) => ({
          quantity: Number(i.quantity),
          productName: i.product_name,
          tireSize: i.tire_size,
        })),
        settings,
        deadlineDate,
      });
      await mailerAdapter.sendEmail({
        to: result.updated.customer_email,
        subject: email.subject,
        html: email.html,
      });
    } catch (emailErr) {
      logger.error(
        { err: emailErr, orderId: result.updated.id, code: result.updated.public_code },
        'Failed to send ready-for-pickup email'
      );
    }
  } else if (mailerAdapter && targetStatus === ORDER_STATUSES.CANCELLED) {
    try {
      const settings = await getPublicSettings();
      const email = renderOrderCancelledEmail({
        order: {
          publicCode: result.updated.public_code,
          customerFirstName: result.updated.customer_first_name,
          customerLocale: result.updated.customer_locale,
          total: Number(result.updated.total),
        },
        settings,
        refunded: false,
        reason: reason || '',
      });
      await mailerAdapter.sendEmail({
        to: result.updated.customer_email,
        subject: email.subject,
        html: email.html,
      });
    } catch (emailErr) {
      logger.error(
        { err: emailErr, orderId: result.updated.id, code: result.updated.public_code },
        'Failed to send order-cancelled email'
      );
    }
  }

  return getAdminOrderDetail(orderId);
}

export async function deliverAdminOrder(
  orderId,
  { pickupCode, dniVerified, notes },
  { adminId, ip }
) {
  if (!dniVerified) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 400, 'Customer DNI verification is required');
  }

  await withTransaction(async (conn) => {
    const order = await repo.findOrderById(conn, orderId, true);
    if (!order) {
      throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Order not found');
    }

    if (order.status !== ORDER_STATUSES.READY_FOR_PICKUP) {
      throw new AppError(
        ERROR_CODES.CONFLICT,
        409,
        `Order in status ${order.status} cannot be delivered`
      );
    }

    if (!safeComparePickupCode(pickupCode, order.pickup_code)) {
      throw new AppError(ERROR_CODES.VALIDATION_ERROR, 400, 'Invalid pickup code');
    }

    await repo.updateOrderStatusAdmin(conn, {
      orderId: order.id,
      status: ORDER_STATUSES.DELIVERED,
      setDeliveredAt: true,
      clearAttention: true,
    });

    const deliveryReason = notes
      ? `Entrega presencial verificada (DNI + código): ${notes}`
      : 'Entrega presencial verificada (DNI + código)';

    await repo.insertOrderStatusHistory(conn, {
      orderId: order.id,
      fromStatus: order.status,
      toStatus: ORDER_STATUSES.DELIVERED,
      actorType: 'ADMIN',
      adminId,
      reason: deliveryReason.slice(0, 255),
    });

    await recordAuditLog(conn, {
      adminId,
      action: 'ORDER_DELIVER',
      entity: 'order',
      entityId: order.id,
      beforeData: { status: order.status },
      afterData: { status: ORDER_STATUSES.DELIVERED, dniVerified: true, notes: notes || null },
      ip,
    });
  });

  return getAdminOrderDetail(orderId);
}

export async function refundAdminOrder(
  orderId,
  { reason },
  { adminId, ip, mpAdapter, mailerAdapter }
) {
  const pool = getPool();
  const order = await repo.findOrderById(pool, orderId);
  if (!order) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Order not found');
  }

  if (!canTransitionOrderStatus(order.status, ORDER_STATUSES.CANCELLED)) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      409,
      `Order in status ${order.status} cannot be refunded and cancelled`
    );
  }

  if (order.status === ORDER_STATUSES.PENDING_PAYMENT) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      409,
      'Unpaid orders cannot be refunded; cancel directly instead'
    );
  }

  const approvedPayment = await repo.findLatestApprovedPaymentForOrder(pool, order.id);
  if (!approvedPayment) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      409,
      'No approved Mercado Pago payment found for this order'
    );
  }

  try {
    await mpAdapter.refundTotalPayment({
      paymentId: approvedPayment.mp_payment_id,
      idempotencyKey: `admin-refund-${order.id}-${approvedPayment.mp_payment_id}`,
    });
  } catch (refundErr) {
    logger.error(
      { err: refundErr, orderId: order.id, mpPaymentId: approvedPayment.mp_payment_id },
      'Mercado Pago refund failed'
    );
    await markOrderNeedsAttention(pool, {
      orderId: order.id,
      reason: `ADMIN_REFUND_FAILED (mp_payment_id=${approvedPayment.mp_payment_id})`,
    });
    await notifyAdminAlert({
      mailerAdapter,
      alertType: 'ADMIN_REFUND_FAILED',
      summary: `Falló el reembolso manual del pedido ${order.public_code}.`,
      details: { orderCode: order.public_code, mpPaymentId: approvedPayment.mp_payment_id },
    });
    throw new AppError(
      ERROR_CODES.SERVICE_UNAVAILABLE,
      503,
      'Mercado Pago refund request failed; order flagged for attention'
    );
  }

  await withTransaction(async (conn) => {
    const locked = await repo.findOrderById(conn, order.id, true);
    if (!locked || !canTransitionOrderStatus(locked.status, ORDER_STATUSES.CANCELLED)) {
      throw new AppError(ERROR_CODES.CONFLICT, 409, 'Order status changed concurrently');
    }

    await repo.markPaymentRefunded(conn, approvedPayment.id);

    const items = await repo.listOrderItems(conn, locked.id);
    for (const item of items) {
      await repo.incrementInventoryStock(conn, item.product_id, Number(item.quantity));
      await repo.insertReturnMovement(conn, {
        productId: item.product_id,
        quantity: Number(item.quantity),
        orderId: locked.id,
        adminId,
        reason: `Reembolso pedido ${locked.public_code}: ${reason}`,
      });
    }

    await repo.updateOrderStatusAdmin(conn, {
      orderId: locked.id,
      status: ORDER_STATUSES.CANCELLED,
      clearAttention: true,
    });

    await repo.insertOrderStatusHistory(conn, {
      orderId: locked.id,
      fromStatus: locked.status,
      toStatus: ORDER_STATUSES.CANCELLED,
      actorType: 'ADMIN',
      adminId,
      reason: `Reembolso total MP: ${reason}`.slice(0, 255),
    });

    await recordAuditLog(conn, {
      adminId,
      action: 'ORDER_REFUND',
      entity: 'order',
      entityId: locked.id,
      beforeData: { status: locked.status, paymentId: approvedPayment.mp_payment_id },
      afterData: {
        status: ORDER_STATUSES.CANCELLED,
        paymentStatus: 'REFUNDED',
        restoredItems: items.length,
        reason,
      },
      ip,
    });
  });

  if (mailerAdapter) {
    try {
      const settings = await getPublicSettings();
      const email = renderOrderCancelledEmail({
        order: {
          publicCode: order.public_code,
          customerFirstName: order.customer_first_name,
          customerLocale: order.customer_locale,
          total: Number(order.total),
        },
        settings,
        refunded: true,
        reason,
      });
      await mailerAdapter.sendEmail({
        to: order.customer_email,
        subject: email.subject,
        html: email.html,
      });
    } catch (emailErr) {
      logger.error(
        { err: emailErr, orderId: order.id, code: order.public_code },
        'Failed to send refund-cancelled email'
      );
    }
  }

  return getAdminOrderDetail(orderId);
}

export async function verifyAdminOrderPayment(orderId, { adminId, ip, mpAdapter, mailerAdapter }) {
  const pool = getPool();
  const order = await repo.findOrderById(pool, orderId);
  if (!order) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Order not found');
  }

  const mpPayments = await mpAdapter.searchPaymentsByExternalReference(order.public_code);
  const sorted = [...mpPayments].sort((a, b) => {
    if (a.status === 'approved' && b.status !== 'approved') return -1;
    if (b.status === 'approved' && a.status !== 'approved') return 1;
    return Number(b.id || 0) - Number(a.id || 0);
  });

  const outcomes = [];
  for (const payment of sorted) {
    const result = await processMercadoPagoPayment(payment, {
      mpAdapter,
      mailerAdapter,
      source: 'admin_verify',
    });
    outcomes.push({ mpPaymentId: String(payment.id), mpStatus: payment.status, outcome: result });
  }

  await recordAuditLog(pool, {
    adminId,
    action: 'ORDER_VERIFY_PAYMENT',
    entity: 'order',
    entityId: order.id,
    beforeData: { status: order.status },
    afterData: { checkedPayments: sorted.length, outcomes },
    ip,
  });

  const detail = await getAdminOrderDetail(orderId);
  return {
    order: detail,
    verification: {
      checkedPayments: sorted.length,
      outcomes,
    },
  };
}
