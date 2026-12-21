import { getPool, withTransaction } from '../../config/db.js';
import { BUSINESS_DEFAULTS, ERROR_CODES, ORDER_STATUSES } from '../../config/constants.js';
import { AppError } from '../../utils/AppError.js';
import {
  generateAccessToken,
  generatePublicOrderCode,
  hashAccessToken,
  verifyAccessTokenHash,
} from '../../utils/tokens.js';
import { getPublicSettings } from '../settings/settings.service.js';
import * as repo from './orders.repository.js';

// Short-lived in-memory map returns exact initPoint/token on rapid double-click replays
const recentCheckoutResponses = new Map();

function rememberCheckoutResponse(key, response) {
  recentCheckoutResponses.set(key, { response, expiresAt: Date.now() + 15 * 60 * 1000 });
  if (recentCheckoutResponses.size > 500) {
    const now = Date.now();
    for (const [k, v] of recentCheckoutResponses.entries()) {
      if (v.expiresAt <= now) recentCheckoutResponses.delete(k);
    }
  }
}

function getRememberedCheckoutResponse(key) {
  const entry = recentCheckoutResponses.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    recentCheckoutResponses.delete(key);
    return null;
  }
  return entry.response;
}

function formatTireSize(row) {
  return `${row.width}/${row.profile} ${row.construction || 'R'}${row.rim_diameter} ${row.load_index}${row.speed_index}`;
}

export function consolidateItems(rawItems) {
  const map = new Map();
  for (const item of rawItems) {
    const existing = map.get(item.productId);
    if (existing) {
      existing.quantity += item.quantity;
    } else {
      map.set(item.productId, { ...item });
    }
  }
  return [...map.values()];
}

export async function createCheckoutOrder(payload, { idempotencyKey, mpAdapter }) {
  if (!idempotencyKey || idempotencyKey.trim().length < 8 || idempotencyKey.trim().length > 128) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      400,
      'Idempotency-Key header (8 to 128 chars) is required'
    );
  }

  const normalizedKey = idempotencyKey.trim();
  const cached = getRememberedCheckoutResponse(normalizedKey);
  if (cached) {
    return { ...cached, idempotentReplay: true };
  }

  const existingByKey = await repo.findOrderByIdempotencyKey(getPool(), normalizedKey);
  if (existingByKey) {
    return {
      code: existingByKey.public_code,
      total: Number(existingByKey.total),
      preferenceId: existingByKey.preference_id,
      idempotentReplay: true,
    };
  }

  const settings = await getPublicSettings();
  const maxUnitsPerOrder = settings.maxUnitsPerOrder || BUSINESS_DEFAULTS.MAX_UNITS_PER_ORDER;
  const items = consolidateItems(payload.items);
  const productIds = items.map((i) => i.productId);

  const dbProducts = await repo.findProductsForCheckout(getPool(), productIds);
  const productMap = new Map(dbProducts.map((p) => [p.id, p]));
  const conflicts = [];
  const preparedItems = [];

  for (const reqItem of items) {
    const live = productMap.get(reqItem.productId);
    if (!live || !live.is_active) {
      conflicts.push({
        productId: reqItem.productId,
        reason: 'PRODUCT_UNAVAILABLE',
      });
      continue;
    }

    if (reqItem.quantity > maxUnitsPerOrder) {
      conflicts.push({
        productId: reqItem.productId,
        reason: 'MAX_UNITS_EXCEEDED',
        maxAllowed: maxUnitsPerOrder,
      });
    }

    if (Number(live.stock) < reqItem.quantity) {
      conflicts.push({
        productId: reqItem.productId,
        reason: 'STOCK_INSUFFICIENT',
        availableStock: Number(live.stock),
        requestedQuantity: reqItem.quantity,
      });
    }

    const livePrice = Number(live.price);
    if (Math.abs(livePrice - Number(reqItem.expectedUnitPrice)) > 0.01) {
      conflicts.push({
        productId: reqItem.productId,
        reason: 'PRICE_CHANGED',
        expectedUnitPrice: Number(reqItem.expectedUnitPrice),
        currentUnitPrice: livePrice,
      });
    }

    preparedItems.push({
      productId: live.id,
      sku: live.sku,
      productName: `${live.brand_name} ${live.model}`,
      tireSize: formatTireSize(live),
      unitPrice: livePrice,
      quantity: reqItem.quantity,
      lineTotal: Number((livePrice * reqItem.quantity).toFixed(2)),
    });
  }

  if (conflicts.length > 0) {
    throw new AppError(
      ERROR_CODES.STOCK_INSUFFICIENT,
      409,
      'Cart items changed in price or available stock',
      conflicts
    );
  }

  const total = Number(preparedItems.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2));
  const publicCode = generatePublicOrderCode();
  const accessToken = generateAccessToken();
  const accessTokenHash = hashAccessToken(accessToken);

  // RN-04: creating the order does NOT reserve or modify stock
  let orderId;
  try {
    orderId = await withTransaction(async (conn) => {
      const id = await repo.insertOrder(conn, {
        publicCode,
        accessTokenHash,
        idempotencyKey: normalizedKey,
        customer: payload.customer,
        locale: payload.locale,
        total,
      });

      for (const item of preparedItems) {
        await repo.insertOrderItem(conn, { ...item, orderId: id });
      }

      await repo.insertOrderStatusHistory(conn, {
        orderId: id,
        fromStatus: null,
        toStatus: ORDER_STATUSES.PENDING_PAYMENT,
        actorType: 'CUSTOMER',
        reason: 'Order created at checkout',
      });

      return id;
    });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      const replay = getRememberedCheckoutResponse(normalizedKey);
      if (replay) return { ...replay, idempotentReplay: true };
    }
    throw error;
  }

  const preference = await mpAdapter.createPreference({
    orderId,
    publicCode,
    accessToken,
    payerEmail: payload.customer.email,
    items: preparedItems,
    statementDescriptor: settings.tradeName || 'MI CAUCHO',
    idempotencyKey: `pref-${orderId}`,
  });

  await repo.updateOrderPreferenceId(getPool(), orderId, preference.preferenceId);

  const response = {
    code: publicCode,
    token: accessToken,
    initPoint: preference.initPoint,
    total,
  };
  rememberCheckoutResponse(normalizedKey, response);
  return response;
}

