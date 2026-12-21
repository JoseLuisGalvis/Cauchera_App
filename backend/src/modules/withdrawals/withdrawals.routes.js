import { Router } from 'express';
import { requireAdmin, verifyAdminOrigin } from '../../middlewares/auth.js';
import { createWithdrawalRateLimiter } from '../../middlewares/rateLimit.js';
import { validate } from '../../middlewares/validate.js';
import {
  adminWithdrawalIdParamsSchema,
  adminWithdrawalListQuerySchema,
  adminWithdrawalUpdateSchema,
  createWithdrawalSchema,
} from './withdrawals.schemas.js';
import {
  createAdminWithdrawalsController,
  createPublicWithdrawalsController,
} from './withdrawals.controller.js';

export function createPublicWithdrawalsRouter({ mailerAdapter, skipRateLimit = false } = {}) {
  const router = Router();
  const controller = createPublicWithdrawalsController({ mailerAdapter });
  const limiter = createWithdrawalRateLimiter({ skip: () => skipRateLimit });

  router.post('/', limiter, validate(createWithdrawalSchema), controller.create);
  return router;
}

export function createAdminWithdrawalsRouter() {
  const router = Router();
  const controller = createAdminWithdrawalsController();

  router.use(requireAdmin);
  router.get('/', validate(adminWithdrawalListQuerySchema, 'query'), controller.list);
  router.patch(
    '/:id',
    verifyAdminOrigin,
    validate(adminWithdrawalIdParamsSchema, 'params'),
    validate(adminWithdrawalUpdateSchema),
    controller.update
  );

  return router;
}
