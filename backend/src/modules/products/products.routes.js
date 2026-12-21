import { Router } from 'express';
import { requireAdmin, verifyAdminOrigin } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { singleImageUpload } from '../../middlewares/upload.js';
import {
  adminListProductsQuerySchema,
  createProductSchema,
  imageDeleteParamSchema,
  imageMetaSchema,
  numericIdParamSchema,
  publicFiltersQuerySchema,
  publicListProductsQuerySchema,
  slugParamSchema,
  toggleStatusSchema,
  updateProductSchema,
} from './products.schemas.js';
import * as controller from './products.controller.js';

export function createPublicProductsRouter() {
  const router = Router();
  router.get('/', validate(publicListProductsQuerySchema, 'query'), controller.listPublic);
  router.get('/:slug', validate(slugParamSchema, 'params'), controller.getPublicBySlug);
  return router;
}

export function createPublicFiltersRouter() {
  const router = Router();
  router.get('/', validate(publicFiltersQuerySchema, 'query'), controller.getFilters);
  return router;
}

export function createAdminProductsRouter() {
  const router = Router();
  router.use(requireAdmin);

  router.get('/brands', controller.listBrands);
  router.get('/', validate(adminListProductsQuerySchema, 'query'), controller.listAdmin);
  router.post('/', verifyAdminOrigin, validate(createProductSchema), controller.create);
  router.get('/:id', validate(numericIdParamSchema, 'params'), controller.getAdmin);
  router.put(
    '/:id',
    verifyAdminOrigin,
    validate(numericIdParamSchema, 'params'),
    validate(updateProductSchema),
    controller.update
  );
  router.patch(
    '/:id/status',
    verifyAdminOrigin,
    validate(numericIdParamSchema, 'params'),
    validate(toggleStatusSchema),
    controller.toggleStatus
  );
  router.post(
    '/:id/images',
    verifyAdminOrigin,
    validate(numericIdParamSchema, 'params'),
    singleImageUpload,
    validate(imageMetaSchema),
    controller.uploadImage
  );
  router.delete(
    '/:id/images/:imageId',
    verifyAdminOrigin,
    validate(imageDeleteParamSchema, 'params'),
    controller.deleteImage
  );

  return router;
}
