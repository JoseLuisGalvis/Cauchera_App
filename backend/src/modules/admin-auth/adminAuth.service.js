import bcrypt from 'bcrypt';
import { AppError } from '../../utils/AppError.js';
import { ERROR_CODES, SECURITY } from '../../config/constants.js';
import { getPool } from '../../config/db.js';
import { recordAuditLog } from '../../utils/audit.js';
import * as repo from './adminAuth.repository.js';

// Precomputed dummy hash prevents timing oracle when email does not exist
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6N8dP5g4E9r4B2hW5M0mY5S6W1r7s8W';

export async function authenticateAdmin({ email, password, ip }) {
  const admin = await repo.findAdminByEmail(email);

  if (!admin || !admin.is_active) {
    await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
    throw new AppError(ERROR_CODES.UNAUTHORIZED, 401, 'Invalid credentials');
  }

  if (admin.locked_until && new Date(admin.locked_until) > new Date()) {
    throw new AppError(
      ERROR_CODES.ACCOUNT_LOCKED,
      423,
      'Account temporarily locked due to failed login attempts'
    );
  }

  const passwordValid = await bcrypt.compare(password, admin.password_hash);

  if (!passwordValid) {
    const nextAttempts = Number(admin.failed_attempts || 0) + 1;
    const shouldLock = nextAttempts >= SECURITY.MAX_LOGIN_ATTEMPTS;
    await repo.recordFailedLogin(admin.id, nextAttempts, shouldLock ? SECURITY.LOCKOUT_MINUTES : 0);

    if (shouldLock) {
      throw new AppError(
        ERROR_CODES.ACCOUNT_LOCKED,
        423,
        'Account temporarily locked due to failed login attempts'
      );
    }

    throw new AppError(ERROR_CODES.UNAUTHORIZED, 401, 'Invalid credentials');
  }

  await repo.recordSuccessfulLogin(admin.id);
  await recordAuditLog(getPool(), {
    adminId: admin.id,
    action: 'ADMIN_LOGIN',
    entity: 'admin',
    entityId: admin.id,
    ip,
  });

  const updated = await repo.findAdminById(admin.id);
  return {
    id: updated.id,
    email: updated.email,
    lastLoginAt: updated.last_login_at ? new Date(updated.last_login_at).toISOString() : null,
  };
}

export async function getAdminProfile(adminId) {
  const admin = await repo.findAdminById(adminId);
  if (!admin || !admin.is_active) {
    throw new AppError(ERROR_CODES.UNAUTHORIZED, 401, 'Admin session is no longer valid');
  }
  return {
    id: admin.id,
    email: admin.email,
    lastLoginAt: admin.last_login_at ? new Date(admin.last_login_at).toISOString() : null,
  };
}
