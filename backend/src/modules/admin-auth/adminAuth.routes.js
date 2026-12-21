import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { requireAdmin, verifyAdminOrigin } from '../../middlewares/auth.js';
import { createLoginRateLimiter } from '../../middlewares/rateLimit.js';
import { loginSchema } from './adminAuth.schemas.js';
import * as controller from './adminAuth.controller.js';

export function createAdminAuthRouter({ loginRateLimitMax = 5, skipRateLimit = false } = {}) {
  const router = Router();
  const loginLimiter = createLoginRateLimiter({
    max: loginRateLimitMax,
    skip: () => skipRateLimit,
  });

  router.post('/login', verifyAdminOrigin, loginLimiter, validate(loginSchema), controller.login);
  router.post('/logout', verifyAdminOrigin, requireAdmin, controller.logout);
  router.get('/me', requireAdmin, controller.me);

  return router;
}
