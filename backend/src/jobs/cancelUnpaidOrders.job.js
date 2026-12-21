import { withTransaction } from '../config/db.js';
import { BUSINESS_DEFAULTS } from '../config/constants.js';
import { logger } from '../config/logger.js';
import * as ordersRepo from '../modules/orders/orders.repository.js';

/**
 * RN-08: Cancels PENDING_PAYMENT orders older than 60 minutes without payment or whose
 * last payment was rejected/cancelled. Keeps orders whose latest payment is `in_process`.
 */
export async function runCancelUnpaidOrdersJob({
  expiryMinutes = BUSINESS_DEFAULTS.PAYMENT_EXPIRY_MINUTES,
} = {}) {
  const candidates = await ordersRepo.findUnpaidExpiredOrders(expiryMinutes);
  let cancelledCount = 0;
  let skippedInProcess = 0;

  for (const row of candidates) {
    const latestMpStatus = String(row.latest_mp_status || '').toLowerCase();
    if (latestMpStatus === 'in_process' || latestMpStatus === 'authorized') {
      skippedInProcess += 1;
      continue;
    }

    const cancelled = await withTransaction((conn) =>
      ordersRepo.cancelUnpaidOrder(
        conn,
        row.id,
        `Cancelled automatically: unpaid after ${expiryMinutes} minutes (RN-08)`
      )
    );
    if (cancelled) cancelledCount += 1;
  }

  logger.info(
    { checked: candidates.length, cancelledCount, skippedInProcess },
    'Completed cancelUnpaidOrders job'
  );
  return { checked: candidates.length, cancelledCount, skippedInProcess };
}
