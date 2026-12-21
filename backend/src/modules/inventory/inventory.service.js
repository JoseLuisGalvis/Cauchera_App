import { getPool, withTransaction } from '../../config/db.js';
import { ERROR_CODES } from '../../config/constants.js';
import { AppError } from '../../utils/AppError.js';
import { recordAuditLog } from '../../utils/audit.js';
import * as repo from './inventory.repository.js';

export function computeMovementDelta(type, quantity) {
  if (type === 'IN') return Math.abs(quantity);
  if (type === 'OUT') return -Math.abs(quantity);
  return quantity;
}

export async function listInventory(filters) {
  const { rows, total } = await repo.listInventory(filters);
  return {
    items: rows.map((row) => ({
      productId: row.product_id,
      sku: row.sku,
      brand: row.brand_name,
      model: row.model,
      width: row.width,
      profile: row.profile,
      rimDiameter: row.rim_diameter,
      loadIndex: row.load_index,
      speedIndex: row.speed_index,
      isActive: Boolean(row.is_active),
      stock: Number(row.stock),
      minStock: Number(row.min_stock),
      isLowStock: Number(row.stock) > 0 && Number(row.stock) <= Number(row.min_stock),
      updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
    })),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / filters.limit)),
    },
  };
}

export async function createMovement(productId, { type, quantity, reason }, { adminId, ip }) {
  const delta = computeMovementDelta(type, quantity);

  return withTransaction(async (conn) => {
    const before = await repo.findInventoryByProductId(conn, productId, true);
    if (!before) {
      throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Product inventory not found');
    }

    const affected = await repo.applyStockDelta(conn, productId, delta);
    if (affected === 0) {
      throw new AppError(
        ERROR_CODES.STOCK_INSUFFICIENT,
        409,
        `Stock cannot become negative (current stock: ${before.stock})`
      );
    }

    const movementId = await repo.insertMovement(conn, {
      productId,
      type,
      quantity: delta,
      reason,
      adminId,
    });

    const after = await repo.findInventoryByProductId(conn, productId);

    await recordAuditLog(conn, {
      adminId,
      action: `INVENTORY_${type}`,
      entity: 'inventory',
      entityId: productId,
      beforeData: { stock: Number(before.stock) },
      afterData: { stock: Number(after.stock), delta, reason, movementId },
      ip,
    });

    return {
      movementId,
      productId,
      type,
      delta,
      reason,
      previousStock: Number(before.stock),
      stock: Number(after.stock),
    };
  });
}

export async function listMovements(productId, pagination) {
  const existing = await repo.findInventoryByProductId(getPool(), productId);
  if (!existing) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Product inventory not found');
  }

  const { rows, total } = await repo.listMovements(productId, pagination);
  return {
    items: rows.map((row) => ({
      id: row.id,
      productId: row.product_id,
      type: row.type,
      quantity: Number(row.quantity),
      reason: row.reason,
      orderId: row.order_id,
      adminId: row.admin_id,
      adminEmail: row.admin_email,
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
    })),
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    },
  };
}

export async function updateMinStock(productId, minStock, { adminId, ip }) {
  return withTransaction(async (conn) => {
    const before = await repo.findInventoryByProductId(conn, productId, true);
    if (!before) {
      throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Product inventory not found');
    }

    await repo.updateMinStock(conn, productId, minStock);

    await recordAuditLog(conn, {
      adminId,
      action: 'INVENTORY_MIN_STOCK_UPDATED',
      entity: 'inventory',
      entityId: productId,
      beforeData: { minStock: Number(before.min_stock) },
      afterData: { minStock },
      ip,
    });

    return { productId, stock: Number(before.stock), minStock };
  });
}
