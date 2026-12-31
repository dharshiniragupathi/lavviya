import Category from '../models/Category.js';
import InventoryLog from '../models/InventoryLog.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { formatImageWithPreviews } from './cloudinaryService.js';
import { releaseExpiredReservations } from './reservationService.js';

const PENDING_ORDER_STATUSES = ['placed', 'confirmed', 'packed'];
const VALID_ORDER_STATUSES = [
  'placed',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
];
const VALID_PAYMENT_STATUSES = [
  'pending',
  'paid',
  'failed',
  'refunded',
  'partially_refunded',
];

const formatDateKey = (date) => {
  const d = new Date(date);
  return d.toISOString().slice(0, 10);
};

const formatDayLabel = (date) =>
  new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });

/**
 * Computes real-time admin dashboard KPIs, sales overview, low-stock alerts, and recent orders.
 */
export const getDashboardSummary = async ({ lowStockThreshold = 5 } = {}) => {
  await releaseExpiredReservations();
  const threshold = Math.max(1, Number(lowStockThreshold) || 5);
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setUTCHours(0, 0, 0, 0);
  sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

  const [
    totalProducts,
    activeProducts,
    totalCategories,
    activeCategories,
    totalCustomers,
    totalOrders,
    pendingOrders,
    revenueAgg,
    dailyAgg,
    statusAgg,
    recentOrders,
    allProducts,
  ] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ isActive: true }),
    Category.countDocuments(),
    Category.countDocuments({ isActive: true }),
    User.countDocuments({ role: 'customer' }),
    Order.countDocuments({ reservationStatus: { $ne: 'expired' } }),
    Order.countDocuments({
      orderStatus: { $in: PENDING_ORDER_STATUSES },
      reservationStatus: { $ne: 'expired' },
    }),
    Order.aggregate([
      {
        $match: {
          orderStatus: { $nin: ['cancelled', 'returned'] },
          reservationStatus: { $ne: 'expired' },
        },
      },
      { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
    ]),
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo },
          orderStatus: { $nin: ['cancelled', 'returned'] },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
    ]),
    Order.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .select(
        'orderNumber customerSnapshot items totalAmount paymentStatus orderStatus createdAt'
      )
      .lean(),
    Product.find()
      .populate('category', 'name slug')
      .select('name slug sku category totalStock variants images isActive sellingPrice')
      .lean(),
  ]);

  const totalRevenue = revenueAgg[0]?.totalRevenue || 0;

  const dailyMap = new Map(dailyAgg.map((entry) => [entry._id, entry]));
  const dailySales = [];
  for (let i = 0; i < 7; i += 1) {
    const dateObj = new Date(sevenDaysAgo);
    dateObj.setUTCDate(sevenDaysAgo.getUTCDate() + i);
    const key = formatDateKey(dateObj);
    const match = dailyMap.get(key);
    dailySales.push({
      date: key,
      label: formatDayLabel(dateObj),
      revenue: match?.revenue || 0,
      orders: match?.orders || 0,
    });
  }

  const statusBreakdown = VALID_ORDER_STATUSES.map((status) => ({
    status,
    count: statusAgg.find((s) => s._id === status)?.count || 0,
  }));

  const lowStockProducts = [];
  const outOfStockProducts = [];
  const categoryStatsMap = new Map();

  for (const product of allProducts) {
    const catName = product.category?.name || 'Uncategorized';
    const currentCat = categoryStatsMap.get(catName) || {
      category: catName,
      products: 0,
      totalStock: 0,
    };
    currentCat.products += 1;
    currentCat.totalStock += Number(product.totalStock || 0);
    categoryStatsMap.set(catName, currentCat);

    const activeVariants = (product.variants || []).filter(
      (v) => v.isActive !== false
    );
    const lowVariants = activeVariants.filter(
      (v) => Number(v.stockQuantity || 0) > 0 && Number(v.stockQuantity || 0) <= threshold
    );
    const outVariants = activeVariants.filter(
      (v) => Number(v.stockQuantity || 0) === 0
    );

    const primaryImage = product.images?.[0]
      ? formatImageWithPreviews(product.images[0])
      : null;

    if (Number(product.totalStock || 0) === 0) {
      outOfStockProducts.push({
        _id: product._id,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        category: product.category,
        totalStock: product.totalStock,
        isActive: product.isActive,
        image: primaryImage,
        outVariantsCount: outVariants.length,
      });
    } else if (
      Number(product.totalStock || 0) <= threshold ||
      lowVariants.length > 0 ||
      outVariants.length > 0
    ) {
      lowStockProducts.push({
        _id: product._id,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        category: product.category,
        totalStock: product.totalStock,
        isActive: product.isActive,
        image: primaryImage,
        lowVariants: lowVariants.map((v) => ({
          sku: v.sku,
          size: v.size,
          colour: v.colour?.name || '',
          stockQuantity: v.stockQuantity,
        })),
        outVariantsCount: outVariants.length,
      });
    }
  }

  return {
    metrics: {
      totalProducts,
      activeProducts,
      inactiveProducts: totalProducts - activeProducts,
      totalCategories,
      activeCategories,
      totalOrders,
      pendingOrders,
      totalCustomers,
      totalRevenue,
      lowStockCount: lowStockProducts.length,
      outOfStockCount: outOfStockProducts.length,
    },
    lowStockThreshold: threshold,
    lowStockProducts,
    outOfStockProducts,
    recentOrders,
    salesOverview: {
      dailySales,
      statusBreakdown,
      categoryBreakdown: Array.from(categoryStatsMap.values()),
    },
  };
};

