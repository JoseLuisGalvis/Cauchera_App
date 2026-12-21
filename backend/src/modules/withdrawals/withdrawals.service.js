import { getPool, withTransaction } from '../../config/db.js';
import { BUSINESS_DEFAULTS, ERROR_CODES, ORDER_STATUSES } from '../../config/constants.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../utils/AppError.js';
import { recordAuditLog } from '../../utils/audit.js';
import { renderWithdrawalAckEmail } from '../../emails/templates.js';
import { getPublicSettings } from '../settings/settings.service.js';
import { markOrderNeedsAttention } from '../payments/payments.repository.js';
import * as repo from './withdrawals.repository.js';

const ELIGIBLE_ORDER_STATUSES = new Set([
  ORDER_STATUSES.PAID,
  ORDER_STATUSES.PREPARING,
  ORDER_STATUSES.READY_FOR_PICKUP,
  ORDER_STATUSES.DELIVERED,
]);

function mapWithdrawalRow(row) {
  return {
    id: Number(row.id),
    orderId: Number(row.order_id),
    orderCode: row.order_code,
    orderStatus: row.order_status,
    orderTotal: Number(row.order_total),
    customerName: `${row.customer_first_name} ${row.customer_last_name}`.trim(),
    email: row.email,
    reason: row.reason || null,
    status: row.status,
    resolvedBy: row.resolved_by ? Number(row.resolved_by) : null,
    resolvedByEmail: row.resolved_by_email || null,
    resolutionNotes: row.resolution_notes || null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function createPublicWithdrawalRequest(
  { orderCode, email, reason },
  { mailerAdapter } = {}
) {
  const pool = getPool();
  const order = await repo.findOrderForWithdrawal(pool, orderCode, email);

  if (!order) {
    throw new AppError(
      ERROR_CODES.NOT_FOUND,
      404,
      'Order not found for the provided code and email'
    );
  }

  if (!ELIGIBLE_ORDER_STATUSES.has(order.status)) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      400,
      'Only paid or delivered orders are eligible for a withdrawal request'
    );
  }

  // RN-12: 10 calendar days from purchase or delivery (Ley 24.240 Art. 34)
  if (Number(order.elapsed_days) > BUSINESS_DEFAULTS.WITHDRAWAL_WINDOW_DAYS) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      400,
      `The ${BUSINESS_DEFAULTS.WITHDRAWAL_WINDOW_DAYS}-day withdrawal window has expired for this order`
    );
  }

  const existingPending = await repo.findPendingWithdrawalForOrder(pool, order.id);
  if (existingPending) {
    return {
      id: Number(existingPending.id),
      status: existingPending.status,
      orderCode: order.public_code,
      alreadySubmitted: true,
    };
  }

  const requestId = await withTransaction(async (conn) => {
    const id = await repo.insertWithdrawalRequest(conn, {
      orderId: order.id,
      email: order.customer_email,
      reason: reason || null,
    });

    await markOrderNeedsAttention(conn, {
      orderId: order.id,
      reason: `WITHDRAWAL_REQUEST #${id}`,
    });

    return id;
  });

  if (mailerAdapter) {
    try {
      const settings = await getPublicSettings();
      const mail = renderWithdrawalAckEmail({
        requestId,
        order: {
          publicCode: order.public_code,
          customerFirstName: order.customer_first_name,
          customerLocale: order.customer_locale,
        },
        settings,
      });
      await mailerAdapter.sendEmail({
        to: order.customer_email,
        subject: mail.subject,
        html: mail.html,
      });
    } catch (mailErr) {
      logger.error(
        { err: mailErr, requestId, orderCode: order.public_code },
        'Failed to send withdrawal acknowledgement email'
      );
    }
  }

  return {
    id: Number(requestId),
    status: 'PENDING',
    orderCode: order.public_code,
  };
}

export async function listAdminWithdrawals({ status, page = 1, limit = 12 }) {
  const { rows, total } = await repo.listAdminWithdrawals(getPool(), { status, page, limit });
  return {
    items: rows.map(mapWithdrawalRow),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function updateAdminWithdrawal(id, { status, resolutionNotes }, { adminId, ip }) {
  await withTransaction(async (conn) => {
    const existing = await repo.findWithdrawalById(conn, id, true);
    if (!existing) {
      throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Withdrawal request not found');
    }

    await repo.updateWithdrawalStatus(conn, {
      id: existing.id,
      status,
      resolvedBy: adminId,
      resolutionNotes: resolutionNotes || null,
    });

    await recordAuditLog(conn, {
      adminId,
      action: 'WITHDRAWAL_STATUS_UPDATE',
      entity: 'withdrawal_request',
      entityId: existing.id,
      beforeData: {
        status: existing.status,
        resolutionNotes: existing.resolution_notes || null,
      },
      afterData: {
        status,
        resolutionNotes: resolutionNotes || null,
      },
      ip,
    });
  });

  const updated = await repo.findWithdrawalById(getPool(), id);
  return mapWithdrawalRow(updated);
}
