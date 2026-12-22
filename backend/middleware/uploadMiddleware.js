import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const storage = multer.memoryStorage();

const imageFileFilter = (_req, file, callback) => {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    callback(
      new ApiError(
        400,
        `Unsupported image format (${file.mimetype}). Allowed formats: JPEG, PNG, WebP, AVIF`
      )
    );
    return;
  }
  callback(null, true);
};

export const uploadImages = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 8,
  },
});

export const uploadSingleImage = uploadImages.single('image');
export const uploadMultipleImages = uploadImages.array('images', 8);