/**
 * Lists inventory across products and variants with stock status filtering.
 */
export const listInventory = async ({
  filter = 'all',
  category = '',
  search = '',
  threshold = 5,
} = {}) => {
  const limitThreshold = Math.max(1, Number(threshold) || 5);
  const query = {};

  if (category) {
    const cat = await Category.findOne({ slug: String(category).toLowerCase() })
      .select('_id')
      .lean();
    if (cat) {
      query.category = cat._id;
    }
  }

  const trimmedSearch = String(search || '').trim();
  if (trimmedSearch) {
    const escaped = trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    query.$or = [
      { name: regex },
      { sku: regex },
      { 'variants.sku': regex },
    ];
  }

  const products = await Product.find(query)
    .populate('category', 'name slug')
    .sort({ totalStock: 1, name: 1 })
    .lean();

  let totalVariants = 0;
  let lowStockVariants = 0;
  let outOfStockVariants = 0;
  let totalUnits = 0;

  const items = [];
  for (const product of products) {
    const variants = (product.variants || []).map((v) => {
      const qty = Number(v.stockQuantity || 0);
      totalVariants += 1;
      totalUnits += qty;
      const status =
        qty === 0 ? 'out_of_stock' : qty <= limitThreshold ? 'low_stock' : 'in_stock';
      if (status === 'low_stock') lowStockVariants += 1;
      if (status === 'out_of_stock') outOfStockVariants += 1;
      return {
        ...v,
        stockStatus: status,
      };
    });

    const hasOut = variants.some((v) => v.stockStatus === 'out_of_stock');
    const hasLow = variants.some((v) => v.stockStatus === 'low_stock');
    const productStockStatus =
      Number(product.totalStock || 0) === 0
        ? 'out_of_stock'
        : hasLow || hasOut || Number(product.totalStock || 0) <= limitThreshold
          ? 'low_stock'
          : 'in_stock';

    if (filter === 'low' && productStockStatus !== 'low_stock' && !hasLow) {
      continue;
    }
    if (filter === 'out' && productStockStatus !== 'out_of_stock' && !hasOut) {
      continue;
    }
    if (filter === 'in' && productStockStatus !== 'in_stock') {
      continue;
    }

    items.push({
      _id: product._id,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      category: product.category,
      isActive: product.isActive,
      totalStock: product.totalStock,
      stockStatus: productStockStatus,
      image: product.images?.[0]
        ? formatImageWithPreviews(product.images[0])
        : null,
      variants,
    });
  }

  return {
    items,
    summary: {
      totalProducts: products.length,
      totalVariants,
      totalUnits,
      lowStockVariants,
      outOfStockVariants,
      threshold: limitThreshold,
    },
  };
};

/**
 * Returns paginated inventory change logs newest-first.
 */
export const listInventoryHistory = async ({
  productId = '',
  search = '',
  page = 1,
  limit = 25,
} = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 25));
  const skip = (safePage - 1) * safeLimit;

  const query = {};
  if (productId) {
    query.product = productId;
  }

  const trimmedSearch = String(search || '').trim();
  if (trimmedSearch) {
    const escaped = trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    query.$or = [
      { productName: regex },
      { productSku: regex },
      { variantSku: regex },
      { reason: regex },
    ];
  }

  const [logs, total] = await Promise.all([
    InventoryLog.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    InventoryLog.countDocuments(query),
  ]);

  const totalPages = Math.ceil(total / safeLimit) || 1;
  return {
    logs,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
  };
};

