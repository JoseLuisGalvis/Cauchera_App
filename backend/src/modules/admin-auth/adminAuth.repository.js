import { getPool } from '../../config/db.js';

export async function findAdminByEmail(email) {
  const [rows] = await getPool().execute(
    `SELECT id, email, password_hash, is_active, failed_attempts, locked_until, last_login_at
     FROM admins
     WHERE email = ?
     LIMIT 1`,
    [email]
  );
  return rows[0] || null;
}

export async function findAdminById(id) {
  const [rows] = await getPool().execute(
    `SELECT id, email, is_active, last_login_at
     FROM admins
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function recordFailedLogin(id, nextAttempts, lockMinutes) {
  if (lockMinutes > 0) {
    await getPool().execute(
      `UPDATE admins
       SET failed_attempts = ?, locked_until = DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? MINUTE)
       WHERE id = ?`,
      [nextAttempts, lockMinutes, id]
    );
  } else {
    await getPool().execute('UPDATE admins SET failed_attempts = ? WHERE id = ?', [
      nextAttempts,
      id,
    ]);
  }
}

export async function recordSuccessfulLogin(id) {
  await getPool().execute(
    `UPDATE admins
     SET failed_attempts = 0, locked_until = NULL, last_login_at = UTC_TIMESTAMP()
     WHERE id = ?`,
    [id]
  );
}
