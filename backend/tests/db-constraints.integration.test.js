import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mysql from 'mysql2/promise';
import { runMigrations } from '../../db/scripts/migrate.js';
import { runSeed } from '../../db/scripts/seed.js';

const shouldRunLiveDbTests = process.env.RUN_DB_INTEGRATION === 'true';

describe.skipIf(!shouldRunLiveDbTests)('E4 Live MySQL migrations, seed & CHECK constraints', () => {
  let connection;

  beforeAll(async () => {
    const host = process.env.TEST_MYSQL_HOST || process.env.MYSQL_HOST || '127.0.0.1';
    connection = await mysql.createConnection({
      host,
      port: Number(process.env.TEST_MYSQL_PORT || process.env.MYSQL_PORT || 3306),
      user: process.env.TEST_MYSQL_USER || process.env.MYSQL_MIGRATE_USER || process.env.MYSQL_USER,
      password:
        process.env.TEST_MYSQL_PASSWORD ||
        process.env.MYSQL_MIGRATE_PASSWORD ||
        process.env.MYSQL_PASSWORD ||
        '',
      database: process.env.TEST_MYSQL_DATABASE || process.env.MYSQL_DATABASE || 'cauchera_test',
      multipleStatements: true,
      timezone: 'Z',
      charset: 'utf8mb4',
      allowPublicKeyRetrieval: host === '127.0.0.1' || host === 'localhost' || host === '::1',
    });
  });

  afterAll(async () => {
    if (connection) {
      await connection.end();
    }
  });

  it('applies migrations and seed idempotently with 16 models', async () => {
    await runMigrations(connection);
    const secondRun = await runMigrations(connection);
    expect(secondRun.applied).toEqual([]);

    await runSeed(connection);
    const [rows] = await connection.query('SELECT COUNT(*) AS total FROM products');
    expect(Number(rows[0].total)).toBeGreaterThanOrEqual(16);
  });

  it('rejects negative stock and zero price via MySQL CHECK constraints', async () => {
    const [products] = await connection.query('SELECT id, brand_id FROM products LIMIT 1');
    const sample = products[0];

    await expect(
      connection.execute('UPDATE inventory SET stock = -1 WHERE product_id = ?', [sample.id])
    ).rejects.toThrow();

    await expect(
      connection.execute(
        `INSERT INTO products
          (sku, slug, brand_id, model, width, profile, rim_diameter, load_index, speed_index, construction, application, description_es, description_en, price)
         VALUES (?, ?, ?, 'Invalid', 205, 55, 16, '91', 'V', 'R', 'Auto', 'desc', 'desc', 0)`,
        [`TEST-ZERO-${Date.now()}`, `test-zero-${Date.now()}`, sample.brand_id]
      )
    ).rejects.toThrow();
  });
});
