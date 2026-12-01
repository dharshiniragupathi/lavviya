import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import {
  deleteCloudinaryImage,
  deleteCloudinaryImages,
  formatImageWithPreviews,
  replaceCloudinaryImage,
  uploadMultipleBuffers,
} from './cloudinaryService.js';

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { sellingPrice: 1, createdAt: -1 },
  price_desc: { sellingPrice: -1, createdAt: -1 },
  name_asc: { name: 1 },
  featured: { isFeatured: -1, createdAt: -1 },
};

const decorateProduct = (productDoc) => {
  const product =
    typeof productDoc.toObject === 'function'
      ? productDoc.toObject()
      : productDoc;

  if (Array.isArray(product.images)) {
    product.images = product.images.map(formatImageWithPreviews);
  }
  product.inStock = Number(product.totalStock || 0) > 0;
  return product;
};

const resolveCategoryFilter = async (categoryParam) => {
  if (!categoryParam) return null;
  if (mongoose.Types.ObjectId.isValid(categoryParam)) {
    return categoryParam;
  }

  const category = await Category.findOne({
    slug: String(categoryParam).trim().toLowerCase(),
  }).select('_id');

  return category ? category._id : new mongoose.Types.ObjectId();
};

/**
 * Queries products with pagination, search, filtering, and sorting.
 */
export const listProducts = async (query = {}, isAdmin = false) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 12));
  const skip = (page - 1) * limit;

  const filter = {};
  const includeInactive = isAdmin && query.includeInactive === 'true';
  if (!includeInactive) {
    filter.isActive = true;
  }

  if (query.category) {
    filter.category = await resolveCategoryFilter(query.category);
  }

  if (query.featured === 'true') {
    filter.isFeatured = true;
  } else if (query.featured === 'false') {
    filter.isFeatured = false;
  }

  if (query.newArrival === 'true') {
    filter.isNewArrival = true;
  }

  if (query.inStock === 'true') {
    filter.totalStock = { $gt: 0 };
  }

  if (query.size) {
    const sizes = String(query.size)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (sizes.length > 0) {
      filter.sizes = { $in: sizes };
    }
  }

  if (query.colour) {
    const colours = String(query.colour)
      .split(',')
      .map((c) => new RegExp(`^${c.trim()}$`, 'i'));
    if (colours.length > 0) {
      filter['colours.name'] = { $in: colours };
    }
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.sellingPrice = {};
    if (query.minPrice !== undefined && query.minPrice !== '') {
      filter.sellingPrice.$gte = Number(query.minPrice);
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      filter.sellingPrice.$lte = Number(query.maxPrice);
    }
  }

  const searchTerm = (query.search || query.q || '').trim();
  if (searchTerm) {
    const regex = new RegExp(
      searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );
    filter.$or = [
      { name: regex },
      { description: regex },
      { sku: regex },
      { 'fabricDetails.fabric': regex },
    ];
  }

  const sortOrder = SORT_OPTIONS[query.sort] || SORT_OPTIONS.newest;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    products: products.map(decorateProduct),
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
};

/**
 * Fetches a single product by slug (active-only unless admin requests inactive).
 */
export const getProductBySlug = async (slug, isAdmin = false) => {
  const filter = { slug: String(slug).trim().toLowerCase() };
  if (!isAdmin) {
    filter.isActive = true;
  }

  const product = await Product.findOne(filter)
    .populate('category', 'name slug attributeSchema')
    .lean();

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  return decorateProduct(product);
};

/**
 * Creates a product and optionally uploads multipart images to Cloudinary.
 */
export const createProduct = async (payload, files = []) => {
  const categoryExists = await Category.findById(payload.category).select('_id');
  if (!categoryExists) {
    throw new ApiError(404, 'Selected category does not exist');
  }

  let uploadedImages = [];
  if (Array.isArray(files) && files.length > 0) {
    uploadedImages = await uploadMultipleBuffers(files, 'products');
  }

  const existingImages = Array.isArray(payload.images) ? payload.images : [];
  const mergedImages = [
    ...existingImages,
    ...uploadedImages.map((img, index) => ({
      url: img.url,
      publicId: img.publicId,
      alt: payload.name || '',
      isPrimary: existingImages.length === 0 && index === 0,
      sortOrder: existingImages.length + index,
    })),
  ];

  try {
    const product = await Product.create({
      ...payload,
      images: mergedImages,
    });
    const populated = await product.populate('category', 'name slug');
    return decorateProduct(populated);
  } catch (error) {
    if (uploadedImages.length > 0) {
      await deleteCloudinaryImages(uploadedImages.map((i) => i.publicId)).catch(
        () => null
      );
    }
    throw error;
  }
};

