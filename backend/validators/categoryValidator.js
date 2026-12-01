import { ApiError } from '../utils/ApiError.js';
import { toSlug } from '../utils/slugify.js';

const parseJsonField = (value, fieldName) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    return JSON.parse(trimmed);
  } catch {
    throw new ApiError(400, `Invalid JSON in field '${fieldName}'`);
  }
};

/**
 * Validates category creation and update payloads.
 */
export const validateCategoryInput = (isUpdate = false) => (req, _res, next) => {
  const body = req.body || {};
  const errors = [];

  if (!isUpdate && (!body.name || String(body.name).trim().length < 2)) {
    errors.push({
      field: 'name',
      message: 'Category name must be at least 2 characters',
    });
  }

  const attributeSchema = parseJsonField(body.attributeSchema, 'attributeSchema');
  if (attributeSchema !== undefined && !Array.isArray(attributeSchema)) {
    errors.push({
      field: 'attributeSchema',
      message: 'attributeSchema must be an array',
    });
  }

  if (errors.length > 0) {
    throw new ApiError(400, 'Invalid category payload', errors);
  }

  const payload = {};
  if (body.name !== undefined) payload.name = String(body.name).trim();
  if (body.slug !== undefined) payload.slug = toSlug(body.slug);
  if (body.description !== undefined)
    payload.description = String(body.description).trim();
  if (attributeSchema !== undefined) payload.attributeSchema = attributeSchema;
  if (body.displayOrder !== undefined)
    payload.displayOrder = Number(body.displayOrder) || 0;
  if (body.isActive !== undefined)
    payload.isActive = body.isActive === true || body.isActive === 'true';

  const image = parseJsonField(body.image, 'image');
  if (image !== undefined) payload.image = image;

  req.validatedBody = payload;
  next();
};
