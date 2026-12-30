import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../services/categoryService.js';
import { uploadBufferToCloudinary, getAssetFolder } from '../services/cloudinaryService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getCached,
  invalidateCachePrefixes,
  setCached,
} from '../utils/responseCache.js';

export const getCategories = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const includeInactive = isAdmin && req.query.includeInactive === 'true';
  const withCounts = req.query.withCounts === 'true';

  const canCache = !isAdmin && !includeInactive;
  const cacheKey = `categories:list:${withCounts ? 'counts' : 'plain'}`;

  if (canCache) {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    const hit = getCached(cacheKey);
    if (hit) {
      res.setHeader('X-Cache', 'HIT');
      res.status(200).json(hit);
      return;
    }
  }

  const categories = await listCategories({ includeInactive, withCounts });
  const payload = {
    success: true,
    count: categories.length,
    data: {
      categories,
    },
  };

  if (canCache) {
    setCached(cacheKey, payload);
    res.setHeader('X-Cache', 'MISS');
  }

  res.status(200).json(payload);
});

export const createAdminCategory = asyncHandler(async (req, res) => {
  const payload = { ...req.validatedBody };

  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
      folder: getAssetFolder('categories'),
    });
    payload.image = {
      url: uploaded.url,
      publicId: uploaded.publicId,
    };
  }

  const category = await createCategory(payload);
  invalidateCachePrefixes(['categories:', 'products:']);
  res.status(201).json({
    success: true,
    message: 'Category created successfully',
    data: {
      category,
    },
  });
});

export const updateAdminCategory = asyncHandler(async (req, res) => {
  const payload = { ...req.validatedBody };

  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
      folder: getAssetFolder('categories'),
    });
    payload.image = {
      url: uploaded.url,
      publicId: uploaded.publicId,
    };
  }

  const category = await updateCategory(req.params.id, payload);
  invalidateCachePrefixes(['categories:', 'products:']);
  res.status(200).json({
    success: true,
    message: 'Category updated successfully',
    data: {
      category,
    },
  });
});

export const deleteAdminCategory = asyncHandler(async (req, res) => {
  const permanent = req.query.permanent === 'true';
  const result = await deleteCategory(req.params.id, { permanent });
  invalidateCachePrefixes(['categories:', 'products:']);

  res.status(200).json({
    success: true,
    message:
      result.mode === 'deleted'
        ? 'Category permanently deleted'
        : 'Category deactivated successfully',
    data: result,
  });
});
