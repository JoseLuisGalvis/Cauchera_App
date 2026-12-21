import * as service from './settings.service.js';

export async function getPublic(_req, res, next) {
  try {
    const settings = await service.getPublicSettings();
    return res.status(200).json(settings);
  } catch (error) {
    return next(error);
  }
}

export async function getAdmin(_req, res, next) {
  try {
    const settings = await service.getAdminSettings();
    return res.status(200).json(settings);
  } catch (error) {
    return next(error);
  }
}

export async function updateAdmin(req, res, next) {
  try {
    const updated = await service.updateAdminSettings(req.body, {
      adminId: req.session.adminId,
      ip: req.ip,
    });
    return res.status(200).json(updated);
  } catch (error) {
    return next(error);
  }
}

export async function getDashboard(_req, res, next) {
  try {
    const metrics = await service.getDashboard();
    return res.status(200).json(metrics);
  } catch (error) {
    return next(error);
  }
}
