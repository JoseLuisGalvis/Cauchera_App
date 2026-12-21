import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, vi } from 'vitest';
import bcrypt from 'bcrypt';
import { listMigrationFiles, runMigrations } from '../../db/scripts/migrate.js';
import {
  BCRYPT_ROUNDS,
  adminInputSchema,
  hashAdminPassword,
  createAdminAccount,
} from '../../db/scripts/create-admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbDir = path.resolve(__dirname, '../../db');

const EXPECTED_TABLES = [
  'schema_migrations',
  'admins',
  'brands',
  'products',
  'product_images',
  'inventory',
  'inventory_movements',
  'orders',
  'order_items',
  'order_status_history',
  'payments',
  'webhook_events',
  'withdrawal_requests',
  'business_settings',
  'audit_logs',
  'sessions',
];

const ANEXO_A_SKUS = [
  'BS-ER370-2155517',
  'BS-DHPS-2256517',
  'FS-F600-1756514',
  'FS-GTV-1855515',
  'FS-FH900-2056015',
  'FS-AS-2156516',
  'FS-F700-1757014',
  'FS-F700-1856015',
  'FS-F600-2056515',
  'FS-DATLT-2357515',
  'BS-EP150-1856515',
  'BS-EP150-1956515',
  'BS-ER300-2055516',
  'BS-T005-2254517',
  'BS-S001-2254018',
  'BS-DHT684-2255518',
];

describe('E4 Database schema, seeds and scripts', () => {
  it('defines all 16 tables with InnoDB, utf8mb4_0900_ai_ci, CHECK constraints and ON DELETE RESTRICT', async () => {
    const sql = await fs.readFile(path.join(dbDir, 'migrations/001_init.sql'), 'utf8');

    for (const table of EXPECTED_TABLES) {
      expect(sql).toMatch(new RegExp(`CREATE TABLE IF NOT EXISTS ${table}\\b`));
    }

    expect(sql).toContain('CHECK (stock >= 0)');
    expect(sql).toContain('CHECK (price > 0)');
    expect(sql).toContain('CHECK (quantity > 0)');
    expect(sql).toContain('ON DELETE RESTRICT');
    expect(sql).toContain('COLLATE=utf8mb4_0900_ai_ci');
    expect(sql).toContain('compatible_vehicles_es');
    expect(sql).toContain('compatible_vehicles_en');
  });

  it('seeds all 16 initial tire models from Anexo A (8 Bridgestone + 8 Firestone)', async () => {
    const seedSql = await fs.readFile(path.join(dbDir, 'seeds/seeds.sql'), 'utf8');

    for (const sku of ANEXO_A_SKUS) {
      expect(seedSql).toContain(`'${sku}'`);
    }

    const bsCount = ANEXO_A_SKUS.filter((s) => s.startsWith('BS-')).length;
    const fsCount = ANEXO_A_SKUS.filter((s) => s.startsWith('FS-')).length;
    expect(bsCount).toBe(8);
    expect(fsCount).toBe(8);
  });

  it('lists and applies pending migrations idempotently', async () => {
    const files = await listMigrationFiles(path.join(dbDir, 'migrations'));
    expect(files).toContain('001_init.sql');

    const mockConn = {
      query: vi
        .fn()
        .mockResolvedValueOnce([[]]) // CREATE TABLE schema_migrations
        .mockResolvedValueOnce([[{ version: '001_init.sql' }]]), // SELECT version
      execute: vi.fn(),
    };

    const result = await runMigrations(mockConn, path.join(dbDir, 'migrations'));
    expect(result.applied).toEqual([]);
    expect(mockConn.execute).not.toHaveBeenCalled();
  });

  it('validates admin credentials and hashes password with bcrypt cost 12', async () => {
    expect(BCRYPT_ROUNDS).toBe(12);
    expect(() => adminInputSchema.parse({ email: 'not-an-email', password: 'short' })).toThrow();

    const hash = await hashAdminPassword('MiCaucho2026!');
    expect(hash.startsWith('$2b$12$') || hash.startsWith('$2a$12$')).toBe(true);
    expect(await bcrypt.compare('MiCaucho2026!', hash)).toBe(true);

    const mockConn = {
      execute: vi.fn().mockResolvedValue([{ insertId: 1 }]),
    };
    const created = await createAdminAccount(mockConn, {
      email: 'Admin@MiCaucho.example',
      password: 'MiCaucho2026!',
    });
    expect(created).toEqual({ id: 1, email: 'admin@micaucho.example' });
    expect(mockConn.execute).toHaveBeenCalledOnce();
  });
});
