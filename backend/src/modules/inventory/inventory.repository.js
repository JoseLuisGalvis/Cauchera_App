import { toSqlInt } from '../../utils/sqlPagination.js';
import { getPool } from '../../config/db.js';

export async function listInventory({ q, lowStockOnly, outOfStockOnly, page, limit }) {
  const pool = getPool();
  const where = [];
  const params = [];

  if (q) {
    const like = `%${q}%`;
    where.push('(p.sku LIKE ? OR p.model LIKE ? OR b.name LIKE ?)');
    params.push(like, like, like);
  }
  if (lowStockOnly) {
    where.push('i.stock > 0 AND i.stock <= i.min_stock');
  }
  if (outOfStockOnly) {
    where.push('i.stock = 0');
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const offset = (page - 1) * limit;

  const [[countRow]] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     JOIN brands b ON b.id = p.brand_id
     ${whereClause}`,
    params
  );

  const [rows] = await pool.execute(
    `SELECT
       p.id AS product_id, p.sku, b.name AS brand_name, p.model,
       p.width, p.profile, p.rim_diameter, p.load_index, p.speed_index,
       p.is_active, i.stock, i.min_stock, i.updated_at
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     JOIN brands b ON b.id = p.brand_id
     ${whereClause}
     ORDER BY i.stock ASC, p.id ASC
     LIMIT ${toSqlInt(limit)} OFFSET ${toSqlInt(offset)}`,
    [...params]
  );

  return { rows, total: Number(countRow.total) };
}

export async function findInventoryByProductId(executor, productId, forUpdate = false) {
  const suffix = forUpdate ? ' FOR UPDATE' : '';
  const [rows] = await executor.execute(
    `SELECT product_id, stock, min_stock, updated_at
     FROM inventory
     WHERE product_id = ?
     LIMIT 1${suffix}`,
    [productId]
  );
  return rows[0] || null;
}

export async function applyStockDelta(executor, productId, delta) {
  const [result] = await executor.execute(
    'UPDATE inventory SET stock = stock + ? WHERE product_id = ? AND stock + ? >= 0',
    [delta, productId, delta]
  );
  return result.affectedRows;
}

export async function insertMovement(
  executor,
  { productId, type, quantity, reason, orderId = null, adminId = null }
) {
  const [result] = await executor.execute(
    `INSERT INTO inventory_movements (product_id, type, quantity, reason, order_id, admin_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [productId, type, quantity, reason, orderId, adminId]
  );
  return result.insertId;
}

export async function listMovements(productId, { page, limit }) {
  const pool = getPool();
  const offset = (page - 1) * limit;

  const [[countRow]] = await pool.execute(
    'SELECT COUNT(*) AS total FROM inventory_movements WHERE product_id = ?',
    [productId]
  );

  const [rows] = await pool.execute(
    `SELECT
       m.id, m.product_id, m.type, m.quantity, m.reason, m.order_id, m.admin_id,
       a.email AS admin_email, m.created_at
     FROM inventory_movements m
     LEFT JOIN admins a ON a.id = m.admin_id
     WHERE m.product_id = ?
     ORDER BY m.created_at DESC, m.id DESC
     LIMIT ${toSqlInt(limit)} OFFSET ${toSqlInt(offset)}`,
    [productId]
  );

  return { rows, total: Number(countRow.total) };
}

export async function updateMinStock(executor, productId, minStock) {
  await executor.execute('UPDATE inventory SET min_stock = ? WHERE product_id = ?', [
    minStock,
    productId,
  ]);
}
