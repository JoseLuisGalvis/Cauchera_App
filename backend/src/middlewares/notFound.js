import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../config/constants.js';

export function notFoundMiddleware(req, _res, next) {
  next(
    new AppError(ERROR_CODES.NOT_FOUND, 404, `Route ${req.method} ${req.originalUrl} not found`)
  );
}
