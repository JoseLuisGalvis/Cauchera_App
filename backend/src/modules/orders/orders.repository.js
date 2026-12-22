import { toSqlInt } from '../../utils/sqlPagination.js';
import { getPool } from '../../config/db.js';
import { ORDER_STATUSES } from '../../config/constants.js';

export async function findProductsForCheckout(executor, productIds) {
  const placeholders = productIds.map(() => '?').join(', ');
  const [rows] = await executor.execute(
    `SELECT
       p.id, p.sku, b.name AS brand_name, p.model,
       p.width, p.profile, p.rim_diameter, p.load_index, p.speed_index, p.construction,
       p.price, p.is_active, i.stock
     FROM products p
     JOIN brands b ON b.id = p.brand_id
     JOIN inventory i ON i.product_id = p.id
     WHERE p.id IN (${placeholders})`,
    productIds
  );
  return rows;
}

export async function findOrderByIdempotencyKey(executor, key) {
  const [rows] = await executor.execute(
    `SELECT id, public_code, total, preference_id, status
     FROM orders
     WHERE idempotency_key = ?
     LIMIT 1`,
    [key]
  );
  return rows[0] || null;
}

export async function insertOrder(executor, data) {
  const [result] = await executor.execute(
    `INSERT INTO orders (
       public_code, access_token_hash, idempotency_key,
       customer_first_name, customer_last_name, customer_email, customer_phone, customer_dni,
       customer_locale, status, total
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.publicCode,
      data.accessTokenHash,
      data.idempotencyKey,
      data.customer.firstName,
      data.customer.lastName,
      data.customer.email,
      data.customer.phone,
      data.customer.dni,
      data.locale,
      ORDER_STATUSES.PENDING_PAYMENT,
      data.total,
    ]
  );
  return result.insertId;
}

export async function insertOrderItem(executor, item) {
  await executor.execute(
    `INSERT INTO order_items (
       order_id, product_id, sku, product_name, tire_size, unit_price, quantity, line_total
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.orderId,
      item.productId,
      item.sku,
      item.productName,
      item.tireSize,
      item.unitPrice,
      item.quantity,
      item.lineTotal,
    ]
  );
}

export async function insertOrderStatusHistory(
  executor,
  { orderId, fromStatus, toStatus, actorType, adminId = null, reason = null }
) {
  await executor.execute(
    `INSERT INTO order_status_history (
       order_id, from_status, to_status, actor_type, admin_id, reason
     ) VALUES (?, ?, ?, ?, ?, ?)`,
    [orderId, fromStatus, toStatus, actorType, adminId, reason]
  );
}

export async function updateOrderPreferenceId(executor, orderId, preferenceId) {
  await executor.execute('UPDATE orders SET preference_id = ? WHERE id = ?', [
    preferenceId,
    orderId,
  ]);
}

export async function findOrderByPublicCode(executor, publicCode, forUpdate = false) {
  const suffix = forUpdate ? ' FOR UPDATE' : '';
  const [rows] = await executor.execute(
    `SELECT
       id, public_code, access_token_hash, customer_first_name, customer_last_name,
       customer_email, customer_phone, customer_dni, customer_locale,
       status, total, preference_id, pickup_code, needs_attention, attention_reason,
       ready_at, delivered_at, created_at, updated_at,
       TIMESTAMPDIFF(MINUTE, created_at, UTC_TIMESTAMP()) AS age_minutes
     FROM orders
     WHERE public_code = ?
     LIMIT 1${suffix}`,
    [publicCode]
  );
  return rows[0] || null;
}

export async function listOrderItems(executor, orderId) {
  const [rows] = await executor.execute(
    `SELECT id, order_id, product_id, sku, product_name, tire_size, unit_price, quantity, line_total
     FROM order_items
     WHERE order_id = ?
     ORDER BY product_id ASC`,
    [orderId]
  );
  return rows;
}

export async function listOrderStatusHistory(executor, orderId) {
  const [rows] = await executor.execute(
    `SELECT id, from_status, to_status, actor_type, reason, created_at
     FROM order_status_history
     WHERE order_id = ?
     ORDER BY created_at ASC, id ASC`,
    [orderId]
  );
  return rows;
}

