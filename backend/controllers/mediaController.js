import Product from '../models/Product.js';
import {
  deleteCloudinaryImage,
  formatImageWithPreviews,
  replaceCloudinaryImage,
  uploadMultipleBuffers,
} from '../services/cloudinaryService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const uploadAdminMedia = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    throw new ApiError(400, 'Please attach at least one image file');
  }

  const folder =
    req.body?.folder === 'categories' ? 'categories' : 'products';
  const uploaded = await uploadMultipleBuffers(req.files, folder);

  res.status(201).json({
    success: true,
    message: 'Images uploaded to Cloudinary',
    data: {
      images: uploaded,
    },
  });
});

export const replaceAdminMedia = asyncHandler(async (req, res) => {
  const oldPublicId = req.body?.oldPublicId || req.query.oldPublicId;
  if (!oldPublicId) {
    throw new ApiError(400, 'oldPublicId is required');
  }
  if (!req.file) {
    throw new ApiError(400, 'Replacement image file is required');
  }

  const folder =
    req.body?.folder === 'categories' ? 'categories' : 'products';
  const uploaded = await replaceCloudinaryImage(
    oldPublicId,
    req.file.buffer,
    folder
  );

  await Product.updateMany(
    { 'images.publicId': oldPublicId },
    {
      $set: {
        'images.$.url': uploaded.url,
        'images.$.publicId': uploaded.publicId,
      },
    }
  );

  res.status(200).json({
    success: true,
    message: 'Image replaced successfully',
    data: {
      image: uploaded,
    },
  });
});

export const deleteAdminMedia = asyncHandler(async (req, res) => {
  const publicId = req.body?.publicId || req.query.publicId;
  if (!publicId) {
    throw new ApiError(400, 'publicId is required');
  }

  const result = await deleteCloudinaryImage(publicId);

  await Product.updateMany(
    { 'images.publicId': publicId },
    { $pull: { images: { publicId } } }
  );

  res.status(200).json({
    success: true,
    message: 'Image deleted from Cloudinary',
    data: result,
  });
});

export const getMediaPreview = asyncHandler(async (req, res) => {
  const publicId = req.query.publicId;
  if (!publicId) {
    throw new ApiError(400, 'publicId query parameter is required');
  }

  res.status(200).json({
    success: true,
    data: formatImageWithPreviews({ publicId }),
  });
});
