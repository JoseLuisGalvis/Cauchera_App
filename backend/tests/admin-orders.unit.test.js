import { describe, it, expect } from 'vitest';
import {
  canTransitionOrderStatus,
  computePickupDeadline,
} from '../src/modules/orders/adminOrders.service.js';
import {
  renderOrderCancelledEmail,
  renderPickupReminderEmail,
  renderReadyForPickupEmail,
} from '../src/emails/templates.js';

describe('E9 Order State Machine & Email Templates (Unit)', () => {
  it('enforces Section 7 order state transitions strictly', () => {
    // Valid transitions
    expect(canTransitionOrderStatus('PENDING_PAYMENT', 'PAID')).toBe(true);
    expect(canTransitionOrderStatus('PENDING_PAYMENT', 'CANCELLED')).toBe(true);
    expect(canTransitionOrderStatus('PAID', 'PREPARING')).toBe(true);
    expect(canTransitionOrderStatus('PAID', 'CANCELLED')).toBe(true);
    expect(canTransitionOrderStatus('PREPARING', 'READY_FOR_PICKUP')).toBe(true);
    expect(canTransitionOrderStatus('READY_FOR_PICKUP', 'DELIVERED')).toBe(true);
    expect(canTransitionOrderStatus('READY_FOR_PICKUP', 'CANCELLED')).toBe(true);

    // Invalid transitions
    expect(canTransitionOrderStatus('PENDING_PAYMENT', 'PREPARING')).toBe(false);
    expect(canTransitionOrderStatus('PENDING_PAYMENT', 'DELIVERED')).toBe(false);
    expect(canTransitionOrderStatus('PAID', 'READY_FOR_PICKUP')).toBe(false);
    expect(canTransitionOrderStatus('PAID', 'DELIVERED')).toBe(false);
    expect(canTransitionOrderStatus('PREPARING', 'DELIVERED')).toBe(false);
    expect(canTransitionOrderStatus('PREPARING', 'CANCELLED')).toBe(false);
    expect(canTransitionOrderStatus('DELIVERED', 'CANCELLED')).toBe(false);
    expect(canTransitionOrderStatus('DELIVERED', 'PAID')).toBe(false);
    expect(canTransitionOrderStatus('CANCELLED', 'PAID')).toBe(false);
    expect(canTransitionOrderStatus('UNKNOWN', 'PAID')).toBe(false);
  });

  it('computes pickup deadline as readyAt + 7 calendar days', () => {
    expect(computePickupDeadline(null)).toBeNull();
    const readyAt = new Date('2026-05-01T15:00:00.000Z');
    const deadline = computePickupDeadline(readyAt);
    expect(deadline.toISOString()).toBe('2026-05-08T15:00:00.000Z');
  });

  it('renders Ready for Pickup email in ES and EN with address, hours, maps and escaped fields', () => {
    const settings = {
      tradeName: 'Mi Caucho',
      address: 'Av. Parche 1200, CABA',
      mapsUrl: 'https://maps.google.com/?q=CABA',
      pickupHoursEs: 'Lun a Vie 8 a 19 h',
      pickupHoursEn: 'Mon to Fri 8 AM - 7 PM',
    };
    const items = [{ quantity: 2, productName: 'Bridgestone Turanza', tireSize: '205/55 R16 91V' }];
    const deadline = new Date('2026-05-08T15:00:00.000Z');

    const es = renderReadyForPickupEmail({
      order: {
        publicCode: 'MC-12345678',
        customerFirstName: 'José <script>',
        customerLocale: 'es',
        pickupCode: 'A7K9M2P4',
      },
      items,
      settings,
      deadlineDate: deadline,
    });
    expect(es.subject).toContain('Disponible para retirar');
    expect(es.html).toContain('A7K9M2P4');
    expect(es.html).toContain('Av. Parche 1200, CABA');
    expect(es.html).toContain('Lun a Vie 8 a 19 h');
    expect(es.html).toContain('https://maps.google.com/?q=CABA');
    expect(es.html).not.toContain('<script>');
    expect(es.html).toContain('&lt;script&gt;');

    const en = renderReadyForPickupEmail({
      order: {
        publicCode: 'MC-12345678',
        customerFirstName: 'Jane',
        customerLocale: 'en',
        pickupCode: 'A7K9M2P4',
      },
      items,
      settings,
      deadlineDate: deadline,
    });
    expect(en.subject).toContain('Ready for pickup');
    expect(en.html).toContain('Mon to Fri 8 AM - 7 PM');
    expect(en.html).toContain('7 calendar days');
  });

  it('renders Day-5 Reminder and Cancelled emails in ES and EN', () => {
    const settings = {
      tradeName: 'Mi Caucho',
      address: 'Av. Parche 1200, CABA',
      pickupHoursEs: 'Lun a Vie 8 a 19 h',
      pickupHoursEn: 'Mon to Fri 8 AM - 7 PM',
      contactEmail: 'contacto@micaucho.example',
    };
    const deadline = new Date('2026-05-08T15:00:00.000Z');

    const remEs = renderPickupReminderEmail({
      order: {
        publicCode: 'MC-REM12345',
        customerFirstName: 'Ana',
        customerLocale: 'es',
        pickupCode: 'B8C9D2E3',
      },
      settings,
      deadlineDate: deadline,
    });
    expect(remEs.subject).toContain('Recordatorio');
    expect(remEs.html).toContain('B8C9D2E3');

    const remEn = renderPickupReminderEmail({
      order: {
        publicCode: 'MC-REM12345',
        customerFirstName: 'Ana',
        customerLocale: 'en',
        pickupCode: 'B8C9D2E3',
      },
      settings,
      deadlineDate: deadline,
    });
    expect(remEn.subject).toContain('Reminder');
    expect(remEn.html).toContain('B8C9D2E3');

    const cancEs = renderOrderCancelledEmail({
      order: {
        publicCode: 'MC-CAN12345',
        customerFirstName: 'Carlos',
        customerLocale: 'es',
        total: 396000,
      },
      settings,
      refunded: true,
      reason: 'Solicitud cliente',
    });
    expect(cancEs.subject).toContain('cancelado');
    expect(cancEs.html).toContain('reembolso total');
    expect(cancEs.html).toContain('Solicitud cliente');

    const cancEn = renderOrderCancelledEmail({
      order: {
        publicCode: 'MC-CAN12345',
        customerFirstName: 'Carlos',
        customerLocale: 'en',
        total: 396000,
      },
      settings,
      refunded: true,
      reason: 'Customer request',
    });
    expect(cancEn.subject).toContain('cancelled');
    expect(cancEn.html).toContain('full refund');
    expect(cancEn.html).toContain('Customer request');
  });
});
