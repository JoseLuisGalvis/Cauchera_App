import multer from 'multer';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES, UPLOAD_LIMITS } from '../config/constants.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: UPLOAD_LIMITS.MAX_IMAGE_BYTES,
    files: 1,
  },
});

export function singleImageUpload(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (!err) {
      return next();
    }
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return next(
        new AppError(ERROR_CODES.VALIDATION_ERROR, 400, 'Image exceeds maximum size of 5 MB')
      );
    }
    return next(new AppError(ERROR_CODES.VALIDATION_ERROR, 400, err.message));
  });
}
