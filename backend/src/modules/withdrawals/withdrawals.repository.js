import { toSqlInt } from '../../utils/sqlPagination.js';
export async function findOrderForWithdrawal(executor, publicCode, email) {
  const [rows] = await executor.execute(
    `SELECT
       id, public_code, customer_first_name, customer_email, customer_locale,
       status, total, delivered_at, created_at,
       TIMESTAMPDIFF(DAY, COALESCE(delivered_at, created_at), UTC_TIMESTAMP()) AS elapsed_days
     FROM orders
     WHERE public_code = ? AND LOWER(customer_email) = LOWER(?)
     LIMIT 1`,
    [publicCode, email]
  );
  return rows[0] || null;
}

export async function findPendingWithdrawalForOrder(executor, orderId) {
  const [rows] = await executor.execute(
    `SELECT id, status
     FROM withdrawal_requests
     WHERE order_id = ? AND status = 'PENDING'
     LIMIT 1`,
    [orderId]
  );
  return rows[0] || null;
}

export async function insertWithdrawalRequest(executor, { orderId, email, reason = null }) {
  const [res] = await executor.execute(
    `INSERT INTO withdrawal_requests (order_id, email, reason, status)
     VALUES (?, ?, ?, 'PENDING')`,
    [orderId, email, reason]
  );
  return res.insertId;
}

export async function listAdminWithdrawals(executor, { status, page, limit }) {
  const where = [];
  const params = [];

  if (status) {
    where.push('w.status = ?');
    params.push(status);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const [[countRow]] = await executor.execute(
    `SELECT COUNT(*) AS total FROM withdrawal_requests w ${whereSql}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const offset = (page - 1) * limit;

  const [rows] = await executor.execute(
    `SELECT
       w.id, w.order_id, w.email, w.reason, w.status, w.resolved_by, w.resolution_notes,
       w.created_at, w.updated_at,
       o.public_code AS order_code, o.status AS order_status, o.total AS order_total,
       o.customer_first_name, o.customer_last_name,
       a.email AS resolved_by_email
     FROM withdrawal_requests w
     JOIN orders o ON o.id = w.order_id
     LEFT JOIN admins a ON a.id = w.resolved_by
     ${whereSql}
     ORDER BY FIELD(w.status, 'PENDING', 'APPROVED', 'COMPLETED', 'REJECTED'), w.created_at DESC, w.id DESC
     LIMIT ${toSqlInt(limit)} OFFSET ${toSqlInt(offset)}`,
    [...params]
  );

  return { rows, total };
}

export async function findWithdrawalById(executor, id, forUpdate = false) {
  const suffix = forUpdate ? ' FOR UPDATE' : '';
  const [rows] = await executor.execute(
    `SELECT
       w.id, w.order_id, w.email, w.reason, w.status, w.resolved_by, w.resolution_notes,
       w.created_at, w.updated_at,
       o.public_code AS order_code, o.status AS order_status, o.total AS order_total,
       o.customer_first_name, o.customer_last_name,
       a.email AS resolved_by_email
     FROM withdrawal_requests w
     JOIN orders o ON o.id = w.order_id
     LEFT JOIN admins a ON a.id = w.resolved_by
     WHERE w.id = ?
     LIMIT 1${suffix}`,
    [id]
  );
  return rows[0] || null;
}

export async function updateWithdrawalStatus(
  executor,
  { id, status, resolvedBy, resolutionNotes = null }
) {
  await executor.execute(
    `UPDATE withdrawal_requests
     SET status = ?, resolved_by = ?, resolution_notes = ?
     WHERE id = ?`,
    [status, resolvedBy, resolutionNotes, id]
  );
}
