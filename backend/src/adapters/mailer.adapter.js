import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

function isConfiguredSmtp() {
  return Boolean(
    env.SMTP_USER &&
    env.SMTP_PASS &&
    !env.SMTP_USER.includes('[[DATO') &&
    !env.SMTP_PASS.includes('[[DATO')
  );
}

export function createMailerAdapter() {
  let transporter = null;

  function getTransporter() {
    if (!transporter) {
      transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      });
    }
    return transporter;
  }

  return {
    async sendEmail({ to, subject, html }) {
      if (!isConfiguredSmtp()) {
        logger.info({ to, subject }, 'SMTP credentials not configured — email logged only');
        return { skipped: true };
      }

      const info = await getTransporter().sendMail({
        from: `"${env.SMTP_FROM_NAME}" <${env.SMTP_FROM_EMAIL}>`,
        to,
        subject,
        html,
      });

      logger.info({ messageId: info.messageId, to, subject }, 'Transactional email sent via Brevo');
      return { skipped: false, messageId: info.messageId };
    },
  };
}
