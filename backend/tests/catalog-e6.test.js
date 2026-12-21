import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mysql from 'mysql2/promise';
import { parseTireSearchQuery } from '../src/modules/products/searchParser.js';
import { runMigrations } from '../../db/scripts/migrate.js';
import { runSeed } from '../../db/scripts/seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

describe('E6 Tolerant tire search parser (unit)', () => {
  it('normalizes equivalent tire size notations identically', () => {
    const expected = { width: 205, profile: 55, rim: 16 };
    expect(parseTireSearchQuery('205/55R16').size).toEqual(expected);
    expect(parseTireSearchQuery('205 55 16').size).toEqual(expected);
    expect(parseTireSearchQuery('205/55 R16').size).toEqual(expected);
    expect(parseTireSearchQuery('205-55-16').size).toEqual(expected);
  });

  it('strips Spanish/English tire synonyms while keeping meaningful terms', () => {
    const parsed = parseTireSearchQuery('cubiertas neumáticos Bridgestone 205 55 16');
    expect(parsed.size).toEqual({ width: 205, profile: 55, rim: 16 });
    expect(parsed.terms).toEqual(['bridgestone']);
  });
});

const shouldRunLive = process.env.RUN_DB_INTEGRATION === 'true';

describe.skipIf(!shouldRunLive)('E6 Public Catalog API Integration (MySQL)', () => {
  let app;
  let dbModule;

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
    const { createApp } = await import('../src/app.js');
    app = createApp({ enableSession: false });
  });

  afterAll(async () => {
    if (dbModule) {
      await dbModule.closePool();
    }
  });

  it('returns active seeded tires from MySQL with pagination and sorting', async () => {
    const res = await request(app).get('/api/v1/products?limit=20&sort=price_asc');
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThanOrEqual(16);
    expect(res.body.items[0].price).toBeLessThanOrEqual(res.body.items[1].price);
  });

  it('returns identical matches for tolerant tire size queries and synonyms', async () => {
    const queries = ['205/55R16', '205 55 16', '205/55 R16', 'cubiertas 205/55 16'];
    for (const q of queries) {
      const res = await request(app).get('/api/v1/products').query({ q });
      expect(res.status).toBe(200);
      expect(res.body.items.some((p) => p.sku === 'BS-ER300-2055516')).toBe(true);
    }
  });

  it('returns chained filter options from active products', async () => {
    const allFilters = await request(app).get('/api/v1/filters');
    expect(allFilters.status).toBe(200);
    expect(allFilters.body.brands).toEqual(expect.arrayContaining(['Bridgestone', 'Firestone']));
    expect(allFilters.body.widths).toContain(205);

    const chained = await request(app).get('/api/v1/filters?width=205&profile=55');
    expect(chained.status).toBe(200);
    expect(chained.body.rims).toContain(16);
  });

  it('returns full product detail by slug and 404 for unknown slug', async () => {
    const okRes = await request(app).get(
      '/api/v1/products/bridgestone-turanza-er300-205-55-r16-91v'
    );
    expect(okRes.status).toBe(200);
    expect(okRes.body.sku).toBe('BS-ER300-2055516');
    expect(okRes.body.descriptionEs).toBeTruthy();
    expect(okRes.body.descriptionEn).toBeTruthy();

    const notFoundRes = await request(app).get('/api/v1/products/does-not-exist-999');
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body.error.code).toBe('NOT_FOUND');
  });

  it('supports ids filter for live cart revalidation', async () => {
    const all = await request(app).get('/api/v1/products?limit=2');
    const ids = all.body.items.map((p) => p.id).join(',');

    const reval = await request(app).get('/api/v1/products').query({ ids, limit: 50 });
    expect(reval.status).toBe(200);
    expect(reval.body.items.length).toBe(2);
    expect(reval.body.items.map((p) => p.id).sort()).toEqual(
      all.body.items.map((p) => p.id).sort()
    );
  });
});
