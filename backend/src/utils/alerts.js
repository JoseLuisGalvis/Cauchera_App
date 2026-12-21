import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { renderAdminAlertEmail } from '../emails/templates.js';
import { getPublicSettings } from '../modules/settings/settings.service.js';

export async function notifyAdminAlert({ mailerAdapter, alertType, summary, details = {} }) {
  if (!mailerAdapter) return { sent: false };
  try {
    const settings = await getPublicSettings();
    const recipient = settings?.contactEmail || env.SMTP_FROM_EMAIL;
    if (!recipient) return { sent: false };

    const mail = renderAdminAlertEmail({ alertType, summary, details, settings });
    await mailerAdapter.sendEmail({
      to: recipient,
      subject: mail.subject,
      html: mail.html,
    });
    return { sent: true };
  } catch (err) {
    logger.error({ err, alertType, summary }, 'Failed to dispatch operational admin alert email');
    return { sent: false };
  }
}
