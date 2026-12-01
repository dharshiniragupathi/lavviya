import mongoose from 'mongoose';
import env from '../config/env.js';
import { connectDatabase } from '../config/db.js';
import Category from '../models/Category.js';
import Coupon from '../models/Coupon.js';
import Product from '../models/Product.js';

const DEMO_CATEGORIES = [
  {
    name: 'Kurtis',
    slug: 'kurtis',
    description:
      '[DEMO DATA] Hand-finished cotton, chanderi, and silk-blend kurtis in warm earth palettes.',
    displayOrder: 1,
    isActive: true,
    isDemoData: true,
    attributeSchema: [
      {
        key: 'kurtaLength',
        label: 'Kurta Length',
        type: 'select',
        options: ['Short', 'Knee-Length', 'Calf-Length', 'Ankle-Length'],
        required: true,
      },
      {
        key: 'sleeveLength',
        label: 'Sleeve Length',
        type: 'select',
        options: ['Sleeveless', 'Three-Quarter', 'Full'],
        required: true,
      },
      {
        key: 'neckType',
        label: 'Neckline',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    name: 'Co-ord Sets',
    slug: 'co-ord-sets',
    description:
      '[DEMO DATA] Tailored two-piece ensembles designed for warm afternoons and elevated travel.',
    displayOrder: 2,
    isActive: true,
    isDemoData: true,
    attributeSchema: [
      {
        key: 'pieceCount',
        label: 'Pieces Included',
        type: 'select',
        options: ['2-Piece Set', '3-Piece Set'],
        required: true,
      },
      {
        key: 'bottomStyle',
        label: 'Bottom Silhouette',
        type: 'select',
        options: ['Straight Pants', 'Palazzo', 'Culottes', 'Skirt'],
        required: true,
      },
      {
        key: 'pocketDetail',
        label: 'Pockets Included',
        type: 'boolean',
        required: false,
      },
    ],
  },
  {
    name: 'Maxi Dresses',
    slug: 'maxi-dresses',
    description:
      '[DEMO DATA] Flowing floor-grazing silhouettes crafted with understated pleats and artisanal drapes.',
    displayOrder: 3,
    isActive: true,
    isDemoData: true,
    attributeSchema: [
      {
        key: 'silhouette',
        label: 'Silhouette',
        type: 'select',
        options: ['A-Line', 'Tiered', 'Wrap', 'Empire Waist'],
        required: true,
      },
      {
        key: 'closureType',
        label: 'Closure',
        type: 'text',
        required: false,
      },
    ],
  },
];

const buildDemoProducts = (categoryMap) => [
  {
    name: 'Zari Ivory Chanderi Kurti',
    slug: 'zari-ivory-chanderi-kurti',
    description:
      '[DEMO DATA] Lightweight Chanderi straight kurti in warm ivory finished with subtle antique zari piping along the placket.',
    category: categoryMap.get('kurtis'),
    sellingPrice: 2890,
    originalPrice: 3490,
    sku: 'DEMO-LAA-KRT-001',
    images: [
      {
        url: 'https://res.cloudinary.com/mq5wjhle/image/upload/v1/laaviya/demo/zari-ivory-kurti',
        publicId: 'laaviya/demo/zari-ivory-kurti',
        alt: 'Demo Zari Ivory Chanderi Kurti',
        isPrimary: true,
        sortOrder: 0,
      },
    ],
    variants: [
      {
        sku: 'DEMO-LAA-KRT-001-S-IVR',
        size: 'S',
        colour: { name: 'Warm Ivory', hex: '#F7F1E8' },
        stockQuantity: 12,
      },
      {
        sku: 'DEMO-LAA-KRT-001-M-IVR',
        size: 'M',
        colour: { name: 'Warm Ivory', hex: '#F7F1E8' },
        stockQuantity: 18,
      },
      {
        sku: 'DEMO-LAA-KRT-001-L-IVR',
        size: 'L',
        colour: { name: 'Warm Ivory', hex: '#F7F1E8' },
        stockQuantity: 9,
      },
    ],
    fabricDetails: {
      fabric: 'Chanderi Silk Cotton',
      weave: 'Handloom',
      lining: 'Pure Mulmul Lining',
      transparency: 'Opaque with lining',
      stretch: 'Non-stretch',
    },
    careInstructions: ['Dry clean recommended', 'Steam iron on reverse'],
    attributes: {
      kurtaLength: 'Calf-Length',
      sleeveLength: 'Three-Quarter',
      neckType: 'Mandarin Split Collar',
    },
    isFeatured: true,
    isNewArrival: true,
    isActive: true,
    isDemoData: true,
  },
  {
    name: 'Mocha Mulmul Pintuck Co-ord Set',
    slug: 'mocha-mulmul-pintuck-co-ord-set',
    description:
      '[DEMO DATA] Relaxed tunic and wide-leg palazzo pairing in muted mocha with vertical pintuck detailing.',
    category: categoryMap.get('co-ord-sets'),
    sellingPrice: 3690,
    originalPrice: 4290,
    sku: 'DEMO-LAA-CRD-001',
    images: [
      {
        url: 'https://res.cloudinary.com/mq5wjhle/image/upload/v1/laaviya/demo/mocha-coord-set',
        publicId: 'laaviya/demo/mocha-coord-set',
        alt: 'Demo Mocha Mulmul Pintuck Co-ord Set',
        isPrimary: true,
        sortOrder: 0,
      },
    ],
    variants: [
      {
        sku: 'DEMO-LAA-CRD-001-S-MOC',
        size: 'S',
        colour: { name: 'Muted Mocha', hex: '#76513A' },
        stockQuantity: 10,
      },
      {
        sku: 'DEMO-LAA-CRD-001-M-MOC',
        size: 'M',
        colour: { name: 'Muted Mocha', hex: '#76513A' },
        stockQuantity: 14,
      },
      {
        sku: 'DEMO-LAA-CRD-001-M-SND',
        size: 'M',
        colour: { name: 'Soft Sand', hex: '#E7D8C6' },
        stockQuantity: 7,
      },
    ],
    fabricDetails: {
      fabric: '100% Cotton Mulmul',
      weave: 'Plain Weave',
      lining: 'Unlined breathable weave',
      transparency: 'Opaque',
      stretch: 'Non-stretch',
    },
    careInstructions: ['Gentle cold hand wash', 'Dry in shade'],
    attributes: {
      pieceCount: '2-Piece Set',
      bottomStyle: 'Palazzo',
      pocketDetail: true,
    },
    isFeatured: true,
    isNewArrival: false,
    isActive: true,
    isDemoData: true,
  },
  {
    name: 'Champagne Tiered Linen Maxi Dress',
    slug: 'champagne-tiered-linen-maxi-dress',
    description:
      '[DEMO DATA] Floor-grazing tiered linen dress in champagne beige with softly gathered waist and covered buttons.',
    category: categoryMap.get('maxi-dresses'),
    sellingPrice: 4490,
    originalPrice: 5190,
    sku: 'DEMO-LAA-MXI-001',
    images: [
      {
        url: 'https://res.cloudinary.com/mq5wjhle/image/upload/v1/laaviya/demo/champagne-maxi-dress',
        publicId: 'laaviya/demo/champagne-maxi-dress',
        alt: 'Demo Champagne Tiered Linen Maxi Dress',
        isPrimary: true,
        sortOrder: 0,
      },
    ],
    variants: [
      {
        sku: 'DEMO-LAA-MXI-001-S-CHP',
        size: 'S',
        colour: { name: 'Champagne Beige', hex: '#CDB295' },
        stockQuantity: 8,
      },
      {
        sku: 'DEMO-LAA-MXI-001-M-CHP',
        size: 'M',
        colour: { name: 'Champagne Beige', hex: '#CDB295' },
        stockQuantity: 15,
      },
      {
        sku: 'DEMO-LAA-MXI-001-L-CHC',
        size: 'L',
        colour: { name: 'Deep Chocolate Brown', hex: '#301A0D' },
        stockQuantity: 6,
      },
    ],
    fabricDetails: {
      fabric: 'European Flax Linen Blend',
      weave: 'Slub Linen',
      lining: 'Cotton Voile',
      transparency: 'Opaque',
      stretch: 'Non-stretch',
    },
    careInstructions: ['Gentle machine wash cold', 'Warm iron while damp'],
    attributes: {
      silhouette: 'Tiered',
      closureType: 'Concealed Side Zip',
    },
    isFeatured: false,
    isNewArrival: true,
    isActive: true,
    isDemoData: true,
  },
];

const seedDemoData = async () => {
  if (env.nodeEnv === 'production') {
    throw new Error(
      'Demo seed script is strictly disabled in production environments.'
    );
  }

  await connectDatabase();

  const categoryMap = new Map();
  for (const cat of DEMO_CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true, runValidators: true }
    );
    categoryMap.set(cat.slug, doc._id);
  }

  const demoProducts = buildDemoProducts(categoryMap);
  for (const item of demoProducts) {
    const exists = await Product.findOne({ slug: item.slug }).select('_id').lean();
    if (!exists) {
      await Product.create(item);
    }
  }

  const now = new Date();
  const nextYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

  await Coupon.findOneAndUpdate(
    { code: 'LAAVIYA10' },
    {
      $setOnInsert: {
        code: 'LAAVIYA10',
        description: '[DEMO DATA] 10% welcome offer for development testing',
        discountType: 'percentage',
        discountValue: 10,
        maxDiscountAmount: 1000,
        minOrderAmount: 1500,
        startsAt: now,
        expiresAt: nextYear,
        isActive: true,
        isDemoData: true,
      },
    },
    { upsert: true, new: true, runValidators: true }
  );

  console.log(
    '[LAAVIYA] [DEMO DATA] Seeded categories (3), sample products (3), and coupon (LAAVIYA10).'
  );
};

seedDemoData()
  .catch((error) => {
    console.error('[LAAVIYA] Demo seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close().catch(() => null);
  });
