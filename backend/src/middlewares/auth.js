import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../config/constants.js';
import { env } from '../config/env.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function requireAdmin(req, _res, next) {
  if (!req.session || !req.session.adminId) {
    return next(new AppError(ERROR_CODES.UNAUTHORIZED, 401, 'Admin authentication required'));
  }
  return next();
}

export function verifyAdminOrigin(req, _res, next) {
  if (!MUTATING_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  const allowedOrigin = env.FRONTEND_ORIGIN;

  if (!origin || origin !== allowedOrigin) {
    return next(new AppError(ERROR_CODES.FORBIDDEN, 403, 'Invalid or missing Origin header'));
  }

  return next();
}