/**
 * Updates an existing product by ID and optionally appends newly uploaded images.
 */
export const updateProduct = async (productId, payload, files = []) => {
  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  if (payload.category) {
    const categoryExists = await Category.findById(payload.category).select('_id');
    if (!categoryExists) {
      throw new ApiError(404, 'Selected category does not exist');
    }
  }

  let uploadedImages = [];
  if (Array.isArray(files) && files.length > 0) {
    uploadedImages = await uploadMultipleBuffers(files, 'products');
  }

  const updatableFields = [
    'name',
    'slug',
    'description',
    'category',
    'sellingPrice',
    'originalPrice',
    'sku',
    'sizes',
    'colours',
    'variants',
    'fabricDetails',
    'careInstructions',
    'attributes',
    'isFeatured',
    'isNewArrival',
    'isActive',
  ];

  for (const field of updatableFields) {
    if (payload[field] !== undefined) {
      product[field] = payload[field];
    }
  }

  if (payload.images !== undefined) {
    product.images = payload.images;
  }

  if (uploadedImages.length > 0) {
    const baseCount = product.images.length;
    uploadedImages.forEach((img, index) => {
      product.images.push({
        url: img.url,
        publicId: img.publicId,
        alt: product.name,
        isPrimary: baseCount === 0 && index === 0,
        sortOrder: baseCount + index,
      });
    });
  }

  try {
    await product.save();
    const populated = await product.populate('category', 'name slug');
    return decorateProduct(populated);
  } catch (error) {
    if (uploadedImages.length > 0) {
      await deleteCloudinaryImages(uploadedImages.map((i) => i.publicId)).catch(
        () => null
      );
    }
    throw error;
  }
};

/**
 * Appends multiple uploaded Cloudinary images to a product.
 */
export const addProductImages = async (productId, files = [], altText = '') => {
  if (!Array.isArray(files) || files.length === 0) {
    throw new ApiError(400, 'At least one image file is required');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const uploaded = await uploadMultipleBuffers(files, 'products');
  const baseCount = product.images.length;

  uploaded.forEach((img, index) => {
    product.images.push({
      url: img.url,
      publicId: img.publicId,
      alt: altText || product.name,
      isPrimary: baseCount === 0 && index === 0,
      sortOrder: baseCount + index,
    });
  });

  try {
    await product.save();
    return decorateProduct(product);
  } catch (error) {
    await deleteCloudinaryImages(uploaded.map((i) => i.publicId)).catch(
      () => null
    );
    throw error;
  }
};

/**
 * Replaces a specific product image on Cloudinary and updates MongoDB.
 */
export const replaceProductImage = async (productId, oldPublicId, file) => {
  if (!oldPublicId) {
    throw new ApiError(400, 'oldPublicId is required');
  }
  if (!file) {
    throw new ApiError(400, 'Replacement image file is required');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const targetImage = product.images.find(
    (img) => img.publicId === oldPublicId
  );
  if (!targetImage) {
    throw new ApiError(404, 'Target product image not found');
  }

  const uploaded = await replaceCloudinaryImage(
    oldPublicId,
    file.buffer,
    'products'
  );

  targetImage.url = uploaded.url;
  targetImage.publicId = uploaded.publicId;

  await product.save();
  return decorateProduct(product);
};

/**
 * Deletes a specific image from both Cloudinary and the Product document.
 */
export const removeProductImage = async (productId, publicId) => {
  if (!publicId) {
    throw new ApiError(400, 'publicId is required');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const exists = product.images.some((img) => img.publicId === publicId);
  if (!exists) {
    throw new ApiError(404, 'Image not found on product');
  }

  await deleteCloudinaryImage(publicId);

  product.images = product.images.filter((img) => img.publicId !== publicId);
  if (product.images.length > 0 && !product.images.some((img) => img.isPrimary)) {
    product.images[0].isPrimary = true;
  }

  await product.save();
  return decorateProduct(product);
};

/**
 * Soft-deactivates a product by default, or permanently deletes it + Cloudinary assets.
 */
export const deleteOrDeactivateProduct = async (
  productId,
  { permanent = false } = {}
) => {
  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  if (!permanent) {
    product.isActive = false;
    await product.save();
    return {
      mode: 'deactivated',
      product: decorateProduct(product),
    };
  }

  const publicIds = (product.images || []).map((img) => img.publicId);
  await deleteCloudinaryImages(publicIds);
  await product.deleteOne();

  return {
    mode: 'deleted',
    deletedId: productId,
    deletedImagesCount: publicIds.length,
  };
};
