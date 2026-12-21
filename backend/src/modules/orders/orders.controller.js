import * as service from './orders.service.js';
import * as adminService from './adminOrders.service.js';

export function createOrdersController({ mpAdapter }) {
  return {
    async checkout(req, res, next) {
      try {
        const idempotencyKey = req.headers['idempotency-key'];
        const result = await service.createCheckoutOrder(req.body, {
          idempotencyKey: typeof idempotencyKey === 'string' ? idempotencyKey : '',
          mpAdapter,
        });
        return res.status(result.idempotentReplay ? 200 : 201).json({
          code: result.code,
          ...(result.token ? { token: result.token } : {}),
          ...(result.initPoint ? { initPoint: result.initPoint } : {}),
          total: result.total,
        });
      } catch (error) {
        return next(error);
      }
    },

    async getPublicStatus(req, res, next) {
      try {
        const result = await service.getPublicOrderStatus(
          req.validatedParams.code,
          req.validatedQuery.token
        );
        return res.status(200).json(result);
      } catch (error) {
        return next(error);
      }
    },

    async retryPayment(req, res, next) {
      try {
        const result = await service.retryOrderPayment(req.validatedParams.code, req.body.token, {
          mpAdapter,
        });
        return res.status(200).json(result);
      } catch (error) {
        return next(error);
      }
    },
  };
}

export function createAdminOrdersController({ mpAdapter, mailerAdapter }) {
  return {
    async list(req, res, next) {
      try {
        const result = await adminService.listAdminOrders(req.validatedQuery);
        return res.status(200).json(result);
      } catch (error) {
        return next(error);
      }
    },

    async getById(req, res, next) {
      try {
        const result = await adminService.getAdminOrderDetail(req.validatedParams.id);
        return res.status(200).json(result);
      } catch (error) {
        return next(error);
      }
    },

    async updateStatus(req, res, next) {
      try {
        const result = await adminService.transitionAdminOrderStatus(
          req.validatedParams.id,
          req.body,
          {
            adminId: req.session.adminId,
            ip: req.ip,
            mailerAdapter,
          }
        );
        return res.status(200).json(result);
      } catch (error) {
        return next(error);
      }
    },

    async deliver(req, res, next) {
      try {
        const result = await adminService.deliverAdminOrder(req.validatedParams.id, req.body, {
          adminId: req.session.adminId,
          ip: req.ip,
        });
        return res.status(200).json(result);
      } catch (error) {
        return next(error);
      }
    },

    async refund(req, res, next) {
      try {
        const result = await adminService.refundAdminOrder(req.validatedParams.id, req.body, {
          adminId: req.session.adminId,
          ip: req.ip,
          mpAdapter,
          mailerAdapter,
        });
        return res.status(200).json(result);
      } catch (error) {
        return next(error);
      }
    },

    async verifyPayment(req, res, next) {
      try {
        const result = await adminService.verifyAdminOrderPayment(req.validatedParams.id, {
          adminId: req.session.adminId,
          ip: req.ip,
          mpAdapter,
          mailerAdapter,
        });
        return res.status(200).json(result);
      } catch (error) {
        return next(error);
      }
    },
  };
}
