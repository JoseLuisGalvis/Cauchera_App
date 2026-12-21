import cron from 'node-cron';
import { logger } from '../config/logger.js';
import { runCancelUnpaidOrdersJob } from './cancelUnpaidOrders.job.js';
import { runPickupRemindersJob } from './pickupReminders.job.js';
import { runReconcilePaymentsJob } from './reconcilePayments.job.js';

export function startScheduledJobs({ mpAdapter, mailerAdapter }) {
  const tasks = [];

  tasks.push(
    cron.schedule('*/15 * * * *', () => {
      runReconcilePaymentsJob({ mpAdapter, mailerAdapter }).catch((err) =>
        logger.error({ err }, 'Scheduled reconcilePayments job failed')
      );
    })
  );

  tasks.push(
    cron.schedule('*/15 * * * *', () => {
      runCancelUnpaidOrdersJob().catch((err) =>
        logger.error({ err }, 'Scheduled cancelUnpaidOrders job failed')
      );
    })
  );

  tasks.push(
    cron.schedule('0 * * * *', () => {
      runPickupRemindersJob({ mailerAdapter }).catch((err) =>
        logger.error({ err }, 'Scheduled pickupReminders job failed')
      );
    })
  );

  logger.info('Scheduled background jobs initialized (payments/15m, pickup reminders/1h)');
  return () => {
    for (const task of tasks) {
      task.stop();
    }
  };
}
