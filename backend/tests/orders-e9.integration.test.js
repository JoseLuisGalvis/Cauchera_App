import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import mysql from 'mysql2/promise';
import { runMigrations } from '../../db/scripts/migrate.js';
import { runSeed } from '../../db/scripts/seed.js';
import { createAdminAccount } from '../../db/scripts/create-admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const shouldRun = process.env.RUN_DB_INTEGRATION === 'true';
const ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

describe.skipIf(!shouldRun)(
  'E9 Admin Orders, Delivery, Refund, MP Verify & Pickup Reminder Job (MySQL)',
  () => {
    let dbModule;
    let createApp;
    let runPickupRemindersJob;
    let testAdminEmail;
    const testAdminPassword = 'AdminE9Password2026!';
    let sampleProduct;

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
        testAdminEmail = `admin-e9-${Date.now()}@micaucho.example`;
        await createAdminAccount(setupConn, {
          email: testAdminEmail,
          password: testAdminPassword,
        });
      } finally {
        await setupConn.end();
      }

      dbModule = await import('../src/config/db.js');
      ({ createApp } = await import('../src/app.js'));
      ({ runPickupRemindersJob } = await import('../src/jobs/pickupReminders.job.js'));

      const [rows] = await dbModule.getPool().query(
        `SELECT p.id, p.price, i.stock
         FROM products p JOIN inventory i ON i.product_id = p.id
         WHERE p.sku = 'FS-F700-1856015' LIMIT 1`
      );
      sampleProduct = rows[0];
    });

    afterAll(async () => {
      if (dbModule) {
        await dbModule.closePool();
      }
    });

    function buildFakeEnv(paymentMap = new Map()) {
      const sentEmails = [];
      const refunds = [];

      const mpAdapter = {
        createPreference: vi.fn(async ({ publicCode }) => ({
          preferenceId: `pref-${publicCode}`,
          initPoint: `https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-${publicCode}`,
        })),
        validateWebhookSignature: vi.fn(() => ({ valid: true })),
        getPayment: vi.fn(async (id) => paymentMap.get(String(id)) || null),
        searchPaymentsByExternalReference: vi.fn(async (code) =>
          [...paymentMap.values()].filter((p) => p.external_reference === code)
        ),
        refundTotalPayment: vi.fn(async ({ paymentId }) => {
          refunds.push(String(paymentId));
          return { id: `ref-${paymentId}`, status: 'approved' };
        }),
      };

      const mailerAdapter = {
        sendEmail: vi.fn(async (msg) => {
          sentEmails.push(msg);
          return { skipped: false };
        }),
      };

      const app = createApp({
        skipRateLimit: true,
        mpAdapter,
        mailerAdapter,
        syncWebhookProcessing: true,
      });

      return { app, mpAdapter, mailerAdapter, sentEmails, refunds };
    }

    async function loginAsAdmin(app) {
      const agent = request.agent(app);
      const res = await agent
        .post('/api/v1/admin/auth/login')
        .set('Origin', ORIGIN)
        .send({ email: testAdminEmail, password: testAdminPassword });
      expect(res.status).toBe(200);
      return agent;
    }

    async function createPaidOrder(app, paymentMap, { locale = 'es', qty = 2 } = {}) {
      const idemKey = `e9-idem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const checkoutRes = await request(app)
        .post('/api/v1/checkout')
        .set('Idempotency-Key', idemKey)
        .send({
          locale,
          acceptedTerms: true,
          acceptedPrivacy: true,
          customer: {
            firstName: 'Lucía',
            lastName: 'Fernández',
            email: `lucia-${Date.now()}@example.com`,
            phone: '1155559999',
            dni: '34999888',
          },
          items: [
            {
              productId: sampleProduct.id,
              quantity: qty,
              expectedUnitPrice: Number(sampleProduct.price),
            },
          ],
        });
      expect(checkoutRes.status).toBe(201);

      const mpPaymentId = String(Math.floor(Math.random() * 900000000) + 100000000);
      paymentMap.set(mpPaymentId, {
        id: mpPaymentId,
        external_reference: checkoutRes.body.code,
        status: 'approved',
        status_detail: 'accredited',
        transaction_amount: checkoutRes.body.total,
        currency_id: 'ARS',
        payment_type_id: 'credit_card',
      });

      const whRes = await request(app)
        .post(`/api/v1/webhooks/mercadopago?data.id=${mpPaymentId}&type=payment`)
        .set('x-signature', 'ts=1,v1=ok')
        .set('x-request-id', `req-${mpPaymentId}`)
        .send({ id: `evt-${mpPaymentId}`, type: 'payment', data: { id: mpPaymentId } });
      expect(whRes.status).toBe(200);

      const [[orderRow]] = await dbModule
        .getPool()
        .query('SELECT id, public_code, pickup_code FROM orders WHERE public_code = ?', [
          checkoutRes.body.code,
        ]);
      return { ...orderRow, mpPaymentId };
    }

    it('rejects unauthenticated access to /api/v1/admin/orders with 401', async () => {
      const { app } = buildFakeEnv();
      const res = await request(app).get('/api/v1/admin/orders');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('runs complete PAID -> PREPARING -> READY_FOR_PICKUP -> DELIVERED flow with email, history, audit & 409 guards', async () => {
      const pool = dbModule.getPool();
      await pool.execute('UPDATE inventory SET stock = 20 WHERE product_id = ?', [
        sampleProduct.id,
      ]);

      const paymentMap = new Map();
      const { app, sentEmails } = buildFakeEnv(paymentMap);
      const agent = await loginAsAdmin(app);
      const order = await createPaidOrder(app, paymentMap, { locale: 'es', qty: 1 });

      // Invalid transition: PAID -> READY_FOR_PICKUP skipping PREPARING must return 409
      const skipRes = await agent
        .patch(`/api/v1/admin/orders/${order.id}/status`)
        .set('Origin', ORIGIN)
        .send({ status: 'READY_FOR_PICKUP' });
      expect(skipRes.status).toBe(409);

      // Invalid cancellation via PATCH /status on a PAID order (must use /refund)
      const cancelPaidRes = await agent
        .patch(`/api/v1/admin/orders/${order.id}/status`)
        .set('Origin', ORIGIN)
        .send({ status: 'CANCELLED' });
      expect(cancelPaidRes.status).toBe(409);

      // PAID -> PREPARING
      const prepRes = await agent
        .patch(`/api/v1/admin/orders/${order.id}/status`)
        .set('Origin', ORIGIN)
        .send({ status: 'PREPARING', reason: 'Armando pedido en depósito' });
      expect(prepRes.status).toBe(200);
      expect(prepRes.body.status).toBe('PREPARING');

      // PREPARING -> READY_FOR_PICKUP (sets ready_at and sends ES ready-for-pickup email)
      const emailsBeforeReady = sentEmails.length;
      const readyRes = await agent
        .patch(`/api/v1/admin/orders/${order.id}/status`)
        .set('Origin', ORIGIN)
        .send({ status: 'READY_FOR_PICKUP' });
      expect(readyRes.status).toBe(200);
      expect(readyRes.body.status).toBe('READY_FOR_PICKUP');
      expect(readyRes.body.readyAt).toBeTruthy();
      expect(readyRes.body.pickupDeadlineAt).toBeTruthy();
      expect(sentEmails.length).toBe(emailsBeforeReady + 1);
      expect(sentEmails.at(-1).subject).toContain('Disponible para retirar');
      expect(sentEmails.at(-1).html).toContain(order.pickup_code);

      // Delivery rejects wrong pickupCode with 400
      const badCodeRes = await agent
        .post(`/api/v1/admin/orders/${order.id}/deliver`)
        .set('Origin', ORIGIN)
        .send({ pickupCode: 'WRONGCOD', dniVerified: true });
      expect(badCodeRes.status).toBe(400);

      // Delivery rejects dniVerified = false with 400
      const noDniRes = await agent
        .post(`/api/v1/admin/orders/${order.id}/deliver`)
        .set('Origin', ORIGIN)
        .send({ pickupCode: order.pickup_code, dniVerified: false });
      expect(noDniRes.status).toBe(400);

      // Valid delivery
      const deliverRes = await agent
        .post(`/api/v1/admin/orders/${order.id}/deliver`)
        .set('Origin', ORIGIN)
        .send({
          pickupCode: order.pickup_code.toLowerCase(),
          dniVerified: true,
          notes: 'Titular presentó DNI',
        });
      expect(deliverRes.status).toBe(200);
      expect(deliverRes.body.status).toBe('DELIVERED');
      expect(deliverRes.body.deliveredAt).toBeTruthy();

      // Verify full order_status_history + audit_logs
      expect(deliverRes.body.history.map((h) => h.toStatus)).toEqual([
        'PENDING_PAYMENT',
        'PAID',
        'PREPARING',
        'READY_FOR_PICKUP',
        'DELIVERED',
      ]);

      const [audits] = await pool.execute(
        'SELECT action FROM audit_logs WHERE entity = ? AND entity_id = ? ORDER BY id ASC',
        ['order', String(order.id)]
      );
      expect(audits.map((a) => a.action)).toEqual([
        'ORDER_STATUS_CHANGE',
        'ORDER_STATUS_CHANGE',
        'ORDER_DELIVER',
      ]);
    });

    it('refunds a PAID order via MP, restores stock with RETURN movement, sends EN email and audits', async () => {
      const pool = dbModule.getPool();
      await pool.execute('UPDATE inventory SET stock = 12 WHERE product_id = ?', [
        sampleProduct.id,
      ]);

      const paymentMap = new Map();
      const { app, sentEmails, refunds } = buildFakeEnv(paymentMap);
      const agent = await loginAsAdmin(app);
      const order = await createPaidOrder(app, paymentMap, { locale: 'en', qty: 3 });

      const [[stockAfterSale]] = await pool.execute(
        'SELECT stock FROM inventory WHERE product_id = ?',
        [sampleProduct.id]
      );
      expect(Number(stockAfterSale.stock)).toBe(9);

      const refundRes = await agent
        .post(`/api/v1/admin/orders/${order.id}/refund`)
        .set('Origin', ORIGIN)
        .send({ reason: 'Customer withdrawal request' });
      expect(refundRes.status).toBe(200);
      expect(refundRes.body.status).toBe('CANCELLED');
      expect(refundRes.body.payments[0].status).toBe('REFUNDED');
      expect(refunds).toContain(order.mpPaymentId);

      // Stock restored atomically
      const [[stockAfterRefund]] = await pool.execute(
        'SELECT stock FROM inventory WHERE product_id = ?',
        [sampleProduct.id]
      );
      expect(Number(stockAfterRefund.stock)).toBe(12);

      // RETURN movement persisted
      const [movements] = await pool.execute(
        `SELECT type, quantity, admin_id FROM inventory_movements
         WHERE order_id = ? AND type = 'RETURN'`,
        [order.id]
      );
      expect(movements.length).toBe(1);
      expect(Number(movements[0].quantity)).toBe(3);
      expect(movements[0].admin_id).toBeTruthy();

      // EN cancellation + refund email sent
      expect(sentEmails.at(-1).subject).toContain('cancelled');
      expect(sentEmails.at(-1).html).toContain('full refund');
    });

    it('verifies pending payment against Mercado Pago from admin and syncs order to PAID', async () => {
      const pool = dbModule.getPool();
      await pool.execute('UPDATE inventory SET stock = 10 WHERE product_id = ?', [
        sampleProduct.id,
      ]);

      const paymentMap = new Map();
      const { app } = buildFakeEnv(paymentMap);
      const agent = await loginAsAdmin(app);

      const checkoutRes = await request(app)
        .post('/api/v1/checkout')
        .set('Idempotency-Key', `e9-verify-${Date.now()}`)
        .send({
          locale: 'es',
          acceptedTerms: true,
          acceptedPrivacy: true,
          customer: {
            firstName: 'Martín',
            lastName: 'Silva',
            email: 'martin@example.com',
            phone: '1144445555',
            dni: '30111222',
          },
          items: [
            {
              productId: sampleProduct.id,
              quantity: 1,
              expectedUnitPrice: Number(sampleProduct.price),
            },
          ],
        });
      expect(checkoutRes.status).toBe(201);

      const [[orderRow]] = await pool.execute('SELECT id FROM orders WHERE public_code = ?', [
        checkoutRes.body.code,
      ]);

      // Simulate MP already having an approved payment (webhook missed)
      const mpId = String(Math.floor(Math.random() * 900000000) + 100000000);
      paymentMap.set(mpId, {
        id: mpId,
        external_reference: checkoutRes.body.code,
        status: 'approved',
        status_detail: 'accredited',
        transaction_amount: checkoutRes.body.total,
        currency_id: 'ARS',
        payment_type_id: 'debit_card',
      });

      const verifyRes = await agent
        .post(`/api/v1/admin/orders/${orderRow.id}/verify-payment`)
        .set('Origin', ORIGIN);
      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.order.status).toBe('PAID');
      expect(verifyRes.body.order.pickupCode).toHaveLength(8);
    });

    it('sends Day-5 reminder exactly once and flags Day-8 expired pickup on dashboard & filter', async () => {
      const pool = dbModule.getPool();
      await pool.execute('UPDATE inventory SET stock = 20 WHERE product_id = ?', [
        sampleProduct.id,
      ]);

      const paymentMap = new Map();
      const { app, mailerAdapter, sentEmails } = buildFakeEnv(paymentMap);
      const agent = await loginAsAdmin(app);

      const day5Order = await createPaidOrder(app, paymentMap, { locale: 'es', qty: 1 });
      const day8Order = await createPaidOrder(app, paymentMap, { locale: 'en', qty: 1 });

      // Move both to READY_FOR_PICKUP and backdate ready_at
      for (const ord of [day5Order, day8Order]) {
        await agent
          .patch(`/api/v1/admin/orders/${ord.id}/status`)
          .set('Origin', ORIGIN)
          .send({ status: 'PREPARING' });
        await agent
          .patch(`/api/v1/admin/orders/${ord.id}/status`)
          .set('Origin', ORIGIN)
          .send({ status: 'READY_FOR_PICKUP' });
      }

      await pool.execute(
        'UPDATE orders SET ready_at = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 5 DAY), pickup_reminder_sent_at = NULL WHERE id = ?',
        [day5Order.id]
      );
      await pool.execute(
        'UPDATE orders SET ready_at = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 8 DAY), pickup_reminder_sent_at = UTC_TIMESTAMP(), needs_attention = 0, attention_reason = NULL WHERE id = ?',
        [day8Order.id]
      );

      const beforeCount = sentEmails.length;
      const firstRun = await runPickupRemindersJob({ mailerAdapter });
      expect(firstRun.remindersSent).toBeGreaterThanOrEqual(1);
      expect(firstRun.expiredFlagged).toBeGreaterThanOrEqual(1);
      expect(sentEmails.length).toBe(beforeCount + firstRun.remindersSent);

      // Second run must NOT duplicate Day-5 email for day5Order
      const sentBeforeSecond = sentEmails.length;
      await runPickupRemindersJob({ mailerAdapter });
      const duplicateEmailsForDay5 = sentEmails
        .slice(sentBeforeSecond)
        .filter((m) => m.subject.includes(day5Order.public_code));
      expect(duplicateEmailsForDay5.length).toBe(0);

      // Day-8 order appears in expiredPickup filter and dashboard metric
      const listRes = await agent.get('/api/v1/admin/orders?expiredPickup=true');
      expect(listRes.status).toBe(200);
      const foundDay8 = listRes.body.items.find((o) => o.id === day8Order.id);
      expect(foundDay8).toBeTruthy();
      expect(foundDay8.isExpiredPickup).toBe(true);
      expect(foundDay8.needsAttention).toBe(true);

      const dashRes = await agent.get('/api/v1/admin/dashboard');
      expect(dashRes.status).toBe(200);
      expect(dashRes.body.expiredPickupOrders).toBeGreaterThanOrEqual(1);
    });
  }
);
