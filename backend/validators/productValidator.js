import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { toSlug } from '../utils/slugify.js';

const parseMaybeJson = (value, fieldName) => {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    return JSON.parse(trimmed);
  } catch {
    throw new ApiError(400, `Invalid JSON format for '${fieldName}'`);
  }
};

const parseBoolean = (value) => {
  if (value === undefined) return undefined;
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
};

/**
 * Validates and normalizes product create/update payloads (JSON or multipart).
 */
export const validateProductInput = (isUpdate = false) => (req, _res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!isUpdate) {
    if (!body.name || String(body.name).trim().length < 2) {
      errors.push({ field: 'name', message: 'Product name is required' });
    }
    if (!body.description || String(body.description).trim().length < 5) {
      errors.push({
        field: 'description',
        message: 'Product description must be at least 5 characters',
      });
    }
    if (!body.category || !mongoose.Types.ObjectId.isValid(body.category)) {
      errors.push({
        field: 'category',
        message: 'Valid category ObjectId is required',
      });
    }
    if (!body.sku || String(body.sku).trim().length < 2) {
      errors.push({ field: 'sku', message: 'Unique product SKU is required' });
    }
    const rawSelling = Number(body.sellingPrice);
    if (body.sellingPrice === undefined || !Number.isFinite(rawSelling) || rawSelling < 0) {
      errors.push({
        field: 'sellingPrice',
        message: 'Valid selling price is required',
      });
    }
    const rawOriginal = Number(body.originalPrice);
    if (body.originalPrice === undefined || !Number.isFinite(rawOriginal) || rawOriginal < 0) {
      errors.push({
        field: 'originalPrice',
        message: 'Valid original price is required',
      });
    }
  } else if (
    body.category !== undefined &&
    !mongoose.Types.ObjectId.isValid(body.category)
  ) {
    errors.push({ field: 'category', message: 'Invalid category ObjectId' });
  }

  const sellingPrice =
    body.sellingPrice !== undefined ? Number(body.sellingPrice) : undefined;
  const originalPrice =
    body.originalPrice !== undefined ? Number(body.originalPrice) : undefined;

  if (sellingPrice !== undefined && (!Number.isFinite(sellingPrice) || sellingPrice < 0)) {
    errors.push({ field: 'sellingPrice', message: 'Selling price must be a non-negative number' });
  }
  if (originalPrice !== undefined && (!Number.isFinite(originalPrice) || originalPrice < 0)) {
    errors.push({ field: 'originalPrice', message: 'Original price must be a non-negative number' });
  }

  if (
    sellingPrice !== undefined &&
    originalPrice !== undefined &&
    Number.isFinite(sellingPrice) &&
    Number.isFinite(originalPrice) &&
    originalPrice < sellingPrice
  ) {
    errors.push({
      field: 'originalPrice',
      message: 'Original price must be greater than or equal to selling price',
    });
  }

  const variants = parseMaybeJson(body.variants, 'variants');
  if (!isUpdate && (!Array.isArray(variants) || variants.length === 0)) {
    errors.push({
      field: 'variants',
      message: 'At least one product variant is required',
    });
  } else if (variants !== undefined && !Array.isArray(variants)) {
    errors.push({ field: 'variants', message: 'variants must be an array' });
  } else if (Array.isArray(variants)) {
    variants.forEach((variant, index) => {
      const qty = Number(variant?.stockQuantity ?? 0);
      if (!Number.isFinite(qty) || qty < 0) {
        errors.push({
          field: `variants[${index}].stockQuantity`,
          message: 'Variant stock quantity cannot be negative',
        });
      }
    });
  }

  const images = parseMaybeJson(body.images, 'images');
  if (images !== undefined && !Array.isArray(images)) {
    errors.push({ field: 'images', message: 'images must be an array' });
  }

  const sizes = parseMaybeJson(body.sizes, 'sizes');
  const colours = parseMaybeJson(body.colours, 'colours');
  const fabricDetails = parseMaybeJson(body.fabricDetails, 'fabricDetails');
  const careInstructions = parseMaybeJson(
    body.careInstructions,
    'careInstructions'
  );
  const attributes = parseMaybeJson(body.attributes, 'attributes');

  if (errors.length > 0) {
    throw new ApiError(400, 'Invalid product payload', errors);
  }

  const payload = {};
  if (body.name !== undefined) payload.name = String(body.name).trim();
  if (body.slug !== undefined) payload.slug = toSlug(body.slug);
  if (body.description !== undefined)
    payload.description = String(body.description).trim();
  if (body.category !== undefined) payload.category = body.category;
  if (sellingPrice !== undefined) payload.sellingPrice = sellingPrice;
  if (originalPrice !== undefined) payload.originalPrice = originalPrice;
  if (body.sku !== undefined)
    payload.sku = String(body.sku).trim().toUpperCase();
  if (variants !== undefined) payload.variants = variants;
  if (images !== undefined) payload.images = images;
  if (sizes !== undefined) payload.sizes = sizes;
  if (colours !== undefined) payload.colours = colours;
  if (fabricDetails !== undefined) payload.fabricDetails = fabricDetails;
  if (careInstructions !== undefined)
    payload.careInstructions = careInstructions;
  if (attributes !== undefined) payload.attributes = attributes;

  const isFeatured = parseBoolean(body.isFeatured);
  const isNewArrival = parseBoolean(body.isNewArrival);
  const isActive = parseBoolean(body.isActive);

  if (isFeatured !== undefined) payload.isFeatured = isFeatured;
  if (isNewArrival !== undefined) payload.isNewArrival = isNewArrival;
  if (isActive !== undefined) payload.isActive = isActive;

  req.validatedBody = payload;
  next();
};
