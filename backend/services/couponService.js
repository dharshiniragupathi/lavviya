import Coupon from '../models/Coupon.js';
import Order from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Validates a coupon code against active status, schedule, usage limits,
 * applicable categories, minimum order amount, and computes the discount.
 */
export const validateAndComputeCoupon = async ({
  code,
  items = [],
  subtotal = 0,
  userId = null,
  customerEmail = null,
}) => {
  const normalizedCode = String(code || '').trim().toUpperCase();
  if (!normalizedCode) {
    throw new ApiError(400, 'Please enter a coupon code');
  }

  const coupon = await Coupon.findOne({ code: normalizedCode }).lean();
  if (!coupon) {
    throw new ApiError(404, `Coupon "${normalizedCode}" does not exist`);
  }

  if (!coupon.isActive) {
    throw new ApiError(400, `Coupon "${normalizedCode}" is currently inactive`);
  }

  const now = new Date();
  if (coupon.startsAt && now < new Date(coupon.startsAt)) {
    throw new ApiError(400, `Coupon "${normalizedCode}" is not active yet`);
  }
  if (coupon.expiresAt && now > new Date(coupon.expiresAt)) {
    throw new ApiError(400, `Coupon "${normalizedCode}" has expired`);
  }

  if (
    coupon.usageLimit !== null &&
    coupon.usageLimit !== undefined &&
    Number(coupon.usedCount || 0) >= Number(coupon.usageLimit)
  ) {
    throw new ApiError(
      400,
      `Coupon "${normalizedCode}" has reached its maximum usage limit`
    );
  }

  if (coupon.perUserLimit && (userId || customerEmail)) {
    const userFilter = userId
      ? { customer: userId }
      : { 'customerSnapshot.email': String(customerEmail).trim().toLowerCase() };

    const priorUses = await Order.countDocuments({
      ...userFilter,
      'discount.code': normalizedCode,
      orderStatus: { $nin: ['cancelled', 'returned'] },
      reservationStatus: { $ne: 'expired' },
    });

    if (priorUses >= Number(coupon.perUserLimit)) {
      throw new ApiError(
        400,
        `You have already used coupon "${normalizedCode}" the maximum number of times`
      );
    }
  }

  let eligibleSubtotal = Number(subtotal || 0);
  if (
    Array.isArray(coupon.applicableCategories) &&
    coupon.applicableCategories.length > 0 &&
    items.length > 0
  ) {
    const allowedCats = new Set(coupon.applicableCategories.map(String));
    eligibleSubtotal = items.reduce((sum, item) => {
      const catId = item.categoryId ? String(item.categoryId) : '';
      if (allowedCats.has(catId)) {
        return sum + Number(item.lineTotal || item.unitPrice * item.quantity || 0);
      }
      return sum;
    }, 0);

    if (eligibleSubtotal <= 0) {
      throw new ApiError(
        400,
        `Coupon "${normalizedCode}" is not applicable to the items in your cart`
      );
    }
  }

  const minAmount = Number(coupon.minOrderAmount || 0);
  if (Number(subtotal || 0) < minAmount) {
    throw new ApiError(
      400,
      `Minimum order of ₹${minAmount.toLocaleString('en-IN')} required for coupon "${normalizedCode}"`
    );
  }

  let discountAmount = 0;
  if (coupon.discountType === 'percentage') {
    discountAmount = Math.round(
      (eligibleSubtotal * Number(coupon.discountValue)) / 100
    );
    if (
      coupon.maxDiscountAmount !== null &&
      coupon.maxDiscountAmount !== undefined
    ) {
      discountAmount = Math.min(
        discountAmount,
        Number(coupon.maxDiscountAmount)
      );
    }
  } else {
    discountAmount = Math.round(Number(coupon.discountValue));
  }

  discountAmount = Math.max(0, Math.min(discountAmount, eligibleSubtotal));

  return {
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      maxDiscountAmount: coupon.maxDiscountAmount,
      minOrderAmount: coupon.minOrderAmount,
    },
    discountAmount,
  };
};

