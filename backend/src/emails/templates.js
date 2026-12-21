function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatArs(amount) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
}

function formatDeadlineDate(date, isEn) {
  return new Intl.DateTimeFormat(isEn ? 'en-US' : 'es-AR', {
    dateStyle: 'long',
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(date instanceof Date ? date : new Date(date));
}

function wrapLayout({ title, bodyHtml, tradeName, address, lang = 'es' }) {
  return `<!doctype html>
<html lang="${lang === 'en' ? 'en' : 'es'}">
<body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
    <tr>
      <td style="background:#1e293b;padding:20px 24px;color:#ffffff;">
        <strong style="font-size:18px;color:#f2b705;">${escapeHtml(tradeName || 'Mi Caucho')}</strong>
        <div style="font-size:14px;color:#e2e8f0;margin-top:4px;">${escapeHtml(title)}</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;font-size:15px;line-height:1.55;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="background:#f8fafc;padding:16px 24px;font-size:12px;color:#475569;border-top:1px solid #e2e8f0;">
        ${escapeHtml(tradeName || 'Mi Caucho')} · ${escapeHtml(address || 'CABA, Argentina')}
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderPaymentConfirmedEmail({ order, items, settings }) {
  const isEn = order.customerLocale === 'en';
  const subject = isEn
    ? `Payment confirmed — Order ${order.publicCode} | Mi Caucho`
    : `Pago confirmado — Pedido ${order.publicCode} | Mi Caucho`;

  const itemsHtml = items
    .map(
      (i) =>
        `<li>${escapeHtml(i.quantity)}x ${escapeHtml(i.productName)} (${escapeHtml(i.tireSize)}) — <strong>${escapeHtml(formatArs(i.lineTotal))}</strong></li>`
    )
    .join('');

  const bodyHtml = isEn
    ? `<p>Hi ${escapeHtml(order.customerFirstName)},</p>
       <p>We confirmed your payment for order <strong>${escapeHtml(order.publicCode)}</strong>.</p>
       <div style="background:#fef9c3;border:1px solid #f2b705;border-radius:8px;padding:16px;text-align:center;margin:20px 0;">
         <div style="font-size:12px;text-transform:uppercase;color:#475569;">Your pickup code</div>
         <div style="font-size:28px;font-weight:700;letter-spacing:4px;margin-top:4px;">${escapeHtml(order.pickupCode)}</div>
       </div>
       <p>Please wait for our <strong>"Ready for pickup"</strong> email before coming to the store. You will need this code and your ID (DNI).</p>
       <ul>${itemsHtml}</ul>
       <p><strong>Total paid:</strong> ${escapeHtml(formatArs(order.total))}</p>`
    : `<p>Hola ${escapeHtml(order.customerFirstName)},</p>
       <p>Confirmamos tu pago del pedido <strong>${escapeHtml(order.publicCode)}</strong>.</p>
       <div style="background:#fef9c3;border:1px solid #f2b705;border-radius:8px;padding:16px;text-align:center;margin:20px 0;">
         <div style="font-size:12px;text-transform:uppercase;color:#475569;">Tu código de retiro</div>
         <div style="font-size:28px;font-weight:700;letter-spacing:4px;margin-top:4px;">${escapeHtml(order.pickupCode)}</div>
       </div>
       <p>Aguardá nuestro email de <strong>"Disponible para retirar"</strong> antes de acercarte al local. Para retirar vas a necesitar este código y tu DNI.</p>
       <ul>${itemsHtml}</ul>
       <p><strong>Total abonado:</strong> ${escapeHtml(formatArs(order.total))}</p>`;

  const html = wrapLayout({
    title: subject,
    bodyHtml,
    tradeName: settings?.tradeName,
    address: settings?.address,
    lang: isEn ? 'en' : 'es',
  });

  return { subject, html };
}

export function renderNoStockApologyEmail({ order, settings }) {
  const isEn = order.customerLocale === 'en';
  const subject = isEn
    ? `Order ${order.publicCode} cancelled — Automatic full refund | Mi Caucho`
    : `Pedido ${order.publicCode} cancelado — Reembolso total automático | Mi Caucho`;

  const bodyHtml = isEn
    ? `<p>Hi ${escapeHtml(order.customerFirstName)},</p>
       <p>We are very sorry: the last unit of one of the tires in your order <strong>${escapeHtml(order.publicCode)}</strong> was sold moments before your payment was confirmed.</p>
       <p>Your order has been cancelled and we immediately requested a <strong>full refund of ${escapeHtml(formatArs(order.total))}</strong> through Mercado Pago.</p>
       <p>If you have any questions, contact us at ${escapeHtml(settings?.contactEmail || 'contacto@micaucho.example')}.</p>`
    : `<p>Hola ${escapeHtml(order.customerFirstName)},</p>
       <p>Te pedimos disculpas: la última unidad de uno de los cauchos de tu pedido <strong>${escapeHtml(order.publicCode)}</strong> se vendió instantes antes de acreditarse tu pago.</p>
       <p>Cancelamos el pedido y solicitamos de inmediato el <strong>reembolso total de ${escapeHtml(formatArs(order.total))}</strong> a través de Mercado Pago.</p>
       <p>Ante cualquier consulta podés escribirnos a ${escapeHtml(settings?.contactEmail || 'contacto@micaucho.example')}.</p>`;

  const html = wrapLayout({
    title: subject,
    bodyHtml,
    tradeName: settings?.tradeName,
    address: settings?.address,
    lang: isEn ? 'en' : 'es',
  });

  return { subject, html };
}

export function renderReadyForPickupEmail({ order, items, settings, deadlineDate }) {
  const isEn = order.customerLocale === 'en';
  const subject = isEn
    ? `Ready for pickup — Order ${order.publicCode} | Mi Caucho`
    : `Disponible para retirar — Pedido ${order.publicCode} | Mi Caucho`;

  const hours = isEn ? settings?.pickupHoursEn : settings?.pickupHoursEs;
  const deadlineStr = formatDeadlineDate(deadlineDate, isEn);
  const mapsLink = settings?.mapsUrl
    ? `<p><a href="${escapeHtml(settings.mapsUrl)}" style="color:#1d4ed8;font-weight:600;">${isEn ? 'Open location in Google Maps' : 'Ver ubicación en Google Maps'}</a></p>`
    : '';

  const itemsHtml = items
    .map(
      (i) =>
        `<li>${escapeHtml(i.quantity)}x ${escapeHtml(i.productName)} (${escapeHtml(i.tireSize)})</li>`
    )
    .join('');

  const bodyHtml = isEn
    ? `<p>Hi ${escapeHtml(order.customerFirstName)},</p>
       <p>Your order <strong>${escapeHtml(order.publicCode)}</strong> is now <strong>ready for pickup</strong> at our store!</p>
       <div style="background:#fef9c3;border:1px solid #f2b705;border-radius:8px;padding:16px;text-align:center;margin:20px 0;">
         <div style="font-size:12px;text-transform:uppercase;color:#475569;">Pickup code</div>
         <div style="font-size:28px;font-weight:700;letter-spacing:4px;margin-top:4px;">${escapeHtml(order.pickupCode)}</div>
       </div>
       <p><strong>Store address:</strong> ${escapeHtml(settings?.address || 'CABA, Argentina')}</p>
       <p><strong>Pickup hours:</strong> ${escapeHtml(hours || '')}</p>
       ${mapsLink}
       <p><strong>Pickup deadline:</strong> ${escapeHtml(deadlineStr)} (7 calendar days).</p>
       <p>Please bring your <strong>ID (DNI)</strong> and the pickup code above.</p>
       <ul>${itemsHtml}</ul>`
    : `<p>Hola ${escapeHtml(order.customerFirstName)},</p>
       <p>¡Tu pedido <strong>${escapeHtml(order.publicCode)}</strong> ya está <strong>disponible para retirar</strong> en nuestro local!</p>
       <div style="background:#fef9c3;border:1px solid #f2b705;border-radius:8px;padding:16px;text-align:center;margin:20px 0;">
         <div style="font-size:12px;text-transform:uppercase;color:#475569;">Código de retiro</div>
         <div style="font-size:28px;font-weight:700;letter-spacing:4px;margin-top:4px;">${escapeHtml(order.pickupCode)}</div>
       </div>
       <p><strong>Dirección de retiro:</strong> ${escapeHtml(settings?.address || 'CABA, Argentina')}</p>
       <p><strong>Horarios de atención:</strong> ${escapeHtml(hours || '')}</p>
       ${mapsLink}
       <p><strong>Plazo de retiro:</strong> hasta el ${escapeHtml(deadlineStr)} (7 días corridos).</p>
       <p>Recordá presentar tu <strong>DNI</strong> y el código de retiro en mostrador.</p>
       <ul>${itemsHtml}</ul>`;

  const html = wrapLayout({
    title: subject,
    bodyHtml,
    tradeName: settings?.tradeName,
    address: settings?.address,
    lang: isEn ? 'en' : 'es',
  });

  return { subject, html };
}

export function renderPickupReminderEmail({ order, settings, deadlineDate }) {
  const isEn = order.customerLocale === 'en';
  const subject = isEn
    ? `Reminder: pick up your order ${order.publicCode} soon | Mi Caucho`
    : `Recordatorio: te quedan pocos días para retirar tu pedido ${order.publicCode} | Mi Caucho`;

  const hours = isEn ? settings?.pickupHoursEn : settings?.pickupHoursEs;
  const deadlineStr = formatDeadlineDate(deadlineDate, isEn);

  const bodyHtml = isEn
    ? `<p>Hi ${escapeHtml(order.customerFirstName)},</p>
       <p>This is a friendly reminder that your order <strong>${escapeHtml(order.publicCode)}</strong> is waiting for pickup at our store.</p>
       <div style="background:#fef9c3;border:1px solid #f2b705;border-radius:8px;padding:16px;text-align:center;margin:20px 0;">
         <div style="font-size:12px;text-transform:uppercase;color:#475569;">Pickup code</div>
         <div style="font-size:28px;font-weight:700;letter-spacing:4px;margin-top:4px;">${escapeHtml(order.pickupCode)}</div>
       </div>
       <p><strong>Pickup deadline:</strong> ${escapeHtml(deadlineStr)}.</p>
       <p><strong>Address:</strong> ${escapeHtml(settings?.address || 'CABA, Argentina')}</p>
       <p><strong>Hours:</strong> ${escapeHtml(hours || '')}</p>
       <p>Remember to bring your ID (DNI) and your pickup code.</p>`
    : `<p>Hola ${escapeHtml(order.customerFirstName)},</p>
       <p>Te recordamos que tu pedido <strong>${escapeHtml(order.publicCode)}</strong> sigue disponible para retirar en nuestro local.</p>
       <div style="background:#fef9c3;border:1px solid #f2b705;border-radius:8px;padding:16px;text-align:center;margin:20px 0;">
         <div style="font-size:12px;text-transform:uppercase;color:#475569;">Código de retiro</div>
         <div style="font-size:28px;font-weight:700;letter-spacing:4px;margin-top:4px;">${escapeHtml(order.pickupCode)}</div>
       </div>
       <p><strong>Fecha límite de retiro:</strong> ${escapeHtml(deadlineStr)}.</p>
       <p><strong>Dirección:</strong> ${escapeHtml(settings?.address || 'CABA, Argentina')}</p>
       <p><strong>Horarios:</strong> ${escapeHtml(hours || '')}</p>
       <p>Recordá acercarte con tu DNI y el código de retiro.</p>`;

  const html = wrapLayout({
    title: subject,
    bodyHtml,
    tradeName: settings?.tradeName,
    address: settings?.address,
    lang: isEn ? 'en' : 'es',
  });

  return { subject, html };
}

export function renderOrderCancelledEmail({ order, settings, refunded = false, reason = '' }) {
  const isEn = order.customerLocale === 'en';
  const subject = isEn
    ? `Order ${order.publicCode} cancelled | Mi Caucho`
    : `Pedido ${order.publicCode} cancelado | Mi Caucho`;

  const refundLine = refunded
    ? isEn
      ? `<p>We processed a <strong>full refund of ${escapeHtml(formatArs(order.total))}</strong> through Mercado Pago. Accreditation time depends on your payment method.</p>`
      : `<p>Emitimos el <strong>reembolso total de ${escapeHtml(formatArs(order.total))}</strong> a través de Mercado Pago. El plazo de acreditación depende de tu medio de pago.</p>`
    : '';

  const reasonLine = reason
    ? `<p><strong>${isEn ? 'Reason' : 'Motivo'}:</strong> ${escapeHtml(reason)}</p>`
    : '';

  const bodyHtml = isEn
    ? `<p>Hi ${escapeHtml(order.customerFirstName)},</p>
       <p>Your order <strong>${escapeHtml(order.publicCode)}</strong> has been cancelled.</p>
       ${refundLine}
       ${reasonLine}
       <p>If you have any questions, contact us at ${escapeHtml(settings?.contactEmail || 'contacto@micaucho.example')}.</p>`
    : `<p>Hola ${escapeHtml(order.customerFirstName)},</p>
       <p>Te informamos que tu pedido <strong>${escapeHtml(order.publicCode)}</strong> fue cancelado.</p>
       ${refundLine}
       ${reasonLine}
       <p>Ante cualquier consulta podés escribirnos a ${escapeHtml(settings?.contactEmail || 'contacto@micaucho.example')}.</p>`;

  const html = wrapLayout({
    title: subject,
    bodyHtml,
    tradeName: settings?.tradeName,
    address: settings?.address,
    lang: isEn ? 'en' : 'es',
  });

  return { subject, html };
}

export function renderWithdrawalAckEmail({ requestId, order, settings }) {
  const isEn = order.customerLocale === 'en';
  const subject = isEn
    ? `Withdrawal request #${requestId} received — Order ${order.publicCode} | Mi Caucho`
    : `Constancia de arrepentimiento #${requestId} — Pedido ${order.publicCode} | Mi Caucho`;

  const bodyHtml = isEn
    ? `<p>Hi ${escapeHtml(order.customerFirstName)},</p>
       <p>We received your withdrawal request (<strong>#${escapeHtml(requestId)}</strong>) for order <strong>${escapeHtml(order.publicCode)}</strong> under Consumer Protection Law No. 24.240 (Art. 34).</p>
       <p>Our team will review it within 24 hours and contact you to coordinate the return/refund process through Mercado Pago.</p>
       <p>Contact: ${escapeHtml(settings?.contactEmail || 'contacto@micaucho.example')} · ${escapeHtml(settings?.phone || '')}</p>`
    : `<p>Hola ${escapeHtml(order.customerFirstName)},</p>
       <p>Registramos tu solicitud del Botón de Arrepentimiento (<strong>constancia #${escapeHtml(requestId)}</strong>) correspondiente al pedido <strong>${escapeHtml(order.publicCode)}</strong>, conforme al Art. 34 de la Ley 24.240 y Res. 424/2020.</p>
       <p>Nuestro equipo la revisará dentro de las próximas 24 horas y se pondrá en contacto para gestionar la cancelación o devolución y el reembolso por Mercado Pago.</p>
       <p>Contacto: ${escapeHtml(settings?.contactEmail || 'contacto@micaucho.example')} · ${escapeHtml(settings?.phone || '')}</p>`;

  const html = wrapLayout({
    title: subject,
    bodyHtml,
    tradeName: settings?.tradeName,
    address: settings?.address,
    lang: isEn ? 'en' : 'es',
  });

  return { subject, html };
}

export function renderAdminAlertEmail({ alertType, summary, details = {}, settings }) {
  const subject = `[ALERTA OPERATIVA] ${alertType} — Mi Caucho`;
  const rowsHtml = Object.entries(details)
    .map(
      ([k, v]) =>
        `<li><strong>${escapeHtml(k)}:</strong> ${escapeHtml(typeof v === 'object' ? JSON.stringify(v) : v)}</li>`
    )
    .join('');

  const bodyHtml = `<p><strong>Tipo de alerta:</strong> ${escapeHtml(alertType)}</p>
     <p>${escapeHtml(summary)}</p>
     ${rowsHtml ? `<ul>${rowsHtml}</ul>` : ''}
     <p style="font-size:13px;color:#475569;">Revisá el panel administrativo en <strong>/admin/orders?needsAttention=true</strong>.</p>`;

  const html = wrapLayout({
    title: subject,
    bodyHtml,
    tradeName: settings?.tradeName,
    address: settings?.address,
    lang: 'es',
  });

  return { subject, html };
}
