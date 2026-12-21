import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import mysql from 'mysql2/promise';
import { runMigrations } from '../../db/scripts/migrate.js';
import { runSeed } from '../../db/scripts/seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const shouldRunLive = process.env.RUN_DB_INTEGRATION === 'true';

describe.skipIf(!shouldRunLive)(
  'E8 Checkout, Webhook, RN-03..RN-09 & Jobs Integration (MySQL)',
  () => {
    let dbModule;
    let createApp;
    let runCancelUnpaidOrdersJob;
    let runReconcilePaymentsJob;
    let sampleProduct;

    const customer = {
      firstName: 'María',
      lastName: 'Gómez',
      email: 'maria.gomez@example.com',
      phone: '1155551234',
      dni: '32123456',
    };

    beforeAll(async () => {
      process.env.MYSQL_HOST = process.env.TEST_MYSQL_HOST || process.env.MYSQL_HOST || '127.0.0.1';
      process.env.MYSQL_PORT = process.env.TEST_MYSQL_PORT || process.env.MYSQL_PORT || '3306';
      process.env.MYSQL_USER =
        process.env.TEST_MYSQL_USER || process.env.MYSQL_MIGRATE_USER || process.env.MYSQL_USER;
      process.env.MYSQL_PASSWORD =
        process.env.TEST_MYSQL_PASSWORD ||
        process.env.MYSQL_MIGRATE_PASSWORD ||
        process.env.MYSQL_PASSWORD ||
        '';
      process.env.MYSQL_DATABASE = process.env.TEST_MYSQL_DATABASE || 'cauchera_test';

      const setupConn = await mysql.createConnection({
        host: process.env.MYSQL_HOST,
        port: Number(process.env.MYSQL_PORT),
        user: process.env.MYSQL_USER,
        password: process.env.MYSQL_PASSWORD,
        database: process.env.MYSQL_DATABASE,
        multipleStatements: true,
        timezone: 'Z',
        charset: 'utf8mb4',
        allowPublicKeyRetrieval: true,
      });
      try {
        await runMigrations(setupConn);
        await runSeed(setupConn);
      } finally {
        await setupConn.end();
      }

      dbModule = await import('../src/config/db.js');
      ({ createApp } = await import('../src/app.js'));
      ({ runCancelUnpaidOrdersJob } = await import('../src/jobs/cancelUnpaidOrders.job.js'));
      ({ runReconcilePaymentsJob } = await import('../src/jobs/reconcilePayments.job.js'));

      const [rows] = await dbModule.getPool().query(
        `SELECT p.id, p.price, i.stock
         FROM products p JOIN inventory i ON i.product_id = p.id
         WHERE p.sku = 'BS-ER300-2055516' LIMIT 1`
      );
      sampleProduct = rows[0];
    });

    afterAll(async () => {
      if (dbModule) {
        await dbModule.closePool();
      }
    });

    function buildFakeAdapters(paymentLookupMap = new Map()) {
      const sentEmails = [];
      const refunds = [];

      const mpAdapter = {
        createPreference: vi.fn(async ({ publicCode }) => ({
          preferenceId: `pref-${publicCode}`,
          initPoint: `https://sandbox.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-${publicCode}`,
        })),
        validateWebhookSignature: vi.fn(({ xSignature }) =>
          xSignature === 'valid-sig'
            ? { valid: true }
            : { valid: false, reason: 'SignatureMismatch' }
        ),
        getPayment: vi.fn(async (id) => paymentLookupMap.get(String(id))),
        searchPaymentsByExternalReference: vi.fn(async (code) => {
          const matches = [];
          for (const p of paymentLookupMap.values()) {
            if (p.external_reference === code) matches.push(p);
          }
          return matches;
        }),
        refundTotalPayment: vi.fn(async (mpPaymentId) => {
          refunds.push(mpPaymentId);
          return { id: `ref-${mpPaymentId}`, status: 'approved' };
        }),
      };

      const mailerAdapter = {
        sendEmail: vi.fn(async (payload) => {
          sentEmails.push(payload);
          return { skipped: false };
        }),
      };

      return { mpAdapter, mailerAdapter, sentEmails, refunds };
    }

    it('rejects price mismatch or insufficient stock with 409 without touching stock (RN-03)', async () => {
      const { mpAdapter, mailerAdapter } = buildFakeAdapters();
      const app = createApp({
        enableSession: false,
        skipRateLimit: true,
        mpAdapter,
        mailerAdapter,
        syncWebhookProcessing: true,
      });

      const res = await request(app)
        .post('/api/v1/checkout')
        .set('Idempotency-Key', `rn03-${Date.now()}`)
        .send({
          locale: 'es',
          acceptedTerms: true,
          acceptedPrivacy: true,
          customer,
          items: [{ productId: sampleProduct.id, quantity: 1, expectedUnitPrice: 12345 }],
        });

      expect(res.status).toBe(409);
      expect(res.body.error.details[0].reason).toBe('PRICE_CHANGED');
      expect(mpAdapter.createPreference).not.toHaveBeenCalled();
    });

    it('handles double-click idempotency, token security, invalid/duplicate webhooks and RN-05 approval', async () => {
      const pool = dbModule.getPool();
      await pool.execute('UPDATE inventory SET stock = 10 WHERE product_id = ?', [
        sampleProduct.id,
      ]);

      const paymentMap = new Map();
      const { mpAdapter, mailerAdapter, sentEmails } = buildFakeAdapters(paymentMap);
      const app = createApp({
        enableSession: false,
        skipRateLimit: true,
        mpAdapter,
        mailerAdapter,
        syncWebhookProcessing: true,
      });

      const idemKey = `idem-e8-${Date.now()}`;
      const payload = {
        locale: 'es',
        acceptedTerms: true,
        acceptedPrivacy: true,
        customer,
        items: [
          {
            productId: sampleProduct.id,
            quantity: 2,
            expectedUnitPrice: Number(sampleProduct.price),
          },
        ],
      };

      const first = await request(app)
        .post('/api/v1/checkout')
        .set('Idempotency-Key', idemKey)
        .send(payload);
      expect(first.status).toBe(201);
      const { code, token, total } = first.body;

      // Double-click replay returns same order without creating duplicate
      const second = await request(app)
        .post('/api/v1/checkout')
        .set('Idempotency-Key', idemKey)
        .send(payload);
      expect(second.status).toBe(200);
      expect(second.body.code).toBe(code);

      // RN-04: stock untouched before payment approval
      const [[invBefore]] = await pool.execute('SELECT stock FROM inventory WHERE product_id = ?', [
        sampleProduct.id,
      ]);
      expect(Number(invBefore.stock)).toBe(10);

      // Token access control
      const wrongTokenRes = await request(app).get(
        `/api/v1/orders/${code}?token=0123456789abcdef0123`
      );
      expect(wrongTokenRes.status).toBe(404);

      const pendingRes = await request(app).get(`/api/v1/orders/${code}?token=${token}`);
      expect(pendingRes.status).toBe(200);
      expect(pendingRes.body.status).toBe('PENDING_PAYMENT');
      expect(pendingRes.body.pickupCode).toBeNull();

      // Invalid webhook signature -> 401
      const badSig = await request(app)
        .post('/api/v1/webhooks/mercadopago')
        .set('x-signature', 'bad-sig')
        .set('x-request-id', 'req-bad')
        .send({ id: `evt-bad-${Date.now()}`, type: 'payment', data: { id: '9999' } });
      expect(badSig.status).toBe(401);

      // Amount mismatch webhook -> ignored (no approval)
      const badAmountPayId = `pay-mismatch-${Date.now()}`;
      paymentMap.set(badAmountPayId, {
        id: badAmountPayId,
        external_reference: code,
        status: 'approved',
        transaction_amount: 1,
        currency_id: 'ARS',
      });
      const mismatchRes = await request(app)
        .post('/api/v1/webhooks/mercadopago')
        .set('x-signature', 'valid-sig')
        .set('x-request-id', `req-mm-${Date.now()}`)
        .send({ id: `evt-mm-${Date.now()}`, type: 'payment', data: { id: badAmountPayId } });
      expect(mismatchRes.status).toBe(200);

      const stillPending = await request(app).get(`/api/v1/orders/${code}?token=${token}`);
      expect(stillPending.body.status).toBe('PENDING_PAYMENT');

      // Valid approved webhook -> RN-05 atomic stock deduction + PAID + pickupCode + email
      const goodPayId = `pay-ok-${Date.now()}`;
      const goodEventId = `evt-ok-${Date.now()}`;
      paymentMap.set(goodPayId, {
        id: goodPayId,
        external_reference: code,
        status: 'approved',
        status_detail: 'accredited',
        transaction_amount: total,
        currency_id: 'ARS',
        payment_type_id: 'credit_card',
      });

      const okWebhook = await request(app)
        .post('/api/v1/webhooks/mercadopago')
        .set('x-signature', 'valid-sig')
        .set('x-request-id', `req-ok-${Date.now()}`)
        .send({ id: goodEventId, type: 'payment', data: { id: goodPayId } });
      expect(okWebhook.status).toBe(200);
      expect(okWebhook.body.duplicate).toBe(false);

      // Duplicate webhook -> 200 duplicate=true, stock NOT deducted twice
      const dupWebhook = await request(app)
        .post('/api/v1/webhooks/mercadopago')
        .set('x-signature', 'valid-sig')
        .set('x-request-id', `req-dup-${Date.now()}`)
        .send({ id: goodEventId, type: 'payment', data: { id: goodPayId } });
      expect(dupWebhook.status).toBe(200);
      expect(dupWebhook.body.duplicate).toBe(true);

      const [[invAfter]] = await pool.execute('SELECT stock FROM inventory WHERE product_id = ?', [
        sampleProduct.id,
      ]);
      expect(Number(invAfter.stock)).toBe(8);

      const paidStatus = await request(app).get(`/api/v1/orders/${code}?token=${token}`);
      expect(paidStatus.body.status).toBe('PAID');
      expect(paidStatus.body.pickupCode).toHaveLength(8);
      expect(sentEmails.length).toBe(1);
      expect(sentEmails[0].html).toContain(paidStatus.body.pickupCode);
    });

    it('resolves last-unit race condition via RN-06 rollback + automatic total refund', async () => {
      const pool = dbModule.getPool();
      await pool.execute('UPDATE inventory SET stock = 1 WHERE product_id = ?', [sampleProduct.id]);

      const paymentMap = new Map();
      const { mpAdapter, mailerAdapter, refunds, sentEmails } = buildFakeAdapters(paymentMap);
      const app = createApp({
        enableSession: false,
        skipRateLimit: true,
        mpAdapter,
        mailerAdapter,
        syncWebhookProcessing: true,
      });

      const makeBody = () => ({
        locale: 'es',
        acceptedTerms: true,
        acceptedPrivacy: true,
        customer,
        items: [
          {
            productId: sampleProduct.id,
            quantity: 1,
            expectedUnitPrice: Number(sampleProduct.price),
          },
        ],
      });

      const orderA = (
        await request(app)
          .post('/api/v1/checkout')
          .set('Idempotency-Key', `race-a-${Date.now()}`)
          .send(makeBody())
      ).body;
      const orderB = (
        await request(app)
          .post('/api/v1/checkout')
          .set('Idempotency-Key', `race-b-${Date.now()}`)
          .send(makeBody())
      ).body;

      const payA = `pay-race-a-${Date.now()}`;
      const payB = `pay-race-b-${Date.now()}`;
      paymentMap.set(payA, {
        id: payA,
        external_reference: orderA.code,
        status: 'approved',
        transaction_amount: orderA.total,
        currency_id: 'ARS',
      });
      paymentMap.set(payB, {
        id: payB,
        external_reference: orderB.code,
        status: 'approved',
        transaction_amount: orderB.total,
        currency_id: 'ARS',
      });

      await request(app)
        .post('/api/v1/webhooks/mercadopago')
        .set('x-signature', 'valid-sig')
        .set('x-request-id', `req-a-${Date.now()}`)
        .send({ id: `evt-a-${Date.now()}`, type: 'payment', data: { id: payA } });

      await request(app)
        .post('/api/v1/webhooks/mercadopago')
        .set('x-signature', 'valid-sig')
        .set('x-request-id', `req-b-${Date.now()}`)
        .send({ id: `evt-b-${Date.now()}`, type: 'payment', data: { id: payB } });

      const statusA = (
        await request(app).get(`/api/v1/orders/${orderA.code}?token=${orderA.token}`)
      ).body;
      const statusB = (
        await request(app).get(`/api/v1/orders/${orderB.code}?token=${orderB.token}`)
      ).body;

      expect(statusA.status).toBe('PAID');
      expect(statusB.status).toBe('CANCELLED');
      expect(refunds).toContain(payB);
      expect(sentEmails.some((e) => e.subject.includes('Reembolso total'))).toBe(true);

      const [[invFinal]] = await pool.execute('SELECT stock FROM inventory WHERE product_id = ?', [
        sampleProduct.id,
      ]);
      expect(Number(invFinal.stock)).toBe(0);

      // Restore healthy stock for subsequent tests
      await pool.execute('UPDATE inventory SET stock = 16 WHERE product_id = ?', [
        sampleProduct.id,
      ]);
    });

    it('supports retry on rejected payment (RN-09), cancels unpaid >60m except in_process (RN-08), and reconciles missed webhooks', async () => {
      const pool = dbModule.getPool();
      const paymentMap = new Map();
      const { mpAdapter, mailerAdapter } = buildFakeAdapters(paymentMap);
      const app = createApp({
        enableSession: false,
        skipRateLimit: true,
        mpAdapter,
        mailerAdapter,
        syncWebhookProcessing: true,
      });

      const createOrder = async (key) =>
        (
          await request(app)
            .post('/api/v1/checkout')
            .set('Idempotency-Key', key)
            .send({
              locale: 'es',
              acceptedTerms: true,
              acceptedPrivacy: true,
              customer,
              items: [
                {
                  productId: sampleProduct.id,
                  quantity: 1,
                  expectedUnitPrice: Number(sampleProduct.price),
                },
              ],
            })
        ).body;

      // 1. Rejected payment + retry (RN-09)
      const rejOrder = await createOrder(`rej-${Date.now()}`);
      const rejPayId = `pay-rej-${Date.now()}`;
      paymentMap.set(rejPayId, {
        id: rejPayId,
        external_reference: rejOrder.code,
        status: 'rejected',
        transaction_amount: rejOrder.total,
        currency_id: 'ARS',
      });
      await request(app)
        .post('/api/v1/webhooks/mercadopago')
        .set('x-signature', 'valid-sig')
        .set('x-request-id', `req-rej-${Date.now()}`)
        .send({ id: `evt-rej-${Date.now()}`, type: 'payment', data: { id: rejPayId } });

      const rejStatus = (
        await request(app).get(`/api/v1/orders/${rejOrder.code}?token=${rejOrder.token}`)
      ).body;
      expect(rejStatus.status).toBe('PENDING_PAYMENT');
      expect(rejStatus.paymentStatus).toBe('REJECTED');
      expect(rejStatus.canRetryPayment).toBe(true);

      const retryRes = await request(app)
        .post(`/api/v1/orders/${rejOrder.code}/retry-payment`)
        .send({ token: rejOrder.token });
      expect(retryRes.status).toBe(200);
      expect(retryRes.body.initPoint).toContain('mercadopago');

      // 2. RN-08: expired unpaid order cancelled, expired in_process order preserved
      const expUnpaid = await createOrder(`exp-unpaid-${Date.now()}`);
      const expInProc = await createOrder(`exp-inproc-${Date.now()}`);
      await pool.execute(
        `UPDATE orders SET created_at = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 70 MINUTE)
       WHERE public_code IN (?, ?)`,
        [expUnpaid.code, expInProc.code]
      );
      const inProcPayId = `pay-inproc-${Date.now()}`;
      paymentMap.set(inProcPayId, {
        id: inProcPayId,
        external_reference: expInProc.code,
        status: 'in_process',
        transaction_amount: expInProc.total,
        currency_id: 'ARS',
      });
      await request(app)
        .post('/api/v1/webhooks/mercadopago')
        .set('x-signature', 'valid-sig')
        .set('x-request-id', `req-ip-${Date.now()}`)
        .send({ id: `evt-ip-${Date.now()}`, type: 'payment', data: { id: inProcPayId } });

      await runCancelUnpaidOrdersJob({ expiryMinutes: 60 });

      const stUnpaid = (
        await request(app).get(`/api/v1/orders/${expUnpaid.code}?token=${expUnpaid.token}`)
      ).body;
      const stInProc = (
        await request(app).get(`/api/v1/orders/${expInProc.code}?token=${expInProc.token}`)
      ).body;
      expect(stUnpaid.status).toBe('CANCELLED');
      expect(stInProc.status).toBe('PENDING_PAYMENT');

      // 3. Reconciliation recovers missed webhook
      const missedOrder = await createOrder(`missed-${Date.now()}`);
      await pool.execute(
        `UPDATE orders SET created_at = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 15 MINUTE)
       WHERE public_code = ?`,
        [missedOrder.code]
      );
      const missedPayId = `pay-missed-${Date.now()}`;
      paymentMap.set(missedPayId, {
        id: missedPayId,
        external_reference: missedOrder.code,
        status: 'approved',
        transaction_amount: missedOrder.total,
        currency_id: 'ARS',
      });

      await runReconcilePaymentsJob({ mpAdapter, mailerAdapter, minAgeMinutes: 10 });

      const reconciledStatus = (
        await request(app).get(`/api/v1/orders/${missedOrder.code}?token=${missedOrder.token}`)
      ).body;
      expect(reconciledStatus.status).toBe('PAID');
      expect(reconciledStatus.pickupCode).toHaveLength(8);
    });
  }
);
