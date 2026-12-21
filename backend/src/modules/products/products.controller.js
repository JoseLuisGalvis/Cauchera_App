import * as service from './products.service.js';

export async function listBrands(_req, res, next) {
  try {
    const brands = await service.listBrands();
    return res.status(200).json({ items: brands });
  } catch (error) {
    return next(error);
  }
}

export async function listAdmin(req, res, next) {
  try {
    const result = await service.listAdminProducts(req.validatedQuery);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function getAdmin(req, res, next) {
  try {
    const product = await service.getAdminProduct(req.validatedParams.id);
    return res.status(200).json(product);
  } catch (error) {
    return next(error);
  }
}

export async function create(req, res, next) {
  try {
    const created = await service.createProduct(req.body, {
      adminId: req.session.adminId,
      ip: req.ip,
    });
    return res.status(201).json(created);
  } catch (error) {
    return next(error);
  }
}

export async function update(req, res, next) {
  try {
    const updated = await service.updateProduct(req.validatedParams.id, req.body, {
      adminId: req.session.adminId,
      ip: req.ip,
    });
    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
}

export async function toggleStatus(req, res, next) {
  try {
    const result = await service.toggleProductStatus(req.validatedParams.id, req.body.isActive, {
      adminId: req.session.adminId,
      ip: req.ip,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function uploadImage(req, res, next) {
  try {
    const image = await service.uploadProductImage(req.validatedParams.id, req.file, req.body, {
      adminId: req.session.adminId,
      ip: req.ip,
    });
    return res.status(201).json(image);
  } catch (error) {
    return next(error);
  }
}

export async function deleteImage(req, res, next) {
  try {
    await service.deleteProductImage(req.validatedParams.id, req.validatedParams.imageId, {
      adminId: req.session.adminId,
      ip: req.ip,
    });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

export async function listPublic(req, res, next) {
  try {
    const result = await service.listPublicProducts(req.validatedQuery);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function getPublicBySlug(req, res, next) {
  try {
    const product = await service.getPublicProductBySlug(req.validatedParams.slug);
    return res.status(200).json(product);
  } catch (error) {
    return next(error);
  }
}

export async function getFilters(req, res, next) {
  try {
    const filters = await service.getPublicFilters(req.validatedQuery);
    return res.status(200).json(filters);
  } catch (error) {
    return next(error);
  }
}
