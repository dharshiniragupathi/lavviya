import {
  addItemToUserCart,
  applyCouponToUserCart,
  clearUserCart,
  getHydratedUserCart,
  mergeGuestCart,
  removeCouponFromUserCart,
  removeUserCartItem,
  updateUserCartItem,
  validateCartItems,
} from '../services/cartService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const validatePublicCart = asyncHandler(async (req, res) => {
  const { items = [], couponCode = null, email = null } = req.body || {};
  const cart = await validateCartItems(items, {
    couponCode,
    userId: req.user?._id || null,
    customerEmail: email || req.user?.email || null,
  });

  res.status(200).json({
    success: true,
    data: { cart },
  });
});

export const getCart = asyncHandler(async (req, res) => {
  const cart = await getHydratedUserCart(req.user._id);
  res.status(200).json({
    success: true,
    data: { cart },
  });
});

export const addCartItem = asyncHandler(async (req, res) => {
  const cart = await addItemToUserCart(req.user._id, req.body || {});
  res.status(200).json({
    success: true,
    message: 'Added to cart',
    data: { cart },
  });
});

export const patchCartItem = asyncHandler(async (req, res) => {
  const cart = await updateUserCartItem(
    req.user._id,
    req.params.variantSku,
    req.body || {}
  );
  res.status(200).json({
    success: true,
    data: { cart },
  });
});

export const deleteCartItem = asyncHandler(async (req, res) => {
  const cart = await removeUserCartItem(req.user._id, req.params.variantSku);
  res.status(200).json({
    success: true,
    message: 'Removed from cart',
    data: { cart },
  });
});

export const mergeCart = asyncHandler(async (req, res) => {
  const cart = await mergeGuestCart(req.user._id, req.body || {});
  res.status(200).json({
    success: true,
    data: { cart },
  });
});

export const applyCartCoupon = asyncHandler(async (req, res) => {
  const cart = await applyCouponToUserCart(req.user._id, req.body?.code);
  res.status(200).json({
    success: true,
    message: `Coupon "${cart.couponCode}" applied`,
    data: { cart },
  });
});

export const removeCartCoupon = asyncHandler(async (req, res) => {
  const cart = await removeCouponFromUserCart(req.user._id);
  res.status(200).json({
    success: true,
    message: 'Coupon removed',
    data: { cart },
  });
});

export const emptyCart = asyncHandler(async (req, res) => {
  const cart = await clearUserCart(req.user._id);
  res.status(200).json({
    success: true,
    data: { cart },
  });
});

