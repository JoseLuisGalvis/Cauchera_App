import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../config/constants.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    const payload = {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    };
    return res.status(err.httpStatus).json(payload);
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Validation failed',
        details: err.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Malformed JSON payload',
      },
    });
  }

  logger.error({ err, requestId: req.id, path: req.originalUrl }, 'Unhandled application error');

  return res.status(500).json({
    error: {
      code: ERROR_CODES.INTERNAL_ERROR,
      message: env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
    },
  });
}
