import * as service from './withdrawals.service.js';

export function createPublicWithdrawalsController({ mailerAdapter }) {
  return {
    async create(req, res, next) {
      try {
        const result = await service.createPublicWithdrawalRequest(req.body, { mailerAdapter });
        return res.status(result.alreadySubmitted ? 200 : 201).json({
          id: result.id,
          status: result.status,
          orderCode: result.orderCode,
        });
      } catch (error) {
        return next(error);
      }
    },
  };
}

export function createAdminWithdrawalsController() {
  return {
    async list(req, res, next) {
      try {
        const result = await service.listAdminWithdrawals(req.validatedQuery);
        return res.status(200).json(result);
      } catch (error) {
        return next(error);
      }
    },

    async update(req, res, next) {
      try {
        const result = await service.updateAdminWithdrawal(req.validatedParams.id, req.body, {
          adminId: req.session.adminId,
          ip: req.ip,
        });
        return res.status(200).json(result);
      } catch (error) {
        return next(error);
      }
    },
  };
}
