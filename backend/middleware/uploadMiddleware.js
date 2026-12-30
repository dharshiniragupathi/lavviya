import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const hasValidImageSignature = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return false;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return true;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return true;
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }

  // AVIF / HEIF container: ....ftyp(avif|avis|mif1|msf1)
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii');
    if (['avif', 'avis', 'mif1', 'msf1'].includes(brand)) {
      return true;
    }
  }

  return false;
};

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
    fileSize: 10 * 1024 * 1024,
    files: 8,
  },
});

export const validateImageSignatures = (req, _res, next) => {
  const files = [];
  if (req.file) files.push(req.file);
  if (Array.isArray(req.files)) files.push(...req.files);

  for (const file of files) {
    if (!hasValidImageSignature(file.buffer)) {
      next(
        new ApiError(
          400,
          `Invalid image file content for "${file.originalname || 'upload'}". File signature does not match JPEG, PNG, WebP, or AVIF.`
        )
      );
      return;
    }
  }

  next();
};

export const uploadSingleImage = uploadImages.single('image');
export const uploadMultipleImages = uploadImages.array('images', 8);
