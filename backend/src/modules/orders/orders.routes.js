import { Router } from 'express';
import { requireAdmin, verifyAdminOrigin } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  createCheckoutRateLimiter,
  createOrderLookupRateLimiter,
} from '../../middlewares/rateLimit.js';
import {
  adminOrderDeliverBodySchema,
  adminOrderIdParamsSchema,
  adminOrderListQuerySchema,
  adminOrderRefundBodySchema,
  adminOrderStatusBodySchema,
  checkoutSchema,
  publicOrderCodeParamsSchema,
  publicOrderTokenQuerySchema,
  retryPaymentBodySchema,
} from './orders.schemas.js';
import { createAdminOrdersController, createOrdersController } from './orders.controller.js';

export function createPublicCheckoutRouter({ mpAdapter, skipRateLimit = false }) {
  const router = Router();
  const controller = createOrdersController({ mpAdapter });
  const checkoutLimiter = createCheckoutRateLimiter({ skip: () => skipRateLimit });

  router.post('/', checkoutLimiter, validate(checkoutSchema), controller.checkout);
  return router;
}

export function createPublicOrdersRouter({ mpAdapter, skipRateLimit = false }) {
  const router = Router();
  const controller = createOrdersController({ mpAdapter });
  const lookupLimiter = createOrderLookupRateLimiter({ skip: () => skipRateLimit });

  router.get(
    '/:code',
    lookupLimiter,
    validate(publicOrderCodeParamsSchema, 'params'),
    validate(publicOrderTokenQuerySchema, 'query'),
    controller.getPublicStatus
  );

  router.post(
    '/:code/retry-payment',
    lookupLimiter,
    validate(publicOrderCodeParamsSchema, 'params'),
    validate(retryPaymentBodySchema),
    controller.retryPayment
  );

  return router;
}

export function createAdminOrdersRouter({ mpAdapter, mailerAdapter }) {
  const router = Router();
  const controller = createAdminOrdersController({ mpAdapter, mailerAdapter });

  router.use(requireAdmin);

  router.get('/', validate(adminOrderListQuerySchema, 'query'), controller.list);
  router.get('/:id', validate(adminOrderIdParamsSchema, 'params'), controller.getById);

  router.patch(
    '/:id/status',
    verifyAdminOrigin,
    validate(adminOrderIdParamsSchema, 'params'),
    validate(adminOrderStatusBodySchema),
    controller.updateStatus
  );

  router.post(
    '/:id/deliver',
    verifyAdminOrigin,
    validate(adminOrderIdParamsSchema, 'params'),
    validate(adminOrderDeliverBodySchema),
    controller.deliver
  );

  router.post(
    '/:id/refund',
    verifyAdminOrigin,
    validate(adminOrderIdParamsSchema, 'params'),
    validate(adminOrderRefundBodySchema),
    controller.refund
  );

  router.post(
    '/:id/verify-payment',
    verifyAdminOrigin,
    validate(adminOrderIdParamsSchema, 'params'),
    controller.verifyPayment
  );

  return router;
}
