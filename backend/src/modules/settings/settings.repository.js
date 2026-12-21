import { getPool } from '../../config/db.js';
import { BUSINESS_DEFAULTS } from '../../config/constants.js';

export async function getAllSettings(executor = getPool()) {
  const [rows] = await executor.query(
    'SELECT setting_key, setting_value, is_public FROM business_settings'
  );
  return rows;
}

export async function upsertSetting(executor, key, value, isPublic = 1) {
  await executor.execute(
    `INSERT INTO business_settings (setting_key, setting_value, is_public)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), is_public = VALUES(is_public)`,
    [key, String(value), isPublic ? 1 : 0]
  );
}

export async function getDashboardMetrics() {
  const pool = getPool();

  const [[productStats]] = await pool.query(`
    SELECT
      SUM(CASE WHEN p.is_active = 1 THEN 1 ELSE 0 END) AS activeProducts,
      SUM(CASE WHEN p.is_active = 1 AND i.stock = 0 THEN 1 ELSE 0 END) AS outOfStockProducts,
      SUM(CASE WHEN p.is_active = 1 AND i.stock > 0 AND i.stock <= i.min_stock THEN 1 ELSE 0 END) AS lowStockProducts
    FROM products p
    JOIN inventory i ON i.product_id = p.id
  `);

  const [[orderStats]] = await pool.query(
    `
    SELECT
      SUM(CASE WHEN status = 'PENDING_PAYMENT' THEN 1 ELSE 0 END) AS pendingOrders,
      SUM(CASE WHEN status IN ('PAID', 'PREPARING', 'READY_FOR_PICKUP') THEN 1 ELSE 0 END) AS paidOrders,
      SUM(CASE WHEN needs_attention = 1 THEN 1 ELSE 0 END) AS needsAttentionOrders,
      SUM(CASE WHEN status = 'READY_FOR_PICKUP' AND ready_at IS NOT NULL AND ready_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? DAY) THEN 1 ELSE 0 END) AS expiredPickupOrders,
      COALESCE(SUM(CASE WHEN status IN ('PAID', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERED') AND DATE(created_at) = UTC_DATE() THEN total ELSE 0 END), 0) AS salesToday,
      COALESCE(SUM(CASE WHEN status IN ('PAID', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERED') AND YEAR(created_at) = YEAR(UTC_DATE()) AND MONTH(created_at) = MONTH(UTC_DATE()) THEN total ELSE 0 END), 0) AS salesMonth
    FROM orders
  `,
    [BUSINESS_DEFAULTS.PICKUP_DEADLINE_DAYS]
  );

  return {
    activeProducts: Number(productStats?.activeProducts || 0),
    outOfStockProducts: Number(productStats?.outOfStockProducts || 0),
    lowStockProducts: Number(productStats?.lowStockProducts || 0),
    pendingOrders: Number(orderStats?.pendingOrders || 0),
    paidOrders: Number(orderStats?.paidOrders || 0),
    needsAttentionOrders: Number(orderStats?.needsAttentionOrders || 0),
    expiredPickupOrders: Number(orderStats?.expiredPickupOrders || 0),
    salesToday: Number(orderStats?.salesToday || 0),
    salesMonth: Number(orderStats?.salesMonth || 0),
  };
}