const PICKUP_VISIBLE_STATUSES = new Set([
  ORDER_STATUSES.PAID,
  ORDER_STATUSES.PREPARING,
  ORDER_STATUSES.READY_FOR_PICKUP,
  ORDER_STATUSES.DELIVERED,
]);

export async function getPublicOrderStatus(code, token) {
  const pool = getPool();
  const order = await repo.findOrderByPublicCode(pool, code);

  if (!order || !verifyAccessTokenHash(token, order.access_token_hash)) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Order not found');
  }

  const [items, history, latestPayment] = await Promise.all([
    repo.listOrderItems(pool, order.id),
    repo.listOrderStatusHistory(pool, order.id),
    repo.findLatestPaymentForOrder(pool, order.id),
  ]);

  const isExpired = Number(order.age_minutes) >= BUSINESS_DEFAULTS.PAYMENT_EXPIRY_MINUTES;
  const paymentStatus = latestPayment?.status || 'NONE';
  const canRetryPayment =
    order.status === ORDER_STATUSES.PENDING_PAYMENT &&
    !isExpired &&
    (paymentStatus === 'REJECTED' || paymentStatus === 'CANCELLED' || paymentStatus === 'NONE');

  return {
    code: order.public_code,
    status: order.status,
    paymentStatus,
    canRetryPayment,
    pickupCode: PICKUP_VISIBLE_STATUSES.has(order.status) ? order.pickup_code : null,
    total: Number(order.total),
    createdAt: new Date(order.created_at).toISOString(),
    readyAt: order.ready_at ? new Date(order.ready_at).toISOString() : null,
    deliveredAt: order.delivered_at ? new Date(order.delivered_at).toISOString() : null,
    items: items.map((i) => ({
      productName: i.product_name,
      tireSize: i.tire_size,
      unitPrice: Number(i.unit_price),
      quantity: Number(i.quantity),
      lineTotal: Number(i.line_total),
    })),
    timeline: history.map((h) => ({
      status: h.to_status,
      at: new Date(h.created_at).toISOString(),
    })),
  };
}

export async function retryOrderPayment(code, token, { mpAdapter }) {
  const pool = getPool();
  const order = await repo.findOrderByPublicCode(pool, code);

  if (!order || !verifyAccessTokenHash(token, order.access_token_hash)) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Order not found');
  }

  if (order.status !== ORDER_STATUSES.PENDING_PAYMENT) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      409,
      'Payment retry is only allowed for pending orders'
    );
  }

  if (Number(order.age_minutes) >= BUSINESS_DEFAULTS.PAYMENT_EXPIRY_MINUTES) {
    throw new AppError(ERROR_CODES.CONFLICT, 409, 'Order payment window has expired');
  }

  const [items, settings] = await Promise.all([
    repo.listOrderItems(pool, order.id),
    getPublicSettings(),
  ]);

  const preference = await mpAdapter.createPreference({
    orderId: order.id,
    publicCode: order.public_code,
    accessToken: token,
    payerEmail: order.customer_email,
    items: items.map((i) => ({
      productId: i.product_id,
      productName: i.product_name,
      tireSize: i.tire_size,
      quantity: Number(i.quantity),
      unitPrice: Number(i.unit_price),
    })),
    statementDescriptor: settings.tradeName || 'MI CAUCHO',
    idempotencyKey: `retry-${order.id}-${Date.now()}`,
  });

  await repo.updateOrderPreferenceId(pool, order.id, preference.preferenceId);
  return { initPoint: preference.initPoint };
}
