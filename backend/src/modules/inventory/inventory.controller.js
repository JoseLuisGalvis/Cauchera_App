import * as service from './inventory.service.js';

export async function list(req, res, next) {
  try {
    const result = await service.listInventory(req.validatedQuery);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function createMovement(req, res, next) {
  try {
    const result = await service.createMovement(req.validatedParams.productId, req.body, {
      adminId: req.session.adminId,
      ip: req.ip,
    });
    return res.status(201).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function listMovements(req, res, next) {
  try {
    const result = await service.listMovements(req.validatedParams.productId, req.validatedQuery);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function updateMinStock(req, res, next) {
  try {
    const result = await service.updateMinStock(req.validatedParams.productId, req.body.minStock, {
      adminId: req.session.adminId,
      ip: req.ip,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
