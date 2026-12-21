import rateLimit from 'express-rate-limit';
import { ERROR_CODES } from '../config/constants.js';

function createLimiter({ windowMs, max, message, skip = () => false }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    skip,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: ERROR_CODES.RATE_LIMITED,
          message,
        },
      });
    },
  });
}

export function createLoginRateLimiter({ max = 5, skip = () => false } = {}) {
  return createLimiter({
    windowMs: 15 * 60 * 1000,
    max,
    message: 'Too many login attempts, please try again later',
    skip,
  });
}

export function createCheckoutRateLimiter({ max = 10, skip = () => false } = {}) {
  return createLimiter({
    windowMs: 15 * 60 * 1000,
    max,
    message: 'Too many checkout requests, please wait before trying again',
    skip,
  });
}

export function createOrderLookupRateLimiter({ max = 60, skip = () => false } = {}) {
  return createLimiter({
    windowMs: 60 * 60 * 1000,
    max,
    message: 'Too many order lookup requests, please try again later',
    skip,
  });
}

export function createWithdrawalRateLimiter({ max = 5, skip = () => false } = {}) {
  return createLimiter({
    windowMs: 60 * 60 * 1000,
    max,
    message: 'Too many withdrawal requests, please try again later',
    skip,
  });
}
