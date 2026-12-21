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

describe.skipIf(!shouldRun)('E10 Withdrawal Requests (RN-12) & Admin Resolution (MySQL)', () => {
  let dbModule;
  let createApp;
  let testAdminEmail;
  const testAdminPassword = 'AdminE10Password2026!';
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
      testAdminEmail = `admin-e10-${Date.now()}@micaucho.example`;
      await createAdminAccount(setupConn, {
        email: testAdminEmail,
        password: testAdminPassword,
      });
    } finally {
      await setupConn.end();
    }

    dbModule = await import('../src/config/db.js');
    ({ createApp } = await import('../src/app.js'));

    const [rows] = await dbModule.getPool().query(
      `SELECT p.id, p.price, i.stock
       FROM products p JOIN inventory i ON i.product_id = p.id
       WHERE p.sku = 'FS-F600-2056515' LIMIT 1`
    );
    sampleProduct = rows[0];
  });

  afterAll(async () => {
    if (dbModule) {
      await dbModule.closePool();
    }
  });

  function buildTestApp(paymentMap = new Map()) {
    const sentEmails = [];
    const mpAdapter = {
      createPreference: vi.fn(async ({ publicCode }) => ({
        preferenceId: `pref-${publicCode}`,
        initPoint: `https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-${publicCode}`,
      })),
      validateWebhookSignature: vi.fn(() => ({ valid: true })),
      getPayment: vi.fn(async (id) => paymentMap.get(String(id)) || null),
      searchPaymentsByExternalReference: vi.fn(async () => []),
      refundTotalPayment: vi.fn(async () => ({ id: 'ref-1', status: 'approved' })),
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

    return { app, sentEmails };
  }

  async function createPaidOrder(app, paymentMap, email, locale = 'es') {
    const checkoutRes = await request(app)
      .post('/api/v1/checkout')
      .set('Idempotency-Key', `e10-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
      .send({
        locale,
        acceptedTerms: true,
        acceptedPrivacy: true,
        customer: {
          firstName: 'Sofía',
          lastName: 'Ríos',
          email,
          phone: '1166667777',
          dni: '36555444',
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

    const mpId = String(Math.floor(Math.random() * 900000000) + 100000000);
    paymentMap.set(mpId, {
      id: mpId,
      external_reference: checkoutRes.body.code,
      status: 'approved',
      status_detail: 'accredited',
      transaction_amount: checkoutRes.body.total,
      currency_id: 'ARS',
      payment_type_id: 'credit_card',
    });

    const whRes = await request(app)
      .post(`/api/v1/webhooks/mercadopago?data.id=${mpId}&type=payment`)
      .set('x-signature', 'ts=1,v1=ok')
      .set('x-request-id', `req-${mpId}`)
      .send({ id: `evt-${mpId}`, type: 'payment', data: { id: mpId } });
    expect(whRes.status).toBe(200);

    const [[order]] = await dbModule
      .getPool()
      .execute('SELECT id, public_code FROM orders WHERE public_code = ?', [checkoutRes.body.code]);
    return order;
  }

  it('creates withdrawal within 10 days (201), sends ack email, rejects wrong email (404) and expired >10 days (400)', async () => {
    const pool = dbModule.getPool();
    await pool.execute('UPDATE inventory SET stock = 20 WHERE product_id = ?', [sampleProduct.id]);

    const paymentMap = new Map();
    const { app, sentEmails } = buildTestApp(paymentMap);
    const buyerEmail = `sofia-${Date.now()}@example.com`;
    const order = await createPaidOrder(app, paymentMap, buyerEmail, 'es');

    // Wrong email must return 404 without leaking order existence
    const wrongEmailRes = await request(app).post('/api/v1/withdrawal-requests').send({
      orderCode: order.public_code,
      email: 'otro@example.com',
      reason: 'Intento ajeno',
    });
    expect(wrongEmailRes.status).toBe(404);

    // Valid withdrawal within 10 calendar days
    const beforeEmails = sentEmails.length;
    const okRes = await request(app).post('/api/v1/withdrawal-requests').send({
      orderCode: order.public_code,
      email: buyerEmail,
      reason: 'Cambié de opinión sobre el modelo',
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.status).toBe('PENDING');
    expect(okRes.body.orderCode).toBe(order.public_code);
    expect(sentEmails.length).toBe(beforeEmails + 1);
    expect(sentEmails.at(-1).subject).toContain('Constancia de arrepentimiento');

    // Order expired > 10 days (RN-12) must return 400
    const oldEmail = `old-${Date.now()}@example.com`;
    const oldOrder = await createPaidOrder(app, paymentMap, oldEmail, 'en');
    await pool.execute(
      `UPDATE orders
       SET status = 'DELIVERED', delivered_at = DATE_SUB(UTC_TIMESTAMP(), INTERVAL 12 DAY)
       WHERE id = ?`,
      [oldOrder.id]
    );

    const expiredRes = await request(app).post('/api/v1/withdrawal-requests').send({
      orderCode: oldOrder.public_code,
      email: oldEmail,
      reason: 'Too late',
    });
    expect(expiredRes.status).toBe(400);

    // Admin requires authentication
    const unauthRes = await request(app).get('/api/v1/admin/withdrawal-requests');
    expect(unauthRes.status).toBe(401);

    // Admin logs in, lists and resolves with audit log
    const agent = request.agent(app);
    const loginRes = await agent
      .post('/api/v1/admin/auth/login')
      .set('Origin', ORIGIN)
      .send({ email: testAdminEmail, password: testAdminPassword });
    expect(loginRes.status).toBe(200);

    const listRes = await agent.get('/api/v1/admin/withdrawal-requests?status=PENDING');
    expect(listRes.status).toBe(200);
    expect(listRes.body.items.some((w) => w.id === okRes.body.id)).toBe(true);

    const patchRes = await agent
      .patch(`/api/v1/admin/withdrawal-requests/${okRes.body.id}`)
      .set('Origin', ORIGIN)
      .send({
        status: 'COMPLETED',
        resolutionNotes: 'Reembolso emitido y comprobante enviado',
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.status).toBe('COMPLETED');
    expect(patchRes.body.resolvedByEmail).toBe(testAdminEmail);

    const [audits] = await pool.execute(
      `SELECT action FROM audit_logs WHERE entity = 'withdrawal_request' AND entity_id = ?`,
      [String(okRes.body.id)]
    );
    expect(audits.length).toBe(1);
    expect(audits[0].action).toBe('WITHDRAWAL_STATUS_UPDATE');
  });
});
