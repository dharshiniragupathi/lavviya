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

export const getProducts = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const data = await listProducts(req.query, isAdmin);
  if (!isAdmin) {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
  }

  res.status(200).json({
    success: true,
    data,
  });
});

export const getProductDetails = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const product = await getProductBySlug(req.params.slug, isAdmin);
  if (!isAdmin) {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
  }

  res.status(200).json({
    success: true,
    data: {
      product,
    },
  });
});

export const createAdminProduct = asyncHandler(async (req, res) => {
  const product = await createProduct(req.validatedBody, req.files);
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

  res.status(200).json({
    success: true,
    message: 'Product image deleted successfully',
    data: {
      product,
    },
  });
});
