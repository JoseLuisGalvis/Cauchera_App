import { Router } from 'express';
import { requireAdmin, verifyAdminOrigin } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  createMovementSchema,
  listInventoryQuerySchema,
  listMovementsQuerySchema,
  productIdParamSchema,
  updateMinStockSchema,
} from './inventory.schemas.js';
import * as controller from './inventory.controller.js';

export function createAdminInventoryRouter() {
  const router = Router();
  router.use(requireAdmin);

  router.get('/', validate(listInventoryQuerySchema, 'query'), controller.list);
  router.post(
    '/:productId/movements',
    verifyAdminOrigin,
    validate(productIdParamSchema, 'params'),
    validate(createMovementSchema),
    controller.createMovement
  );
  router.get(
    '/:productId/movements',
    validate(productIdParamSchema, 'params'),
    validate(listMovementsQuerySchema, 'query'),
    controller.listMovements
  );
  router.patch(
    '/:productId/min-stock',
    verifyAdminOrigin,
    validate(productIdParamSchema, 'params'),
    validate(updateMinStockSchema),
    controller.updateMinStock
  );

  return router;
}
