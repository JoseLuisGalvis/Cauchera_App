import * as service from './adminAuth.service.js';

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((err) => (err ? reject(err) : resolve()));
  });
}

function destroySession(req) {
  return new Promise((resolve, reject) => {
    req.session.destroy((err) => (err ? reject(err) : resolve()));
  });
}

export async function login(req, res, next) {
  try {
    const profile = await service.authenticateAdmin({
      email: req.body.email,
      password: req.body.password,
      ip: req.ip,
    });

    await regenerateSession(req);
    req.session.adminId = profile.id;
    req.session.adminEmail = profile.email;
    await saveSession(req);

    return res.status(200).json(profile);
  } catch (error) {
    return next(error);
  }
}

export async function logout(req, res, next) {
  try {
    await destroySession(req);
    res.clearCookie('cauchera.sid');
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

export async function me(req, res, next) {
  try {
    const profile = await service.getAdminProfile(req.session.adminId);
    return res.status(200).json(profile);
  } catch (error) {
    return next(error);
  }
}
