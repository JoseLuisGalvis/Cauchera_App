import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import sharp from 'sharp';
import mysql from 'mysql2/promise';
import { runMigrations } from '../../db/scripts/migrate.js';
import { runSeed } from '../../db/scripts/seed.js';
import { createAdminAccount } from '../../db/scripts/create-admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const shouldRun = process.env.RUN_DB_INTEGRATION === 'true';
const ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

describe.skipIf(!shouldRun)(
  'E5 Admin Panel Integration (Auth, Products, WebP, Inventory, Settings)',
  () => {
    let app;
    let dbModule;
    let testEmail;
    const testPassword = 'AdminTestPassword2026!';
    let createdProductId;
    let uploadedImageId;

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
        testEmail = `admin-e5-${Date.now()}@micaucho.example`;
        await createAdminAccount(setupConn, { email: testEmail, password: testPassword });
      } finally {
        await setupConn.end();
      }

      dbModule = await import('../src/config/db.js');
      const { createApp } = await import('../src/app.js');

      app = createApp({ skipRateLimit: true });
    });

    afterAll(async () => {
      if (dbModule) {
        await dbModule.closePool();
      }
    });

    it('rejects unauthenticated requests with 401 on every admin endpoint', async () => {
      const routes = [
        ['get', '/api/v1/admin/auth/me'],
        ['get', '/api/v1/admin/dashboard'],
        ['get', '/api/v1/admin/products'],
        ['get', '/api/v1/admin/inventory'],
        ['get', '/api/v1/admin/settings'],
      ];

      for (const [method, url] of routes) {
        const res = await request(app)[method](url);
        expect(res.status).toBe(401);
        expect(res.body.error.code).toBe('UNAUTHORIZED');
      }
    });

    it('blocks cross-origin admin mutations (CSRF Origin check) and locks after 5 failed logins', async () => {
      const csrfRes = await request(app)
        .post('/api/v1/admin/auth/login')
        .set('Origin', 'https://malicious.example')
        .send({ email: testEmail, password: testPassword });
      expect(csrfRes.status).toBe(403);

      const lockoutEmail = `lockout-${Date.now()}@micaucho.example`;
      const pool = dbModule.getPool();
      await createAdminAccount(pool, { email: lockoutEmail, password: testPassword });

      for (let i = 1; i <= 4; i += 1) {
        const bad = await request(app)
          .post('/api/v1/admin/auth/login')
          .set('Origin', ORIGIN)
          .send({ email: lockoutEmail, password: 'WrongPassword123' });
        expect(bad.status).toBe(401);
      }

      const fifth = await request(app)
        .post('/api/v1/admin/auth/login')
        .set('Origin', ORIGIN)
        .send({ email: lockoutEmail, password: 'WrongPassword123' });
      expect(fifth.status).toBe(423);
      expect(fifth.body.error.code).toBe('ACCOUNT_LOCKED');
    });

    it('executes full E5 admin workflow: login, dashboard, products + WebP, inventory, settings, audit, logout', async () => {
      const agent = request.agent(app);

      // 1. Login
      const loginRes = await agent
        .post('/api/v1/admin/auth/login')
        .set('Origin', ORIGIN)
        .send({ email: testEmail, password: testPassword });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.email).toBe(testEmail);

      const setCookie = (loginRes.headers['set-cookie'] || []).join(';');
      expect(setCookie).toContain('HttpOnly');
      expect(setCookie).toContain('SameSite=Strict');

      const meRes = await agent.get('/api/v1/admin/auth/me');
      expect(meRes.status).toBe(200);
      expect(meRes.body.email).toBe(testEmail);

      // 2. Dashboard
      const dashRes = await agent.get('/api/v1/admin/dashboard');
      expect(dashRes.status).toBe(200);
      expect(dashRes.body.activeProducts).toBeGreaterThanOrEqual(16);

      // 3. Create product with initial stock
      const brandsRes = await agent.get('/api/v1/admin/products/brands');
      const brandId = brandsRes.body.items[0].id;
      const uniqueSuffix = Date.now();

      const createRes = await agent
        .post('/api/v1/admin/products')
        .set('Origin', ORIGIN)
        .send({
          sku: `TEST-E5-${uniqueSuffix}`,
          slug: `test-e5-tire-${uniqueSuffix}`,
          brandId,
          model: 'Turanza E5 Test',
          width: 205,
          profile: 55,
          rimDiameter: 16,
          loadIndex: '91',
          speedIndex: 'V',
          construction: 'R',
          application: 'Auto sedán',
          descriptionEs: 'Descripción de prueba E5 en español.',
          descriptionEn: 'E5 test description in English.',
          price: 199500,
          isFeatured: false,
          initialStock: 5,
          minStock: 2,
        });
      expect(createRes.status).toBe(201);
      createdProductId = createRes.body.id;
      expect(createRes.body.stock).toBe(5);

      // 4. Reject invalid image & accept valid PNG converted to WebP
      const invalidImgRes = await agent
        .post(`/api/v1/admin/products/${createdProductId}/images`)
        .set('Origin', ORIGIN)
        .attach('image', Buffer.from('not-an-image'), {
          filename: 'fake.png',
          contentType: 'image/png',
        });
      expect(invalidImgRes.status).toBe(400);

      const pngBuffer = await sharp({
        create: { width: 64, height: 64, channels: 3, background: { r: 30, g: 41, b: 59 } },
      })
        .png()
        .toBuffer();

      const uploadRes = await agent
        .post(`/api/v1/admin/products/${createdProductId}/images`)
        .set('Origin', ORIGIN)
        .attach('image', pngBuffer, { filename: 'tire.png', contentType: 'image/png' });
      expect(uploadRes.status).toBe(201);
      expect(uploadRes.body.path).toMatch(/^\/uploads\/products\/.+\.webp$/);
      uploadedImageId = uploadRes.body.id;

      const delImgRes = await agent
        .delete(`/api/v1/admin/products/${createdProductId}/images/${uploadedImageId}`)
        .set('Origin', ORIGIN);
      expect(delImgRes.status).toBe(204);

      // 5. Deactivate without deleting (RN-13)
      const deactivateRes = await agent
        .patch(`/api/v1/admin/products/${createdProductId}/status`)
        .set('Origin', ORIGIN)
        .send({ isActive: false });
      expect(deactivateRes.status).toBe(200);
      expect(deactivateRes.body.isActive).toBe(false);

      // 6. Inventory movements + reject negative stock + min-stock + history
      const inMove = await agent
        .post(`/api/v1/admin/inventory/${createdProductId}/movements`)
        .set('Origin', ORIGIN)
        .send({ type: 'IN', quantity: 3, reason: 'Supplier delivery' });
      expect(inMove.status).toBe(201);
      expect(inMove.body.stock).toBe(8);

      const negMove = await agent
        .post(`/api/v1/admin/inventory/${createdProductId}/movements`)
        .set('Origin', ORIGIN)
        .send({ type: 'OUT', quantity: 20, reason: 'Overshoot test' });
      expect(negMove.status).toBe(409);
      expect(negMove.body.error.code).toBe('STOCK_INSUFFICIENT');

      const minStockRes = await agent
        .patch(`/api/v1/admin/inventory/${createdProductId}/min-stock`)
        .set('Origin', ORIGIN)
        .send({ minStock: 6 });
      expect(minStockRes.status).toBe(200);
      expect(minStockRes.body.minStock).toBe(6);

      const historyRes = await agent.get(`/api/v1/admin/inventory/${createdProductId}/movements`);
      expect(historyRes.status).toBe(200);
      expect(historyRes.body.items.length).toBeGreaterThanOrEqual(2);

      // List inventory with search and lowStock/outOfStock filters
      const invListRes = await agent.get('/api/v1/admin/inventory?q=Bridgestone&lowStockOnly=true');
      expect(invListRes.status).toBe(200);
      expect(Array.isArray(invListRes.body.items)).toBe(true);

      const invOutRes = await agent.get('/api/v1/admin/inventory?outOfStockOnly=true');
      expect(invOutRes.status).toBe(200);
      expect(Array.isArray(invOutRes.body.items)).toBe(true);

      // 7. Settings update reflected in /settings/public + audited
      const currentSettings = (await agent.get('/api/v1/admin/settings')).body;
      const updatedSettingsRes = await agent
        .put('/api/v1/admin/settings')
        .set('Origin', ORIGIN)
        .send({ ...currentSettings, maxUnitsPerOrder: 6 });
      expect(updatedSettingsRes.status).toBe(200);
      expect(updatedSettingsRes.body.maxUnitsPerOrder).toBe(6);

      const publicSettingsRes = await request(app).get('/api/v1/settings/public');
      expect(publicSettingsRes.status).toBe(200);
      expect(publicSettingsRes.body.maxUnitsPerOrder).toBe(6);

      // Restore default 8
      await agent
        .put('/api/v1/admin/settings')
        .set('Origin', ORIGIN)
        .send({ ...currentSettings, maxUnitsPerOrder: 8 });

      // Verify audit_logs recorded admin actions
      const [auditRows] = await dbModule
        .getPool()
        .execute('SELECT COUNT(*) AS total FROM audit_logs WHERE entity_id = ?', [
          String(createdProductId),
        ]);
      expect(Number(auditRows[0].total)).toBeGreaterThanOrEqual(4);

      // 8. Logout invalidates session
      const logoutRes = await agent.post('/api/v1/admin/auth/logout').set('Origin', ORIGIN);
      expect(logoutRes.status).toBe(204);

      const afterLogout = await agent.get('/api/v1/admin/auth/me');
      expect(afterLogout.status).toBe(401);
    });
  }
);
