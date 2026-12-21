import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
dotenv.config({ path: path.resolve(rootDir, '.env') });

export async function runRestore({
  backupFile,
  database = process.env.RESTORE_DATABASE || process.env.MYSQL_DATABASE || 'cauchera_dev',
  host = process.env.MYSQL_HOST || '127.0.0.1',
  port = String(process.env.MYSQL_PORT || '3306'),
  user = process.env.MYSQL_MIGRATE_USER || process.env.MYSQL_USER,
  password = process.env.MYSQL_MIGRATE_PASSWORD || process.env.MYSQL_PASSWORD || '',
} = {}) {
  if (!backupFile) {
    throw new Error('Usage: npm run db:restore -- <path-to-backup.sql.gz> [target_database]');
  }
  const resolved = path.resolve(backupFile);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Backup file not found: ${resolved}`);
  }
  if (!user) {
    throw new Error('Missing MYSQL_MIGRATE_USER / MYSQL_USER in .env');
  }

  const args = [
    '--host',
    host,
    '--port',
    port,
    '--user',
    user,
    '--default-character-set=utf8mb4',
    database,
  ];

  const client = spawn('mysql', args, {
    env: { ...process.env, MYSQL_PWD: password },
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  let stderr = '';
  client.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  const source = fs.createReadStream(resolved);
  const pipePromise = resolved.endsWith('.gz')
    ? pipeline(source, zlib.createGunzip(), client.stdin)
    : pipeline(source, client.stdin);

  const [exitCode] = await Promise.all([
    new Promise((resolve, reject) => {
      client.on('error', reject);
      client.on('close', resolve);
    }),
    pipePromise,
  ]);

  if (exitCode !== 0) {
    throw new Error(`mysql restore exited with code ${exitCode}: ${stderr.trim()}`);
  }

  return { backupFile: resolved, database };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const backupFile = process.argv[2];
  const targetDb = process.argv[3];
  runRestore({ backupFile, ...(targetDb ? { database: targetDb } : {}) })
    .then((res) => {
      console.info(`Restore OK: ${res.backupFile} -> ${res.database}`);
    })
    .catch((err) => {
      console.error('Restore failed:', err.message);
      process.exit(1);
    });
}
