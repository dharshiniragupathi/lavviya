import {
  addProductImages,
  createProduct,
  deleteOrDeactivateProduct,
  getProductById,
  getProductBySlug,
  listProducts,
  removeProductImage,
  reorderProductImages,
  replaceProductImage,
  updateProduct,
  updateProductStock,
} from '../services/productService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getCached,
  invalidateCachePrefixes,
  setCached,
} from '../utils/responseCache.js';

const buildProductsCacheKey = (query = {}) => {
  const entries = Object.entries(query)
    .filter(([, value]) => value !== '' && value !== undefined && value !== null)
    .sort(([a], [b]) => a.localeCompare(b));
  return `products:list:${JSON.stringify(entries)}`;
};

export const getProducts = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const cacheKey = buildProductsCacheKey(req.query);

  if (!isAdmin) {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    const hit = getCached(cacheKey);
    if (hit) {
      res.setHeader('X-Cache', 'HIT');
      res.status(200).json(hit);
      return;
    }
  }

  const data = await listProducts(req.query, isAdmin);
  const payload = {
    success: true,
    data,
  };

  if (!isAdmin) {
    setCached(cacheKey, payload);
    res.setHeader('X-Cache', 'MISS');
  }

  res.status(200).json(payload);
});

export const getProductDetails = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const slugKey = String(req.params.slug || '').trim().toLowerCase();
  const cacheKey = `products:detail:${slugKey}`;

  if (!isAdmin) {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    const hit = getCached(cacheKey);
    if (hit) {
      res.setHeader('X-Cache', 'HIT');
      res.status(200).json(hit);
      return;
    }
  }

  const product = await getProductBySlug(req.params.slug, isAdmin);
  const payload = {
    success: true,
    data: {
      product,
    },
  };

  if (!isAdmin) {
    setCached(cacheKey, payload);
    res.setHeader('X-Cache', 'MISS');
  }

  res.status(200).json(payload);
});

export const createAdminProduct = asyncHandler(async (req, res) => {
  const product = await createProduct(req.validatedBody, req.files);
  invalidateCachePrefixes(['products:', 'categories:']);
  res.status(201).json({
    success: true,
    message: 'Product created successfully',
    data: {
      product,
    },
  });
});

export const getAdminProductById = asyncHandler(async (req, res) => {
  const product = await getProductById(req.params.id);

  res.status(200).json({
    success: true,
    data: {
      product,
    },
  });
});

export const updateAdminProduct = asyncHandler(async (req, res) => {
  const product = await updateProduct(
    req.params.id,
    req.validatedBody,
    req.files,
    req.user
  );
  invalidateCachePrefixes(['products:', 'categories:']);
  res.status(200).json({
    success: true,
    message: 'Product updated successfully',
    data: {
      product,
    },
  });
});

export const updateAdminProductStock = asyncHandler(async (req, res) => {
  const { updates, reason } = req.body || {};
  const product = await updateProductStock(
    req.params.id,
    updates,
    reason,
    req.user
  );

  invalidateCachePrefixes(['products:', 'categories:']);

  res.status(200).json({
    success: true,
    message: 'Product stock updated successfully',
    data: {
      product,
    },
  });
});

export const reorderAdminProductImages = asyncHandler(async (req, res) => {
  const { orderedPublicIds, primaryPublicId } = req.body || {};
  const product = await reorderProductImages(
    req.params.id,
    orderedPublicIds,
    primaryPublicId
  );

  invalidateCachePrefixes(['products:']);

  res.status(200).json({
    success: true,
    message: 'Product images reordered successfully',
    data: {
      product,
    },
  });
});

export const deleteAdminProduct = asyncHandler(async (req, res) => {
  const permanent = req.query.permanent === 'true';
  const result = await deleteOrDeactivateProduct(req.params.id, { permanent });

  invalidateCachePrefixes(['products:', 'categories:']);

  res.status(200).json({
    success: true,
    message:
      result.mode === 'deleted'
        ? 'Product permanently deleted'
        : 'Product deactivated successfully',
    data: result,
  });
});

export const uploadAdminProductImages = asyncHandler(async (req, res) => {
  const product = await addProductImages(
    req.params.id,
    req.files,
    req.body?.alt
  );

  invalidateCachePrefixes(['products:']);

  res.status(200).json({
    success: true,
    message: 'Product images uploaded successfully',
    data: {
      product,
    },
  });
});

export const replaceAdminProductImage = asyncHandler(async (req, res) => {
  const oldPublicId = req.body?.oldPublicId || req.query.oldPublicId;
  const product = await replaceProductImage(
    req.params.id,
    oldPublicId,
    req.file
  );

  invalidateCachePrefixes(['products:']);

  res.status(200).json({
    success: true,
    message: 'Product image replaced successfully',
    data: {
      product,
    },
  });
});

export const deleteAdminProductImage = asyncHandler(async (req, res) => {
  const publicId = req.body?.publicId || req.query.publicId;
  const product = await removeProductImage(req.params.id, publicId);

  invalidateCachePrefixes(['products:']);

  res.status(200).json({
    success: true,
    message: 'Product image deleted successfully',
    data: {
      product,
    },
  });
});
