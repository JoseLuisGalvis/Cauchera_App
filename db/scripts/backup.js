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

const RETENTION_DAYS = Number(process.env.BACKUP_RETENTION_DAYS || 14);
const BACKUP_DIR = path.resolve(rootDir, process.env.BACKUP_DIR || 'backups');

export function pruneOldBackups(dir, retentionDays = RETENTION_DAYS) {
  if (!fs.existsSync(dir)) return 0;
  const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
  let removed = 0;

  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.sql.gz') && !name.endsWith('.sql')) continue;
    const fullPath = path.join(dir, name);
    const stat = fs.statSync(fullPath);
    if (stat.isFile() && stat.mtimeMs < cutoff) {
      fs.unlinkSync(fullPath);
      removed += 1;
    }
  }
  return removed;
}

export async function runBackup({
  database = process.env.BACKUP_DATABASE || process.env.MYSQL_DATABASE || 'cauchera_dev',
  host = process.env.MYSQL_HOST || '127.0.0.1',
  port = String(process.env.MYSQL_PORT || '3306'),
  user = process.env.MYSQL_MIGRATE_USER || process.env.MYSQL_USER,
  password = process.env.MYSQL_MIGRATE_PASSWORD || process.env.MYSQL_PASSWORD || '',
  outputDir = BACKUP_DIR,
  retentionDays = RETENTION_DAYS,
} = {}) {
  if (!user) {
    throw new Error('Missing MYSQL_MIGRATE_USER / MYSQL_USER in .env');
  }

  fs.mkdirSync(outputDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `${database}_${stamp}.sql.gz`;
  const outputPath = path.join(outputDir, filename);

  const args = [
    '--host',
    host,
    '--port',
    port,
    '--user',
    user,
    '--single-transaction',
    '--quick',
    '--routines',
    '--triggers',
    '--set-gtid-purged=OFF',
    database,
  ];

  const dump = spawn('mysqldump', args, {
    env: { ...process.env, MYSQL_PWD: password },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stderr = '';
  dump.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  const gzip = zlib.createGzip({ level: 6 });
  const out = fs.createWriteStream(outputPath);

  const pipePromise = pipeline(dump.stdout, gzip, out);
  const exitCode = await new Promise((resolve, reject) => {
    dump.on('error', reject);
    dump.on('close', resolve);
  });

  await pipePromise;

  if (exitCode !== 0) {
    if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
    throw new Error(`mysqldump exited with code ${exitCode}: ${stderr.trim()}`);
  }

  const bytes = fs.statSync(outputPath).size;
  const pruned = pruneOldBackups(outputDir, retentionDays);
  return { outputPath, filename, bytes, pruned, database };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const customDb = process.argv[2];
  runBackup(customDb ? { database: customDb } : {})
    .then((res) => {
      console.info(
        `Backup OK: ${res.filename} (${res.bytes} bytes, db=${res.database}, pruned=${res.pruned})`
      );
    })
    .catch((err) => {
      console.error('Backup failed:', err.message);
      process.exit(1);
    });
}
