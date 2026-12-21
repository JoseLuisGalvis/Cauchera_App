import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const defaultMigrationsDir = path.resolve(__dirname, '../migrations');

dotenv.config({ path: path.join(rootDir, '.env') });

export async function listMigrationFiles(migrationsDir = defaultMigrationsDir) {
  const entries = await fs.readdir(migrationsDir);
  return entries.filter((file) => /^\d+_.+\.sql$/i.test(file)).sort();
}

export async function runMigrations(connection, migrationsDir = defaultMigrationsDir) {
  await connection.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(120) NOT NULL,
      applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (version)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
  `);

  const [appliedRows] = await connection.query('SELECT version FROM schema_migrations');
  const appliedSet = new Set(appliedRows.map((row) => row.version));

  const files = await listMigrationFiles(migrationsDir);
  const newlyApplied = [];

  for (const file of files) {
    if (appliedSet.has(file)) {
      continue;
    }

    const sql = await fs.readFile(path.join(migrationsDir, file), 'utf8');
    await connection.query(sql);
    await connection.execute('INSERT INTO schema_migrations (version) VALUES (?)', [file]);
    newlyApplied.push(file);
  }

  return { totalFiles: files.length, applied: newlyApplied };
}

async function main() {
  const host = process.env.MYSQL_HOST || '127.0.0.1';
  const isLoopback = host === '127.0.0.1' || host === 'localhost' || host === '::1';
  const connection = await mysql.createConnection({
    host,
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_MIGRATE_USER || process.env.MYSQL_USER || 'cauchera_app',
    password: process.env.MYSQL_MIGRATE_PASSWORD || process.env.MYSQL_PASSWORD || '',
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
    const result = await runMigrations(connection);
    if (result.applied.length === 0) {
      console.info(`No pending migrations (${result.totalFiles} already applied).`);
    } else {
      console.info(`Applied migrations: ${result.applied.join(', ')}`);
    }
  } finally {
    await connection.end();
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  main().catch((error) => {
    console.error('Migration failed:', error.message);
    process.exit(1);
  });
}
