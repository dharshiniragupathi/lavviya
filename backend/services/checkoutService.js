import crypto from 'node:crypto';
import Coupon from '../models/Coupon.js';
import Order from '../models/Order.js';
import StockReservation from '../models/StockReservation.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { validateAddressFields } from './accountService.js';
import {
  clearUserCart,
  getOrCreateUserCart,
  validateCartItems,
} from './cartService.js';
import { validateAndComputeCoupon } from './couponService.js';
import {
  RESERVATION_TTL_MS,
  releaseExpiredReservations,
  releaseOrderReservations,
} from './reservationService.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `LAA-${datePart}-${randPart}`;
};

const assertIdempotencyOwner = (existingOrder, { user = null, customerEmail = '' }) => {
  const sameCustomer =
    existingOrder.customer && user
      ? String(existingOrder.customer) === String(user._id)
      : false;
  const sameGuestEmail =
    !existingOrder.customer &&
    customerEmail &&
    existingOrder.customerSnapshot?.email === customerEmail;

  if (!sameCustomer && !sameGuestEmail) {
    throw new ApiError(403, 'Not authorized to access this checkout session');
  }
};

const isDeadCheckoutOrder = (order) =>
  order.reservationStatus === 'expired' ||
  order.reservationStatus === 'released' ||
  order.orderStatus === 'cancelled';

/**
 * Validates products, variants, available stock, prices, address, and coupon on the backend,
 * creates a pending Order with product snapshots, and reserves stock safely without permanent deduction.
 */
