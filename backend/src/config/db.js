import mysql from 'mysql2/promise';
import { env } from './env.js';

let pool;

function isLoopbackHost(host) {
  return host === '127.0.0.1' || host === 'localhost' || host === '::1';
}

export function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: env.MYSQL_HOST,
      port: env.MYSQL_PORT,
      user: env.MYSQL_USER,
      password: env.MYSQL_PASSWORD,
      database: env.MYSQL_DATABASE,
      waitForConnections: true,
      connectionLimit: env.MYSQL_POOL_LIMIT,
      queueLimit: 0,
      timezone: 'Z',
      charset: 'utf8mb4',
      decimalNumbers: true,
      allowPublicKeyRetrieval: env.NODE_ENV !== 'production' && isLoopbackHost(env.MYSQL_HOST),
      ssl: env.MYSQL_SSL ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
    });

    // Ensure MySQL CURRENT_TIMESTAMP / NOW() always operate in UTC (Section 12)
    pool.on('connection', (connection) => {
      connection.query("SET time_zone = '+00:00'");
    });
  }
  return pool;
}

export async function checkDbHealth() {
  const dbPool = getPool();
  const [rows] = await dbPool.query('SELECT 1 AS ok');
  return Array.isArray(rows) && rows[0]?.ok === 1;
}

export async function withTransaction(callback) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}
