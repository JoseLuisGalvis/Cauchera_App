import { getPool } from '../../config/db.js';
import { ORDER_STATUSES } from '../../config/constants.js';
import { insertOrderStatusHistory } from '../orders/orders.repository.js';

export async function insertWebhookEventIfNew({
  provider = 'mercadopago',
  eventId,
  topic,
  payload,
}) {
  try {
    const [res] = await getPool().execute(
      `INSERT INTO webhook_events (provider, event_id, topic, payload)
       VALUES (?, ?, ?, ?)`,
      [provider, String(eventId), String(topic || 'payment'), JSON.stringify(payload || {})]
    );
    return { inserted: true, id: res.insertId };
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return { inserted: false, id: null };
    }
    throw error;
  }
}

export async function markWebhookEventResult(eventId, errorMessage = null) {
  await getPool().execute(
    `UPDATE webhook_events
     SET processed_at = UTC_TIMESTAMP(), error = ?
     WHERE event_id = ?`,
    [errorMessage ? String(errorMessage).slice(0, 2000) : null, String(eventId)]
  );
}

export async function upsertPayment(
  executor,
  { orderId, mpPaymentId, status, statusDetail, amount, paymentType, rawResponse }
) {
  await executor.execute(
    `INSERT INTO payments (
       order_id, mp_payment_id, status, status_detail, amount, payment_type, raw_response
     ) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       status = VALUES(status),
       status_detail = VALUES(status_detail),
       amount = VALUES(amount),
       payment_type = VALUES(payment_type),
       raw_response = VALUES(raw_response)`,
    [
      orderId,
      String(mpPaymentId),
      status,
      statusDetail || null,
      amount,
      paymentType || null,
      JSON.stringify(rawResponse || {}),
    ]
  );
}

export async function updatePaymentStatus(executor, mpPaymentId, status) {
  await executor.execute('UPDATE payments SET status = ? WHERE mp_payment_id = ?', [
    status,
    String(mpPaymentId),
  ]);
}

export async function decrementInventoryAtomic(executor, productId, quantity) {
  const [result] = await executor.execute(
    'UPDATE inventory SET stock = stock - ? WHERE product_id = ? AND stock >= ?',
    [quantity, productId, quantity]
  );
  return result.affectedRows;
}

export async function insertSaleMovement(executor, { productId, quantity, orderId, publicCode }) {
  await executor.execute(
    `INSERT INTO inventory_movements (product_id, type, quantity, reason, order_id)
     VALUES (?, 'SALE', ?, ?, ?)`,
    [productId, -Math.abs(quantity), `Sale order ${publicCode}`, orderId]
  );
}

export async function markOrderPaid(executor, { orderId, pickupCode, reason }) {
  await executor.execute(
    `UPDATE orders
     SET status = ?, pickup_code = ?
     WHERE id = ? AND status = ?`,
    [ORDER_STATUSES.PAID, pickupCode, orderId, ORDER_STATUSES.PENDING_PAYMENT]
  );

  await insertOrderStatusHistory(executor, {
    orderId,
    fromStatus: ORDER_STATUSES.PENDING_PAYMENT,
    toStatus: ORDER_STATUSES.PAID,
    actorType: 'SYSTEM',
    reason,
  });
}

export async function markOrderCancelledBySystem(executor, { orderId, fromStatus, reason }) {
  await executor.execute(
    `UPDATE orders
     SET status = ?
     WHERE id = ?`,
    [ORDER_STATUSES.CANCELLED, orderId]
  );

  await insertOrderStatusHistory(executor, {
    orderId,
    fromStatus,
    toStatus: ORDER_STATUSES.CANCELLED,
    actorType: 'SYSTEM',
    reason,
  });
}

export async function markOrderNeedsAttention(executor, { orderId, reason }) {
  await executor.execute(
    `UPDATE orders
     SET needs_attention = 1, attention_reason = ?
     WHERE id = ?`,
    [String(reason).slice(0, 255), orderId]
  );
}