export async function findLatestPaymentForOrder(executor, orderId) {
  const [rows] = await executor.execute(
    `SELECT id, mp_payment_id, status, status_detail, amount, payment_type, raw_response, created_at
     FROM payments
     WHERE order_id = ?
     ORDER BY updated_at DESC, id DESC
     LIMIT 1`,
    [orderId]
  );
  return rows[0] || null;
}

export async function findUnpaidExpiredOrders(expiryMinutes) {
  const [rows] = await getPool().execute(
    `SELECT
       o.id, o.public_code,
       (
         SELECT JSON_UNQUOTE(JSON_EXTRACT(p.raw_response, '$.status'))
         FROM payments p
         WHERE p.order_id = o.id
         ORDER BY p.updated_at DESC, p.id DESC
         LIMIT 1
       ) AS latest_mp_status
     FROM orders o
     WHERE o.status = 'PENDING_PAYMENT'
       AND o.created_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? MINUTE)`,
    [expiryMinutes]
  );
  return rows;
}

export async function cancelUnpaidOrder(executor, orderId, reason) {
  const [res] = await executor.execute(
    `UPDATE orders
     SET status = 'CANCELLED'
     WHERE id = ? AND status = 'PENDING_PAYMENT'`,
    [orderId]
  );
  if (res.affectedRows > 0) {
    await insertOrderStatusHistory(executor, {
      orderId,
      fromStatus: ORDER_STATUSES.PENDING_PAYMENT,
      toStatus: ORDER_STATUSES.CANCELLED,
      actorType: 'SYSTEM',
      reason,
    });
  }
  return res.affectedRows > 0;
}

export async function findPendingOrdersOlderThan(minutes) {
  const [rows] = await getPool().execute(
    `SELECT id, public_code, total
     FROM orders
     WHERE status = 'PENDING_PAYMENT'
       AND created_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? MINUTE)
     ORDER BY created_at ASC
     LIMIT 50`,
    [minutes]
  );
  return rows;
}

export async function findOrderById(executor, orderId, forUpdate = false) {
  const suffix = forUpdate ? ' FOR UPDATE' : '';
  const [rows] = await executor.execute(
    `SELECT
       id, public_code, customer_first_name, customer_last_name,
       customer_email, customer_phone, customer_dni, customer_locale,
       status, total, preference_id, pickup_code, needs_attention, attention_reason,
       ready_at, pickup_reminder_sent_at, delivered_at, created_at, updated_at
     FROM orders
     WHERE id = ?
     LIMIT 1${suffix}`,
    [orderId]
  );
  return rows[0] || null;
}

