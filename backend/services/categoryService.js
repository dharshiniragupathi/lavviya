import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { formatImageWithPreviews } from './cloudinaryService.js';

const decorateCategory = (categoryDoc) => {
  const category =
    typeof categoryDoc.toObject === 'function'
      ? categoryDoc.toObject()
      : categoryDoc;

  if (category?.image?.publicId) {
    category.image = formatImageWithPreviews(category.image);
  }
  return category;
};

/**
 * Lists categories ordered by displayOrder, optionally including product counts.
 */
export const listCategories = async ({
  includeInactive = false,
  withCounts = false,
} = {}) => {
  const filter = includeInactive ? {} : { isActive: true };
  const categories = await Category.find(filter)
    .sort({ displayOrder: 1, name: 1 })
    .lean();

  if (!withCounts) {
    return categories.map(decorateCategory);
  }

  const counts = await Product.aggregate([
    {
      $group: {
        _id: '$category',
        activeCount: {
          $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] },
        },
        totalCount: { $sum: 1 },
      },
    },
  ]);

  const countMap = new Map(
    counts.map((entry) => [String(entry._id), entry])
  );

  return categories.map((category) => {
    const stats = countMap.get(String(category._id));
    return {
      ...decorateCategory(category),
      productCount: stats?.activeCount || 0,
      ...(includeInactive ? { totalProductCount: stats?.totalCount || 0 } : {}),
    };
  });
};

/**
 * Creates a new product category.
 */
export const createCategory = async (payload) => {
  const category = await Category.create(payload);
  return decorateCategory(category);
};

/**
 * Updates an existing category by ID.
 */
export const updateCategory = async (categoryId, payload) => {
  const category = await Category.findByIdAndUpdate(categoryId, payload, {
    new: true,
    runValidators: true,
  });

  if (!category) {
    throw new ApiError(404, 'Category not found');
  }

  return decorateCategory(category);
};
