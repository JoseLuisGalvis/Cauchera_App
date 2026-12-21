import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { requireAdmin, verifyAdminOrigin } from '../../middlewares/auth.js';
import { updateSettingsSchema } from './settings.schemas.js';
import * as controller from './settings.controller.js';

export function createPublicSettingsRouter() {
  const router = Router();
  router.get('/public', controller.getPublic);
  return router;
}

export function createAdminSettingsRouter() {
  const router = Router();
  router.use(requireAdmin);
  router.get('/', controller.getAdmin);
  router.put('/', verifyAdminOrigin, validate(updateSettingsSchema), controller.updateAdmin);
  return router;
}

export function createAdminDashboardRouter() {
  const router = Router();
  router.use(requireAdmin);
  router.get('/', controller.getDashboard);
  return router;
}