export async function listAdminOrders(
  executor,
  { status, needsAttention, expiredPickup, q, page, limit, pickupDeadlineDays }
) {
  const where = [];
  const params = [];

  if (status) {
    where.push('o.status = ?');
    params.push(status);
  }
  if (needsAttention) {
    where.push('o.needs_attention = 1');
  }
  if (expiredPickup) {
    where.push(
      `o.status = 'READY_FOR_PICKUP' AND o.ready_at IS NOT NULL AND o.ready_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? DAY)`
    );
    params.push(pickupDeadlineDays);
  }
  if (q) {
    const like = `%${q}%`;
    where.push(
      `(o.public_code LIKE ? OR o.customer_email LIKE ? OR o.customer_first_name LIKE ? OR o.customer_last_name LIKE ? OR o.customer_dni LIKE ? OR o.pickup_code LIKE ?)`
    );
    params.push(like, like, like, like, like, like);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const [[countRow]] = await executor.execute(
    `SELECT COUNT(*) AS total FROM orders o ${whereSql}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const offset = (page - 1) * limit;

  const [rows] = await executor.execute(
    `SELECT
       o.id, o.public_code, o.customer_first_name, o.customer_last_name,
       o.customer_email, o.customer_phone, o.customer_dni, o.customer_locale,
       o.status, o.total, o.pickup_code, o.needs_attention, o.attention_reason,
       o.ready_at, o.pickup_reminder_sent_at, o.delivered_at, o.created_at, o.updated_at,
       (o.status = 'READY_FOR_PICKUP' AND o.ready_at IS NOT NULL AND o.ready_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? DAY)) AS is_expired_pickup,
       (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS total_units,
       (SELECT p.status FROM payments p WHERE p.order_id = o.id ORDER BY p.updated_at DESC, p.id DESC LIMIT 1) AS latest_payment_status
     FROM orders o
     ${whereSql}
     ORDER BY o.needs_attention DESC, o.created_at DESC, o.id DESC
     LIMIT ${toSqlInt(limit)} OFFSET ${toSqlInt(offset)}`,
    [pickupDeadlineDays, ...params]
  );

  return { rows, total };
}

export async function listOrderPayments(executor, orderId) {
  const [rows] = await executor.execute(
    `SELECT id, mp_payment_id, status, status_detail, amount, payment_type, created_at, updated_at
     FROM payments
     WHERE order_id = ?
     ORDER BY updated_at DESC, id DESC`,
    [orderId]
  );
  return rows;
}

export async function listOrderStatusHistoryWithAdmin(executor, orderId) {
  const [rows] = await executor.execute(
    `SELECT
       h.id, h.from_status, h.to_status, h.actor_type, h.admin_id,
       a.email AS admin_email, h.reason, h.created_at
     FROM order_status_history h
     LEFT JOIN admins a ON a.id = h.admin_id
     WHERE h.order_id = ?
     ORDER BY h.created_at ASC, h.id ASC`,
    [orderId]
  );
  return rows;
}

export async function updateOrderStatusAdmin(
  executor,
  { orderId, status, setReadyAt = false, setDeliveredAt = false, clearAttention = false }
) {
  const sets = ['status = ?'];
  const params = [status];

  if (setReadyAt) {
    sets.push('ready_at = UTC_TIMESTAMP()');
  }
  if (setDeliveredAt) {
    sets.push('delivered_at = UTC_TIMESTAMP()');
  }
  if (clearAttention) {
    sets.push('needs_attention = 0', 'attention_reason = NULL');
  }

  params.push(orderId);
  await executor.execute(`UPDATE orders SET ${sets.join(', ')} WHERE id = ?`, params);
}

export async function findLatestApprovedPaymentForOrder(executor, orderId) {
  const [rows] = await executor.execute(
    `SELECT id, mp_payment_id, status, amount
     FROM payments
     WHERE order_id = ? AND status = 'APPROVED'
     ORDER BY updated_at DESC, id DESC
     LIMIT 1`,
    [orderId]
  );
  return rows[0] || null;
}

export async function markPaymentRefunded(executor, paymentId) {
  await executor.execute(
    `UPDATE payments
     SET status = 'REFUNDED', status_detail = 'refunded_by_admin'
     WHERE id = ?`,
    [paymentId]
  );
}

export async function incrementInventoryStock(executor, productId, quantity) {
  await executor.execute('UPDATE inventory SET stock = stock + ? WHERE product_id = ?', [
    quantity,
    productId,
  ]);
}

export async function insertReturnMovement(
  executor,
  { productId, quantity, orderId, adminId, reason }
) {
  await executor.execute(
    `INSERT INTO inventory_movements (product_id, type, quantity, reason, order_id, admin_id)
     VALUES (?, 'RETURN', ?, ?, ?, ?)`,
    [productId, quantity, reason.slice(0, 255), orderId, adminId]
  );
}

export async function findOrdersNeedingDay5Reminder(reminderDay) {
  const [rows] = await getPool().execute(
    `SELECT
       id, public_code, customer_first_name, customer_email, customer_locale,
       pickup_code, ready_at
     FROM orders
     WHERE status = 'READY_FOR_PICKUP'
       AND ready_at IS NOT NULL
       AND pickup_reminder_sent_at IS NULL
       AND ready_at <= DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? DAY)
     ORDER BY ready_at ASC
     LIMIT 50`,
    [reminderDay]
  );
  return rows;
}

export async function claimPickupReminderSent(executor, orderId) {
  const [res] = await executor.execute(
    `UPDATE orders
     SET pickup_reminder_sent_at = UTC_TIMESTAMP()
     WHERE id = ? AND status = 'READY_FOR_PICKUP' AND pickup_reminder_sent_at IS NULL`,
    [orderId]
  );
  return res.affectedRows > 0;
}

export async function flagExpiredPickups(deadlineDays) {
  const [res] = await getPool().execute(
    `UPDATE orders
     SET needs_attention = 1,
         attention_reason = COALESCE(attention_reason, 'PICKUP_EXPIRED_7_DAYS')
     WHERE status = 'READY_FOR_PICKUP'
       AND ready_at IS NOT NULL
       AND ready_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? DAY)
       AND needs_attention = 0`,
    [deadlineDays]
  );
  return res.affectedRows;
}
