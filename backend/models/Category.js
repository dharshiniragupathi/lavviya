import mongoose from 'mongoose';
import { toSlug } from '../utils/slugify.js';

const attributeDefinitionSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: [true, 'Attribute key is required'],
      trim: true,
    },
    label: {
      type: String,
      required: [true, 'Attribute label is required'],
      trim: true,
    },
    type: {
      type: String,
      enum: ['text', 'select', 'multiselect', 'boolean'],
      default: 'text',
    },
    options: {
      type: [String],
      default: [],
    },
    required: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Category name must be at least 2 characters'],
      maxlength: [80, 'Category name cannot exceed 80 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Category slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [600, 'Category description cannot exceed 600 characters'],
      default: '',
    },
    image: {
      url: { type: String, trim: true, default: '' },
      publicId: { type: String, trim: true, default: '' },
    },
    attributeSchema: {
      type: [attributeDefinitionSchema],
      default: [],
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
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

categorySchema.index({ isActive: 1, displayOrder: 1 });

categorySchema.pre('validate', function generateCategorySlug(next) {
  if (!this.slug && this.name) {
    this.slug = toSlug(this.name);
  }
  next();
});

const Category = mongoose.model('Category', categorySchema);

export default Category;
