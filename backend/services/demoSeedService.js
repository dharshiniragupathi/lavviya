import env from '../config/env.js';
import Category from '../models/Category.js';
import Coupon from '../models/Coupon.js';
import InventoryLog from '../models/InventoryLog.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { hashPassword } from './authService.js';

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
        url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80',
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
        url: 'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=800&q=80',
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
        url: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&q=80',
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
        stockQuantity: 4,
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

/**
 * Idempotently inserts demo categories, sample products, and a welcome coupon.
 */
export const seedDemoDataRecords = async () => {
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
};

/**
 * Seeds demo catalog records only when no categories or products exist yet.
 */
export const seedDemoDataIfEmpty = async () => {
  const [categoryCount, productCount] = await Promise.all([
    Category.countDocuments(),
    Product.countDocuments(),
  ]);

  if (categoryCount === 0 && productCount === 0) {
    await seedDemoDataRecords();
    return true;
  }

  return false;
};

/**
 * Seeds a development-only admin user, sample customers, and sample orders
 * when running in-memory so the admin dashboard has live metrics immediately.
 */
export const seedDevAdminAndOrdersIfEmpty = async () => {
  if (env.nodeEnv === 'production') {
    return null;
  }

  const adminEmail = (env.adminSeed.email || 'admin@laaviya.com').trim().toLowerCase();
  const rawAdminPass = env.adminSeed.password || '';
  const adminPassword =
    !rawAdminPass || /^replace_with/i.test(rawAdminPass)
      ? 'Admin@12345'
      : rawAdminPass;

  let adminUser = await User.findOne({ email: adminEmail });
  if (!adminUser) {
    const passwordHash = await hashPassword(adminPassword);
    adminUser = await User.create({
      name: env.adminSeed.name || 'LAAVIYA Admin',
      email: adminEmail,
      phone: env.adminSeed.phone || '+919000000000',
      passwordHash,
      role: 'admin',
      accountStatus: 'active',
    });
  }

  const existingOrderCount = await Order.countDocuments();
  if (existingOrderCount === 0) {
    const products = await Product.find({ isActive: true }).limit(3).lean();
    if (products.length > 0) {
      const customerPassHash = await hashPassword('Customer@123');
      const [ananya, priya] = await Promise.all([
        User.findOneAndUpdate(
          { email: 'ananya.demo@laaviya.com' },
          {
            $setOnInsert: {
              name: 'Ananya Mehta',
              email: 'ananya.demo@laaviya.com',
              phone: '+919876543211',
              passwordHash: customerPassHash,
              role: 'customer',
              accountStatus: 'active',
            },
          },
          { upsert: true, new: true }
        ),
        User.findOneAndUpdate(
          { email: 'priya.demo@laaviya.com' },
          {
            $setOnInsert: {
              name: 'Priya Sharma',
              email: 'priya.demo@laaviya.com',
              phone: '+919876543212',
              passwordHash: customerPassHash,
              role: 'customer',
              accountStatus: 'active',
            },
          },
          { upsert: true, new: true }
        ),
      ]);

      const now = Date.now();
      const dayMs = 24 * 60 * 60 * 1000;
      const p0 = products[0];
      const p1 = products[1] || products[0];
      const p2 = products[2] || products[0];

      const makeOrderItem = (product, quantity = 1) => {
        const variant = product.variants?.[0] || {
          sku: `${product.sku}-M`,
          size: 'M',
          colour: { name: 'Warm Ivory', hex: '#F7F1E8' },
        };
        return {
          product: product._id,
          productName: product.name,
          productSlug: product.slug,
          productSku: product.sku,
          variantSku: variant.sku,
          variantDetails: {
            size: variant.size,
            colourName: variant.colour?.name || 'Warm Ivory',
            colourHex: variant.colour?.hex || '#301A0D',
          },
          imageUrl: product.images?.[0]?.url || '',
          quantity,
          priceAtPurchase: product.sellingPrice,
          originalPriceAtPurchase: product.originalPrice,
          lineTotal: product.sellingPrice * quantity,
        };
      };

      const item0 = makeOrderItem(p0, 1);
      const item1 = makeOrderItem(p1, 1);
      const item2 = makeOrderItem(p2, 2);

      await Order.insertMany([
        {
          orderNumber: 'LAA-2026-1001',
          customer: ananya._id,
          customerSnapshot: {
            name: ananya.name,
            email: ananya.email,
            phone: ananya.phone,
          },
          deliveryAddressSnapshot: {
            recipientName: ananya.name,
            phone: ananya.phone,
            line1: '14 Indiranagar 12th Main',
            city: 'Bengaluru',
            state: 'Karnataka',
            postalCode: '560038',
            country: 'India',
          },
          items: [item0],
          subtotal: item0.lineTotal,
          shippingAmount: 0,
          totalAmount: item0.lineTotal,
          paymentStatus: 'paid',
          orderStatus: 'delivered',
          createdAt: new Date(now - 3 * dayMs),
          updatedAt: new Date(now - 2 * dayMs),
        },
        {
          orderNumber: 'LAA-2026-1002',
          customer: priya._id,
          customerSnapshot: {
            name: priya.name,
            email: priya.email,
            phone: priya.phone,
          },
          deliveryAddressSnapshot: {
            recipientName: priya.name,
            phone: priya.phone,
            line1: '42 Bandra West Pali Hill',
            city: 'Mumbai',
            state: 'Maharashtra',
            postalCode: '400050',
            country: 'India',
          },
          items: [item1],
          subtotal: item1.lineTotal,
          shippingAmount: 0,
          totalAmount: item1.lineTotal,
          paymentStatus: 'paid',
          orderStatus: 'shipped',
          createdAt: new Date(now - 1 * dayMs),
          updatedAt: new Date(now - 1 * dayMs),
        },
        {
          orderNumber: 'LAA-2026-1003',
          customer: ananya._id,
          customerSnapshot: {
            name: ananya.name,
            email: ananya.email,
            phone: ananya.phone,
          },
          deliveryAddressSnapshot: {
            recipientName: ananya.name,
            phone: ananya.phone,
            line1: '14 Indiranagar 12th Main',
            city: 'Bengaluru',
            state: 'Karnataka',
            postalCode: '560038',
            country: 'India',
          },
          items: [item2],
          subtotal: item2.lineTotal,
          shippingAmount: 0,
          totalAmount: item2.lineTotal,
          paymentStatus: 'paid',
          orderStatus: 'placed',
          createdAt: new Date(now - 2 * 60 * 60 * 1000),
          updatedAt: new Date(now - 2 * 60 * 60 * 1000),
        },
      ]);

      await InventoryLog.create({
        product: p0._id,
        productName: p0.name,
        productSku: p0.sku,
        variantSku: item0.variantSku,
        size: item0.variantDetails.size,
        colourName: item0.variantDetails.colourName,
        previousQuantity: 13,
        newQuantity: 12,
        delta: -1,
        reason: 'Initial demo order LAA-2026-1001',
        updatedBy: adminUser._id,
        updatedByName: adminUser.name,
      });
    }
  }

  return { adminEmail, adminPassword };
};

