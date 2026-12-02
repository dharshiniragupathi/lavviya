import mongoose from 'mongoose';
import { toSlug } from '../utils/slugify.js';

const productImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, 'Image URL is required'],
      trim: true,
    },
    publicId: {
      type: String,
      required: [true, 'Cloudinary publicId is required'],
      trim: true,
    },
    alt: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { _id: true }
);

const colourSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Colour name is required'],
      trim: true,
    },
    hex: {
      type: String,
      trim: true,
      match: [/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/, 'Invalid hex colour code'],
      default: '#301A0D',
    },
  },
  { _id: false }
);

const variantSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: [true, 'Variant SKU is required'],
      uppercase: true,
      trim: true,
    },
    size: {
      type: String,
      required: [true, 'Variant size is required'],
      trim: true,
    },
    colour: {
      type: colourSchema,
      required: [true, 'Variant colour is required'],
    },
    stockQuantity: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock quantity cannot be negative'],
      default: 0,
    },
    priceOverride: {
      type: Number,
      min: [0, 'Price override cannot be negative'],
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { _id: true }
);

const fabricDetailsSchema = new mongoose.Schema(
  {
    fabric: { type: String, trim: true, default: '' },
    weave: { type: String, trim: true, default: '' },
    lining: { type: String, trim: true, default: '' },
    transparency: { type: String, trim: true, default: '' },
    stretch: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [160, 'Product name cannot exceed 160 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      maxlength: [4000, 'Description cannot exceed 4000 characters'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
      index: true,
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Selling price cannot be negative'],
    },
    originalPrice: {
      type: Number,
      required: [true, 'Original price is required'],
      min: [0, 'Original price cannot be negative'],
      validate: {
        validator(value) {
          return value >= this.sellingPrice;
        },
        message: 'Original price must be greater than or equal to selling price',
      },
    },
    sku: {
      type: String,
      required: [true, 'Product SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    images: {
      type: [productImageSchema],
      default: [],
    },
    sizes: {
      type: [String],
      default: [],
    },
    colours: {
      type: [colourSchema],
      default: [],
    },
    variants: {
      type: [variantSchema],
      validate: {
        validator(items) {
          return Array.isArray(items) && items.length > 0;
        },
        message: 'At least one product variant with SKU and stock is required',
      },
    },
    totalStock: {
      type: Number,
      min: 0,
      default: 0,
    },
    fabricDetails: {
      type: fabricDetailsSchema,
      default: () => ({}),
    },
    careInstructions: {
      type: [String],
      default: [],
    },
    // Category-specific attributes (e.g., sleeveLength, neckType, silhouette, pieceCount)
    attributes: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isNewArrival: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isDemoData: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ 'variants.sku': 1 }, { unique: true, sparse: true });
productSchema.index({ category: 1, isActive: 1, sellingPrice: 1 });
productSchema.index({
  name: 'text',
  description: 'text',
  sku: 'text',
  'fabricDetails.fabric': 'text',
});

productSchema.pre('validate', function syncProductFields(next) {
  if (!this.slug && this.name) {
    this.slug = toSlug(this.name);
  }

  if (Array.isArray(this.variants) && this.variants.length > 0) {
    const seenSkus = new Set();
    const rebuildFromVariants = this.isModified('variants');
    const sizeSet = new Set(rebuildFromVariants ? [] : this.sizes || []);
    const colourMap = new Map();

    if (!rebuildFromVariants) {
      for (const colour of this.colours || []) {
        if (colour?.name) {
          colourMap.set(colour.name.toLowerCase(), colour);
        }
      }
    }

    let stockSum = 0;

    for (const variant of this.variants) {
      if (variant.sku) {
        const normalizedSku = variant.sku.trim().toUpperCase();
        if (seenSkus.has(normalizedSku)) {
          return next(
            new Error(`Duplicate variant SKU within product: ${normalizedSku}`)
          );
        }
        seenSkus.add(normalizedSku);
        variant.sku = normalizedSku;
      }

      if (variant.size) {
        sizeSet.add(variant.size.trim());
      }

      if (variant.colour?.name) {
        const key = variant.colour.name.trim().toLowerCase();
        if (!colourMap.has(key)) {
          colourMap.set(key, {
            name: variant.colour.name.trim(),
            hex: variant.colour.hex || '#301A0D',
          });
        }
      }

      if (variant.isActive !== false) {
        stockSum += Number(variant.stockQuantity || 0);
      }
    }

    this.sizes = Array.from(sizeSet);
    this.colours = Array.from(colourMap.values());
    this.totalStock = stockSum;
  } else {
    this.totalStock = 0;
  }

  if (Array.isArray(this.images) && this.images.length > 0) {
    const hasPrimary = this.images.some((img) => img.isPrimary);
    if (!hasPrimary) {
      this.images[0].isPrimary = true;
    }
  }

  next();
});

const Product = mongoose.model('Product', productSchema);

export default Product;
