import { getPool } from '../config/db.js';
import { BUSINESS_DEFAULTS } from '../config/constants.js';
import { logger } from '../config/logger.js';
import { renderPickupReminderEmail } from '../emails/templates.js';
import { getPublicSettings } from '../modules/settings/settings.service.js';
import { computePickupDeadline } from '../modules/orders/adminOrders.service.js';
import * as ordersRepo from '../modules/orders/orders.repository.js';

export async function runPickupRemindersJob({ mailerAdapter } = {}) {
  const candidates = await ordersRepo.findOrdersNeedingDay5Reminder(
    BUSINESS_DEFAULTS.PICKUP_REMINDER_DAY
  );

  let remindersSent = 0;
  let reminderErrors = 0;

  if (candidates.length > 0 && mailerAdapter) {
    const settings = await getPublicSettings();
    const pool = getPool();

    for (const order of candidates) {
      const claimed = await ordersRepo.claimPickupReminderSent(pool, order.id);
      if (!claimed) continue;

      try {
        const deadlineDate = computePickupDeadline(order.ready_at);
        const email = renderPickupReminderEmail({
          order: {
            publicCode: order.public_code,
            customerFirstName: order.customer_first_name,
            customerLocale: order.customer_locale,
            pickupCode: order.pickup_code,
          },
          settings,
          deadlineDate,
        });
        await mailerAdapter.sendEmail({
          to: order.customer_email,
          subject: email.subject,
          html: email.html,
        });
        remindersSent += 1;
      } catch (err) {
        reminderErrors += 1;
        logger.error(
          { err, orderId: order.id, code: order.public_code },
          'Failed to send day-5 pickup reminder email'
        );
      }
    }
  }

  const expiredFlagged = await ordersRepo.flagExpiredPickups(
    BUSINESS_DEFAULTS.PICKUP_DEADLINE_DAYS
  );

  logger.info(
    {
      reminderCandidates: candidates.length,
      remindersSent,
      reminderErrors,
      expiredFlagged,
    },
    'Completed pickupReminders job'
  );

  return {
    reminderCandidates: candidates.length,
    remindersSent,
    reminderErrors,
    expiredFlagged,
  };
}