/**
 * Lists orders for admin management with status and search filters.
 */
export const listAdminOrders = async ({
  orderStatus = '',
  paymentStatus = '',
  search = '',
  page = 1,
  limit = 20,
} = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const query = {};
  if (orderStatus && VALID_ORDER_STATUSES.includes(orderStatus)) {
    query.orderStatus = orderStatus;
  }
  if (paymentStatus && VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
    query.paymentStatus = paymentStatus;
  }

  const trimmedSearch = String(search || '').trim();
  if (trimmedSearch) {
    const escaped = trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    query.$or = [
      { orderNumber: regex },
      { 'customerSnapshot.name': regex },
      { 'customerSnapshot.email': regex },
    ];
  }

  const [orders, total] = await Promise.all([
    Order.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    Order.countDocuments(query),
  ]);

  const totalPages = Math.ceil(total / safeLimit) || 1;
  return {
    orders,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
  };
};

/**
 * Fetches full order details including Razorpay payment metadata for admin view.
 */
export const getAdminOrderDetails = async (orderId) => {
  const order = await Order.findById(orderId).lean();
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const payment = await Payment.findOne({ order: order._id })
    .sort({ createdAt: -1 })
    .lean();

  return {
    ...order,
    paymentInfo: payment
      ? {
          gateway: payment.gateway,
          internalPaymentRef: payment.internalPaymentRef,
          razorpayOrderId: payment.razorpayOrderId,
          razorpayPaymentId: payment.razorpayPaymentId || null,
          paymentStatus: payment.paymentStatus,
          verifiedAt: payment.verifiedAt || null,
          amount: payment.amount,
          currency: payment.currency,
        }
      : null,
  };
};

/**
 * Updates an order's fulfillment status with strict payment & transition guards.
 * Payment status is read-only here and controlled solely by Razorpay verification.
 */
export const updateAdminOrderStatus = async (
  orderId,
  { orderStatus, notes } = {}
) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (orderStatus !== undefined) {
    if (!VALID_ORDER_STATUSES.includes(orderStatus)) {
      throw new ApiError(400, `Invalid order status: ${orderStatus}`);
    }

    const dispatchStatuses = ['packed', 'shipped', 'delivered'];
    if (dispatchStatuses.includes(orderStatus)) {
      if (order.paymentStatus !== 'paid') {
        throw new ApiError(
          400,
          'Unpaid orders cannot be marked as packed, shipped, or delivered'
        );
      }
      if (order.orderStatus === 'cancelled') {
        throw new ApiError(400, 'Cancelled orders cannot be dispatched');
      }
    }

    order.orderStatus = orderStatus;
    if (!order.dispatchDetails) order.dispatchDetails = {};

    if (orderStatus === 'packed' && !order.dispatchDetails.packedAt) {
      order.dispatchDetails.packedAt = new Date();
    } else if (orderStatus === 'shipped' && !order.dispatchDetails.shippedAt) {
      order.dispatchDetails.shippedAt = new Date();
    } else if (
      orderStatus === 'delivered' &&
      !order.dispatchDetails.deliveredAt
    ) {
      order.dispatchDetails.deliveredAt = new Date();
    }
  }

  if (notes !== undefined) {
    order.notes = String(notes).trim();
  }

  await order.save();
  return getAdminOrderDetails(order._id);
};

/**
 * Saves per-item packing checklist progress and courier/tracking dispatch details.
 */
export const updateAdminOrderPacking = async (
  orderId,
  { itemsChecklist = [], courierName, trackingNumber } = {}
) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (Array.isArray(itemsChecklist)) {
    const checkMap = new Map(
      itemsChecklist.map((entry) => [String(entry.itemId), Boolean(entry.packed)])
    );

    for (const item of order.items) {
      const key = String(item._id);
      if (checkMap.has(key)) {
        const isPacked = checkMap.get(key);
        item.packed = isPacked;
        item.packedAt = isPacked ? item.packedAt || new Date() : null;
      }
    }
  }

  if (!order.dispatchDetails) order.dispatchDetails = {};
  if (courierName !== undefined) {
    order.dispatchDetails.courierName = String(courierName).trim();
  }
  if (trackingNumber !== undefined) {
    order.dispatchDetails.trackingNumber = String(trackingNumber).trim();
  }

  await order.save();
  return getAdminOrderDetails(order._id);
};

