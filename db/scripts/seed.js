import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const defaultSeedPath = path.resolve(__dirname, '../seeds/seeds.sql');

dotenv.config({ path: path.join(rootDir, '.env') });

export async function runSeed(connection, seedPath = defaultSeedPath) {
  const sql = await fs.readFile(seedPath, 'utf8');
  await connection.query(sql);
}

async function main() {
  const host = process.env.MYSQL_HOST || '127.0.0.1';
  const isLoopback = host === '127.0.0.1' || host === 'localhost' || host === '::1';
  const connection = await mysql.createConnection({
    host,
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'cauchera_app',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'cauchera_dev',
    multipleStatements: true,
    timezone: 'Z',
    charset: 'utf8mb4',
    allowPublicKeyRetrieval: process.env.NODE_ENV !== 'production' && isLoopback,
    ssl:
      process.env.MYSQL_SSL === 'true'
        ? { minVersion: 'TLSv1.2', rejectUnauthorized: true }
        : undefined,
  });

  try {
    await runSeed(connection);
    console.info(
      'Seed applied successfully (16 initial tire models, brands, inventory, settings).'
    );
  } finally {
    await connection.end();
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  main().catch((error) => {
    console.error('Seed failed:', error.message);
    process.exit(1);
  });
}