export const prepareCheckoutOrder = async ({ user = null, body = {} }) => {
  await releaseExpiredReservations();

  const idempotencyKey = body.idempotencyKey
    ? String(body.idempotencyKey).trim()
    : null;

  const customerName = String(body.name || user?.name || '').trim();
  const customerEmail = String(body.email || user?.email || '')
    .trim()
    .toLowerCase();
  const customerPhone = String(body.phone || user?.phone || '').trim();

  if (idempotencyKey) {
    const existingOrder = await Order.findOne({ idempotencyKey }).lean();

    if (existingOrder) {
      assertIdempotencyOwner(existingOrder, { user, customerEmail });
      if (isDeadCheckoutOrder(existingOrder)) {
        throw new ApiError(
          409,
          'This checkout session has expired or was cancelled. Please prepare a new order.'
        );
      }
      return { order: existingOrder, isDuplicate: true };
    }
  }

  if (customerName.length < 2) {
    throw new ApiError(400, 'Customer name must be at least 2 characters');
  }
  if (!EMAIL_REGEX.test(customerEmail)) {
    throw new ApiError(400, 'Please provide a valid email address');
  }

  const addressSnapshot = validateAddressFields({
    recipientName: body.recipientName || customerName,
    phone: customerPhone,
    line1: body.line1,
    line2: body.line2,
    city: body.city,
    state: body.state,
    postalCode: body.postalCode,
    country: body.country || 'India',
  });

  let rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0 && user) {
    const userCart = await getOrCreateUserCart(user._id);
    rawItems = userCart.items.map((i) => ({
      productId: i.product,
      variantSku: i.variantSku,
      quantity: i.quantity,
    }));
  }

  if (rawItems.length === 0) {
    throw new ApiError(400, 'Your cart is empty');
  }

  const validatedCart = await validateCartItems(rawItems, {
    userId: user?._id || null,
    customerEmail,
  });

  if (validatedCart.items.length === 0) {
    throw new ApiError(
      400,
      validatedCart.warnings[0] || 'No valid items available for checkout'
    );
  }

  for (const item of validatedCart.items) {
    if (!item.inStock || item.availableStock <= 0) {
      throw new ApiError(
        409,
        `${item.name} (${item.size} · ${item.colourName}) is out of stock`
      );
    }
    if (item.requestedQuantity > item.availableStock) {
      throw new ApiError(
        409,
        `Only ${item.availableStock} unit(s) remaining for ${item.name} (${item.size} · ${item.colourName})`
      );
    }
  }

  const couponCode = body.couponCode ? String(body.couponCode).trim() : null;
  let discount = { code: null, amount: 0 };
  let reservedCouponCode = null;
  if (couponCode) {
    const couponResult = await validateAndComputeCoupon({
      code: couponCode,
      items: validatedCart.items,
      subtotal: validatedCart.subtotal,
      userId: user?._id || null,
      customerEmail,
    });

    // Atomically claim a coupon usage slot to prevent concurrent over-redemption
    const claimedCoupon = await Coupon.findOneAndUpdate(
      {
        code: couponResult.coupon.code,
        isActive: true,
        $or: [
          { usageLimit: null },
          { usageLimit: { $exists: false } },
          { $expr: { $lt: ['$usedCount', '$usageLimit'] } },
        ],
      },
      { $inc: { usedCount: 1 } },
      { new: true }
    );
    if (!claimedCoupon) {
      throw new ApiError(
        400,
        `Coupon "${couponResult.coupon.code}" has reached its maximum usage limit`
      );
    }

    reservedCouponCode = couponResult.coupon.code;
    discount = {
      code: couponResult.coupon.code,
      amount: couponResult.discountAmount,
    };
  }

  const rollbackCouponSlot = async () => {
    if (!reservedCouponCode) return;
    await Coupon.updateOne(
      { code: reservedCouponCode, usedCount: { $gt: 0 } },
      { $inc: { usedCount: -1 } }
    ).catch(() => null);
  };

  const subtotal = validatedCart.subtotal;
  const shippingAmount = validatedCart.shippingAmount;
  const totalAmount = Math.max(0, subtotal - discount.amount + shippingAmount);
  const reservationExpiresAt = new Date(Date.now() + RESERVATION_TTL_MS);

  const orderItems = validatedCart.items.map((item) => ({
    product: item.productId,
    productName: item.name,
    productSlug: item.slug,
    productSku: '',
    variantSku: item.variantSku,
    variantDetails: {
      size: item.size,
      colourName: item.colourName,
      colourHex: item.colourHex,
    },
    imageUrl: item.image,
    quantity: item.quantity,
    priceAtPurchase: item.unitPrice,
    originalPriceAtPurchase: item.originalPrice,
    lineTotal: item.lineTotal,
  }));

  let order;
  try {
    order = await Order.create({
      orderNumber: generateOrderNumber(),
      customer: user?._id || null,
      isGuestOrder: !user,
      customerSnapshot: {
        name: customerName,
        email: customerEmail,
        phone: addressSnapshot.phone,
      },
      deliveryAddressSnapshot: addressSnapshot,
      deliveryInstructions: body.deliveryInstructions
        ? String(body.deliveryInstructions).trim()
        : '',
      items: orderItems,
      subtotal,
      shippingAmount,
      discount,
      totalAmount,
      paymentStatus: 'pending',
      orderStatus: 'placed',
      idempotencyKey: idempotencyKey || undefined,
      reservationExpiresAt,
      reservationStatus: 'active',
    });
  } catch (err) {
    await rollbackCouponSlot();
    if (err.code === 11000 && idempotencyKey) {
      const existing = await Order.findOne({ idempotencyKey }).lean();
      if (existing) {
        assertIdempotencyOwner(existing, { user, customerEmail });
        if (isDeadCheckoutOrder(existing)) {
          throw new ApiError(
            409,
            'This checkout session has expired or was cancelled. Please prepare a new order.'
          );
        }
        return { order: existing, isDuplicate: true };
      }
    }
    throw err;
  }

  try {
    await StockReservation.insertMany(
      orderItems.map((item) => ({
        order: order._id,
        product: item.product,
        variantSku: item.variantSku,
        quantity: item.quantity,
        status: 'active',
        expiresAt: reservationExpiresAt,
      }))
    );
  } catch (err) {
    await rollbackCouponSlot();
    await Order.deleteOne({ _id: order._id }).catch(() => null);
    throw err;
  }

  if (user && body.saveAddress) {
    const userDoc = await User.findById(user._id);
    if (userDoc) {
      const duplicateAddr = userDoc.addresses.some(
        (addr) =>
          addr.line1.toLowerCase() === addressSnapshot.line1.toLowerCase() &&
          addr.postalCode === addressSnapshot.postalCode
      );
      if (!duplicateAddr) {
        userDoc.addresses.push({
          ...addressSnapshot,
          isDefault: userDoc.addresses.length === 0,
        });
        await userDoc.save().catch(() => null);
      }
    }
  }

  if (user) {
    await clearUserCart(user._id).catch(() => null);
  }

  return { order: order.toObject(), isDuplicate: false };
};

