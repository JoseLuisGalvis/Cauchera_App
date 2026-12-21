import crypto from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { WebhookSignatureValidator } from 'mercadopago';
import {
  generateAccessToken,
  generatePickupCode,
  hashAccessToken,
  verifyAccessTokenHash,
} from '../src/utils/tokens.js';
import { mapMercadoPagoStatus } from '../src/modules/payments/payments.service.js';
import { renderNoStockApologyEmail, renderPaymentConfirmedEmail } from '../src/emails/templates.js';

describe('E8 Tokens, Mercado Pago status map, SDK webhook validator & email templates', () => {
  it('generates 8-char pickup codes strictly excluding 0, O, 1 and I (RN-10)', () => {
    for (let i = 0; i < 50; i += 1) {
      const code = generatePickupCode();
      expect(code).toHaveLength(8);
      expect(code).not.toMatch(/[0O1I]/);
    }
  });

  it('hashes 32-byte access tokens and verifies in constant time', () => {
    const token = generateAccessToken();
    expect(token).toHaveLength(64);
    const hash = hashAccessToken(token);
    expect(hash).toHaveLength(64);
    expect(verifyAccessTokenHash(token, hash)).toBe(true);
    expect(verifyAccessTokenHash('wrong-token', hash)).toBe(false);
  });

  it('maps every Mercado Pago status according to Section 7', () => {
    expect(mapMercadoPagoStatus('approved')).toBe('APPROVED');
    expect(mapMercadoPagoStatus('pending')).toBe('PENDING');
    expect(mapMercadoPagoStatus('in_process')).toBe('PENDING');
    expect(mapMercadoPagoStatus('authorized')).toBe('PENDING');
    expect(mapMercadoPagoStatus('rejected')).toBe('REJECTED');
    expect(mapMercadoPagoStatus('cancelled')).toBe('CANCELLED');
    expect(mapMercadoPagoStatus('refunded')).toBe('REFUNDED');
    expect(mapMercadoPagoStatus('charged_back')).toBe('REFUNDED');
  });

  it('validates real HMAC-SHA256 x-signature using official SDK WebhookSignatureValidator', () => {
    const secret = 'test-webhook-secret-key';
    const dataId = '123456789';
    const xRequestId = 'req-abc-123';
    const ts = String(Math.floor(Date.now() / 1000));
    const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
    const v1 = crypto.createHmac('sha256', secret).update(manifest).digest('hex');

    expect(() =>
      WebhookSignatureValidator.validate({
        xSignature: `ts=${ts},v1=${v1}`,
        xRequestId,
        dataId,
        secret,
        toleranceSeconds: 300,
      })
    ).not.toThrow();

    expect(() =>
      WebhookSignatureValidator.validate({
        xSignature: `ts=${ts},v1=deadbeef`,
        xRequestId,
        dataId,
        secret,
        toleranceSeconds: 300,
      })
    ).toThrow();
  });

  it('renders payment confirmed and RN-06 apology emails in ES and EN escaping HTML', () => {
    const baseOrder = {
      publicCode: 'MC-ABCD2345',
      customerFirstName: '<b>Juan</b>',
      pickupCode: 'K7M9P3Q4',
      total: 198000,
      customerLocale: 'es',
    };
    const items = [
      {
        productName: 'Bridgestone Turanza',
        tireSize: '205/55 R16 91V',
        quantity: 1,
        lineTotal: 198000,
      },
    ];

    const esEmail = renderPaymentConfirmedEmail({ order: baseOrder, items, settings: {} });
    expect(esEmail.subject).toContain('Pago confirmado');
    expect(esEmail.html).toContain('K7M9P3Q4');
    expect(esEmail.html).toContain('&lt;b&gt;Juan&lt;/b&gt;');

    const enEmail = renderPaymentConfirmedEmail({
      order: { ...baseOrder, customerLocale: 'en' },
      items,
      settings: {},
    });
    expect(enEmail.subject).toContain('Payment confirmed');

    const apology = renderNoStockApologyEmail({ order: baseOrder, settings: {} });
    expect(apology.subject).toContain('Reembolso total');
  });
});
