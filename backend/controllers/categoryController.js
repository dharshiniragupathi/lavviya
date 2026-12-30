import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../services/categoryService.js';
import { uploadBufferToCloudinary, getAssetFolder } from '../services/cloudinaryService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getCategories = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const includeInactive = isAdmin && req.query.includeInactive === 'true';
  const withCounts = req.query.withCounts === 'true';

  const categories = await listCategories({ includeInactive, withCounts });
  if (!isAdmin && !includeInactive) {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
  }
  res.status(200).json({
    success: true,
    count: categories.length,
    data: {
      categories,
    },
  });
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

  res.status(200).json({
    success: true,
    message:
      result.mode === 'deleted'
        ? 'Category permanently deleted'
        : 'Category deactivated successfully',
    data: result,
  });
});
