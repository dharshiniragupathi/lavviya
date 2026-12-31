import mongoose from 'mongoose';
import Category from '../models/Category.js';
import InventoryLog from '../models/InventoryLog.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { toSlug } from '../utils/slugify.js';
import {
  deleteCloudinaryImage,
  deleteCloudinaryImages,
  formatImageWithPreviews,
  replaceCloudinaryImage,
  uploadMultipleBuffers,
} from './cloudinaryService.js';

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

  const lowStockThreshold = Math.max(1, Number(query.threshold) || 5);
  if (query.stockStatus === 'out') {
    filter.totalStock = 0;
  } else if (query.stockStatus === 'low') {
    filter.totalStock = { $gt: 0, $lte: lowStockThreshold };
  } else if (query.stockStatus === 'in') {
    filter.totalStock = { $gt: lowStockThreshold };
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
      .map((c) => c.trim())
      .filter(Boolean)
      .map((c) => new RegExp(`^${escapeRegex(c)}$`, 'i'));
    if (colours.length > 0) {
      filter['colours.name'] = { $in: colours };
    }
  }

  const priceFilter = {};
  if (query.minPrice !== undefined && query.minPrice !== '') {
    const min = Number(query.minPrice);
    if (Number.isFinite(min)) {
      priceFilter.$gte = min;
    }
  }
  if (query.maxPrice !== undefined && query.maxPrice !== '') {
    const max = Number(query.maxPrice);
    if (Number.isFinite(max)) {
      priceFilter.$lte = max;
    }
  }
  if (Object.keys(priceFilter).length > 0) {
    filter.sellingPrice = priceFilter;
  }

  const searchTerm = (query.search || query.q || '').trim().slice(0, 100);
  if (searchTerm) {
    const regex = new RegExp(escapeRegex(searchTerm), 'i');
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

export const getProductById = async (productId) => {
  const product = await Product.findById(productId)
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

  const slugCandidate = payload.slug || toSlug(payload.name || '');
  if (slugCandidate) {
    const existingSlug = await Product.findOne({ slug: slugCandidate })
      .select('_id')
      .lean();
    if (existingSlug) {
      const skuTail =
        String(payload.sku || '')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '')
          .slice(-6) || Date.now().toString(36).slice(-4);
      payload.slug = `${slugCandidate}-${skuTail}`;
    } else {
      payload.slug = slugCandidate;
    }
  }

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
export const updateProduct = async (productId, payload, files = [], actor = null) => {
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

  const previousVariantsBySku = new Map(
    (product.variants || []).map((v) => [
      String(v.sku || '').toUpperCase(),
      Number(v.stockQuantity || 0),
    ])
  );
  const previousPublicIds = (product.images || [])
    .map((img) => img.publicId)
    .filter(Boolean);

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

  let removedPublicIds = [];
  if (payload.images !== undefined) {
    const normalizedImages = payload.images.map((img, index) => ({
      ...img,
      sortOrder: index,
    }));
    if (
      normalizedImages.length > 0 &&
      !normalizedImages.some((img) => img.isPrimary)
    ) {
      normalizedImages[0].isPrimary = true;
    }
    product.images = normalizedImages;

    const keptSet = new Set(
      normalizedImages.map((img) => img.publicId).filter(Boolean)
    );
    removedPublicIds = previousPublicIds.filter((id) => !keptSet.has(id));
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

    if (removedPublicIds.length > 0) {
      await deleteCloudinaryImages(removedPublicIds).catch(() => null);
    }

    if (payload.variants !== undefined) {
      const logEntries = [];
      for (const variant of product.variants || []) {
        const skuKey = String(variant.sku || '').toUpperCase();
        const prevQty = previousVariantsBySku.has(skuKey)
          ? previousVariantsBySku.get(skuKey)
          : 0;
        const newQty = Number(variant.stockQuantity || 0);
        if (prevQty !== newQty) {
          logEntries.push({
            product: product._id,
            productName: product.name,
            productSku: product.sku,
            variantSku: skuKey,
            size: variant.size || '',
            colourName: variant.colour?.name || '',
            previousQuantity: prevQty,
            newQuantity: newQty,
            delta: newQty - prevQty,
            reason: 'Product edit stock update',
            updatedBy: actor?._id || null,
            updatedByName: actor?.name || 'Admin',
          });
        }
      }
      if (logEntries.length > 0) {
        await InventoryLog.insertMany(logEntries).catch(() => null);
      }
    }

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
 * Updates stock quantities for one or more product variants and logs inventory history.
 */
export const updateProductStock = async (
  productId,
  updates = [],
  reason = 'Manual stock update',
  actor = null
) => {
  if (!Array.isArray(updates) || updates.length === 0) {
    throw new ApiError(400, 'At least one variant stock update is required');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const logs = [];
  for (const update of updates) {
    const qty = Number(update?.stockQuantity);
    if (!Number.isInteger(qty) || qty < 0) {
      throw new ApiError(
        400,
        'Stock quantity must be a whole non-negative number (0 or greater)'
      );
    }

    const target = product.variants.find(
      (v) =>
        (update.variantId && String(v._id) === String(update.variantId)) ||
        (update.variantSku &&
          String(v.sku).toUpperCase() === String(update.variantSku).toUpperCase())
    );

    if (!target) {
      throw new ApiError(
        404,
        `Variant not found: ${update.variantSku || update.variantId || 'unknown'}`
      );
    }

    const previousQuantity = Number(target.stockQuantity || 0);
    if (previousQuantity !== qty) {
      target.stockQuantity = qty;
      logs.push({
        product: product._id,
        productName: product.name,
        productSku: product.sku,
        variantSku: target.sku,
        size: target.size || '',
        colourName: target.colour?.name || '',
        previousQuantity,
        newQuantity: qty,
        delta: qty - previousQuantity,
        reason: String(reason || 'Manual stock update').trim() || 'Manual stock update',
        updatedBy: actor?._id || null,
        updatedByName: actor?.name || 'Admin',
      });
    }
  }

  await product.save();
  if (logs.length > 0) {
    await InventoryLog.insertMany(logs);
  }

  const populated = await product.populate('category', 'name slug');
  return decorateProduct(populated);
};

/**
 * Reorders a product's images and updates the primary image selection.
 */
export const reorderProductImages = async (
  productId,
  orderedPublicIds = [],
  primaryPublicId = ''
) => {
  if (!Array.isArray(orderedPublicIds) || orderedPublicIds.length === 0) {
    throw new ApiError(400, 'orderedPublicIds array is required');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const imageByPublicId = new Map(
    (product.images || []).map((img) => [img.publicId, img])
  );

  const reordered = [];
  for (const publicId of orderedPublicIds) {
    const match = imageByPublicId.get(publicId);
    if (match) {
      reordered.push(match);
      imageByPublicId.delete(publicId);
    }
  }
  for (const remaining of imageByPublicId.values()) {
    reordered.push(remaining);
  }

  const chosenPrimary =
    primaryPublicId || reordered[0]?.publicId || '';

  reordered.forEach((img, index) => {
    img.sortOrder = index;
    img.isPrimary = img.publicId === chosenPrimary;
  });

  if (reordered.length > 0 && !reordered.some((img) => img.isPrimary)) {
    reordered[0].isPrimary = true;
  }

  product.images = reordered;
  await product.save();
  return decorateProduct(product);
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
