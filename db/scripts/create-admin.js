import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import mysql from 'mysql2/promise';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(rootDir, '.env') });

export const BCRYPT_ROUNDS = 12;

export const adminInputSchema = z.object({
  email: z.string().trim().email().max(191).toLowerCase(),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters long')
    .max(128)
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
    .regex(/[a-z]/, 'Password must include at least one lowercase letter')
    .regex(/[0-9]/, 'Password must include at least one digit'),
});

export async function hashAdminPassword(plainPassword) {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

export async function createAdminAccount(connection, rawInput) {
  const { email, password } = adminInputSchema.parse(rawInput);
  const passwordHash = await hashAdminPassword(password);

  const [result] = await connection.execute(
    'INSERT INTO admins (email, password_hash, is_active) VALUES (?, ?, 1)',
    [email, passwordHash]
  );

  return { id: result.insertId, email };
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--email' && argv[i + 1]) {
      args.email = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--password' && argv[i + 1]) {
      args.password = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

async function promptMissing(args) {
  if (args.email && args.password) {
    return args;
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const email = args.email || (await rl.question('Admin email: '));
    const password =
      args.password || (await rl.question('Admin password (min 10 chars, upper+lower+digit): '));
    return { email, password };
  } finally {
    rl.close();
  }
}

async function main() {
  const cliArgs = parseCliArgs(process.argv.slice(2));
  const input = await promptMissing(cliArgs);

  const host = process.env.MYSQL_HOST || '127.0.0.1';
  const isLoopback = host === '127.0.0.1' || host === 'localhost' || host === '::1';
  const connection = await mysql.createConnection({
    host,
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'cauchera_app',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'cauchera_dev',
    timezone: 'Z',
    charset: 'utf8mb4',
    allowPublicKeyRetrieval: process.env.NODE_ENV !== 'production' && isLoopback,
    ssl:
      process.env.MYSQL_SSL === 'true'
        ? { minVersion: 'TLSv1.2', rejectUnauthorized: true }
        : undefined,
  });

  try {
    const created = await createAdminAccount(connection, input);
    console.info(`Admin created successfully (id=${created.id}, email=${created.email}).`);
  } finally {
    await connection.end();
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  main().catch((error) => {
    console.error('Admin creation failed:', error.message);
    process.exit(1);
  });
}
