export class AppError extends Error {
  constructor(code, httpStatus, message, details = null) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.details = details;
    this.isOperational = true;
  }
}
