import env from '../config/env.js';
import Product from '../models/Product.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const CSV_HEADERS = [
  'id',
  'title',
  'description',
  'availability',
  'condition',
  'price',
  'link',
  'image_link',
  'brand',
  'item_group_id',
  'size',
  'color',
];

const escapeCsvField = (value) => {
  let str = String(value ?? '').replace(/\r?\n|\r/g, ' ').trim();
  // Neutralize spreadsheet formula injection (=, +, -, @)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const isValidHttpUrl = (value) => {
  if (!value || typeof value !== 'string') return false;
  return value.startsWith('https://') || value.startsWith('http://');
};

/**
 * Generates a dynamic Meta Product Catalogue CSV feed from active MongoDB products.
 * Public endpoint: GET /api/meta/product-feed.csv
 */
export const getProductFeedCsv = asyncHandler(async (_req, res) => {
  const products = await Product.find({ isActive: true })
    .populate('category', 'name slug isActive')
    .sort({ createdAt: -1 })
    .lean();

  const rows = [CSV_HEADERS.join(',')];

  for (const product of products) {
    if (product.category && product.category.isActive === false) {
      continue;
    }

    const primaryImage =
      product.images?.find((img) => img.isPrimary) || product.images?.[0];
    const imageUrl = primaryImage?.url || '';

    if (!isValidHttpUrl(imageUrl)) {
      continue;
    }

    const productLink = `${env.publicSiteUrl}/products/${product.slug}`;
    const activeVariants = (product.variants || []).filter(
      (v) => v.isActive !== false
    );

    const entries =
      activeVariants.length > 0
        ? activeVariants.map((variant) => ({
            id: variant.sku || product.sku,
            price: Number(variant.priceOverride ?? product.sellingPrice ?? 0),
            inStock: Number(variant.stockQuantity || 0) > 0,
            size: variant.size || '',
            color: variant.colour?.name || '',
          }))
        : [
            {
              id: product.sku,
              price: Number(product.sellingPrice ?? 0),
              inStock: Number(product.totalStock || 0) > 0,
              size: product.sizes?.[0] || '',
              color: product.colours?.[0]?.name || '',
            },
          ];

    for (const entry of entries) {
      if (!entry.id || entry.price <= 0) continue;

      const row = [
        entry.id,
        product.name,
        product.description || product.name,
        entry.inStock ? 'in stock' : 'out of stock',
        'new',
        `${entry.price.toFixed(2)} INR`,
        productLink,
        imageUrl,
        'LAAVIYA',
        product.sku,
        entry.size,
        entry.color,
      ].map(escapeCsvField);

      rows.push(row.join(','));
    }
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'inline; filename="laaviya-product-feed.csv"'
  );
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

  res.status(200).send(rows.join('\n'));
});