/**
 * Releases an unpaid order's active inventory reservation if payment is abandoned/cancelled.
 */
export const abandonPendingCheckoutOrder = async ({
  orderId,
  user = null,
  email = null,
}) => {
  await releaseExpiredReservations();

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'Pending order not found');
  }

  if (order.customer) {
    if (!user || String(order.customer) !== String(user._id)) {
      throw new ApiError(403, 'Not authorized to cancel this checkout order');
    }
  } else {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail || normalizedEmail !== order.customerSnapshot.email) {
      throw new ApiError(403, 'Matching guest email is required to cancel checkout');
    }
  }

  if (order.paymentStatus === 'paid') {
    throw new ApiError(400, 'Paid orders cannot be abandoned');
  }

  if (order.reservationStatus === 'expired') {
    await releaseOrderReservations(order._id, 'expired');
    if (order.orderStatus !== 'cancelled') {
      order.orderStatus = 'cancelled';
      await order.save();
    }
    return order.toObject();
  }

  if (order.reservationStatus === 'released' && order.orderStatus === 'cancelled') {
    return order.toObject();
  }

  const pastExpiry =
    order.reservationExpiresAt &&
    new Date(order.reservationExpiresAt).getTime() <= Date.now();
  const nextStatus = pastExpiry ? 'expired' : 'released';

  await releaseOrderReservations(order._id, nextStatus);
  if (order.reservationStatus === 'active' && order.discount?.code) {
    await Coupon.updateOne(
      { code: order.discount.code, usedCount: { $gt: 0 } },
      { $inc: { usedCount: -1 } }
    ).catch(() => null);
  }
  order.reservationStatus = nextStatus;
  order.orderStatus = 'cancelled';
  await order.save();

  return order.toObject();
};

/**
 * Restores an active, expired, or paid checkout session for page-refresh recovery.
 */
export const getCheckoutSessionOrder = async ({
  orderId,
  user = null,
  email = '',
}) => {
  await releaseExpiredReservations();

  const order = await Order.findById(orderId).lean();
  if (!order) {
    throw new ApiError(404, 'Checkout session not found');
  }

  if (user) {
    const isOwner =
      order.customer && String(order.customer) === String(user._id);
    const sameEmail =
      order.customerSnapshot?.email?.toLowerCase() ===
      user.email?.toLowerCase();
    if (!isOwner && !sameEmail && user.role !== 'admin') {
      throw new ApiError(403, 'Not authorized to access this checkout session');
    }
  } else if (
    !email ||
    order.customerSnapshot?.email?.toLowerCase() !== email.trim().toLowerCase()
  ) {
    throw new ApiError(403, 'Checkout session email verification failed');
  }

  if (order.paymentStatus === 'paid') {
    return { status: 'paid', order };
  }

  const isExpired =
    order.reservationStatus === 'expired' ||
    order.orderStatus === 'cancelled' ||
    (order.reservationExpiresAt &&
      new Date(order.reservationExpiresAt) <= new Date());

  if (isExpired) {
    return {
      status: 'expired',
      order,
      message:
        'Your checkout session has expired. Please return to your cart to continue shopping.',
    };
  }

  return { status: 'active', order };
};

