import { validateCartItems } from '../services/cartService.js';
import { validateAndComputeCoupon } from '../services/couponService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const validateCouponCode = asyncHandler(async (req, res) => {
  const { code, items = [], email } = req.body || {};
  const validated = await validateCartItems(items);
  const result = await validateAndComputeCoupon({
    code,
    items: validated.items,
    subtotal: validated.subtotal,
    userId: req.user?._id || null,
    customerEmail: email || req.user?.email || null,
  });

  res.status(200).json({
    success: true,
    message: `Coupon "${result.coupon.code}" applied`,
    data: result,
  });
});

