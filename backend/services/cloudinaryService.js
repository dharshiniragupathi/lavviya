import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cloudinary, { getCloudinaryStatus } from '../config/cloudinary.js';
import env from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_DEV_UPLOADS_DIR = path.resolve(__dirname, '../uploads/dev');
const LOCAL_PUBLIC_ID_PREFIX = 'local/dev/';

const shouldUseLocalDevStorage = () =>
  env.nodeEnv !== 'production' && !getCloudinaryStatus().configured;

const saveLocalDevImage = async (buffer, options = {}) => {
  const subfolder = String(options.folder || 'products')
    .split('/')
    .pop()
    .replace(/[^a-z0-9_-]/gi, '') || 'products';
  const targetDir = path.join(LOCAL_DEV_UPLOADS_DIR, subfolder);
  await fs.mkdir(targetDir, { recursive: true });

  const fileName = `${crypto.randomUUID()}.png`;
  const filePath = path.join(targetDir, fileName);
  await fs.writeFile(filePath, buffer);

  const publicId = `${LOCAL_PUBLIC_ID_PREFIX}${subfolder}/${fileName}`;
  const url = `http://localhost:${env.port}/uploads/dev/${subfolder}/${fileName}`;

  return {
    url,
    publicId,
    width: null,
    height: null,
    format: 'png',
    bytes: buffer.length,
    thumbnailUrl: url,
    previewUrl: url,
  };
};

const deleteLocalDevImage = async (publicId) => {
  const relative = publicId.slice(LOCAL_PUBLIC_ID_PREFIX.length);
  const resolved = path.resolve(LOCAL_DEV_UPLOADS_DIR, relative);
  if (!resolved.startsWith(LOCAL_DEV_UPLOADS_DIR)) {
    throw new ApiError(400, 'Invalid local asset identifier');
  }
  await fs.unlink(resolved).catch(() => null);
  return { publicId, result: 'ok' };
};

/**
 * Verifies live Cloudinary API reachability via admin ping.
 */
export const verifyCloudinaryConnection = async () => {
  const result = await cloudinary.api.ping();
  return result?.status === 'ok';
};

/**
 * Returns the Cloudinary upload folder path for LAAVIYA assets.
 */
export const getAssetFolder = (subfolder = '') =>
  subfolder ? `${env.cloudinary.folder}/${subfolder}` : env.cloudinary.folder;

/**
 * Builds an optimized delivery URL for a Cloudinary asset public ID.
 */
export const buildOptimizedImageUrl = (publicId, options = {}) =>
  cloudinary.url(publicId, {
    fetch_format: 'auto',
    quality: 'auto',
    secure: true,
    ...options,
  });

/**
 * Generates frontend preview variants for a stored Cloudinary image.
 */
export const formatImageWithPreviews = (image) => {
  const plain = typeof image.toObject === 'function' ? image.toObject() : image;
  if (!plain?.publicId) {
    return plain;
  }

  const isOwnedCloudinaryUrl =
    getCloudinaryStatus().configured &&
    (!plain.url || plain.url.includes(`res.cloudinary.com/${env.cloudinary.cloudName}/`));

  if (!isOwnedCloudinaryUrl && plain.url) {
    return {
      ...plain,
      thumbnailUrl: plain.thumbnailUrl || plain.url,
      previewUrl: plain.previewUrl || plain.url,
      zoomUrl: plain.zoomUrl || plain.url,
    };
  }

  return {
    ...plain,
    thumbnailUrl: buildOptimizedImageUrl(plain.publicId, {
      width: 360,
      height: 480,
      crop: 'fill',
      gravity: 'auto',
    }),
    previewUrl: buildOptimizedImageUrl(plain.publicId, {
      width: 960,
      crop: 'limit',
    }),
    zoomUrl: buildOptimizedImageUrl(plain.publicId, {
      width: 1600,
      crop: 'limit',
    }),
  };
};

/**
 * Uploads a single image buffer to Cloudinary via upload_stream.
 */
export const uploadBufferToCloudinary = (buffer, options = {}) => {
  if (shouldUseLocalDevStorage()) {
    return saveLocalDevImage(buffer, options);
  }

  return new Promise((resolve, reject) => {
    const folder = options.folder || getAssetFolder('products');

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        overwrite: false,
        unique_filename: true,
        ...options,
      },
      (error, result) => {
        if (error) {
          reject(
            new ApiError(
              502,
              `Cloudinary upload failed: ${error.message || 'Unknown error'}`
            )
          );
          return;
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
          thumbnailUrl: buildOptimizedImageUrl(result.public_id, {
            width: 360,
            height: 480,
            crop: 'fill',
            gravity: 'auto',
          }),
          previewUrl: buildOptimizedImageUrl(result.public_id, {
            width: 960,
            crop: 'limit',
          }),
        });
      }
    );

    stream.end(buffer);
  });
};

/**
 * Uploads multiple multer file buffers concurrently to Cloudinary.
 */
export const uploadMultipleBuffers = async (files = [], subfolder = 'products') => {
  if (!Array.isArray(files) || files.length === 0) {
    return [];
  }

  const folder = getAssetFolder(subfolder);
  return Promise.all(
    files.map((file) => uploadBufferToCloudinary(file.buffer, { folder }))
  );
};

/**
 * Deletes an image asset from Cloudinary by publicId.
 */
export const deleteCloudinaryImage = async (publicId) => {
  if (!publicId) {
    throw new ApiError(400, 'Cloudinary publicId is required');
  }

  if (publicId.startsWith(LOCAL_PUBLIC_ID_PREFIX)) {
    return deleteLocalDevImage(publicId);
  }

  if (shouldUseLocalDevStorage()) {
    return { publicId, result: 'not found' };
  }

  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: 'image',
    invalidate: true,
  });

  if (result?.result !== 'ok' && result?.result !== 'not found') {
    throw new ApiError(502, `Failed to delete Cloudinary asset: ${publicId}`);
  }

  return {
    publicId,
    result: result?.result || 'unknown',
  };
};

/**
 * Deletes multiple Cloudinary assets safely (best-effort cleanup).
 */
export const deleteCloudinaryImages = async (publicIds = []) => {
  const validIds = publicIds.filter(Boolean);
  if (validIds.length === 0) return [];
  return Promise.all(validIds.map((id) => deleteCloudinaryImage(id)));
};

/**
 * Uploads a replacement image first, then deletes the superseded Cloudinary asset.
 */
export const replaceCloudinaryImage = async (
  oldPublicId,
  fileBuffer,
  subfolder = 'products'
) => {
  const uploaded = await uploadBufferToCloudinary(fileBuffer, {
    folder: getAssetFolder(subfolder),
  });

  if (oldPublicId && oldPublicId !== uploaded.publicId) {
    await deleteCloudinaryImage(oldPublicId).catch(() => null);
  }

  return uploaded;
};
