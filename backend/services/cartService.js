import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { formatImageWithPreviews } from './cloudinaryService.js';
import { validateAndComputeCoupon } from './couponService.js';
import { getActiveReservedQuantities } from './reservationService.js';

export const FREE_SHIPPING_THRESHOLD = 2000;
export const STANDARD_SHIPPING_FEE = 150;
export const MAX_ITEM_QUANTITY = 20;

const parseStrictQuantity = (rawQty, fieldLabel = 'Quantity') => {
  const num = Number(rawQty);
  if (!Number.isInteger(num) || num < 1 || num > MAX_ITEM_QUANTITY) {
    throw new ApiError(
      400,
      `${fieldLabel} must be a whole number between 1 and ${MAX_ITEM_QUANTITY}`
    );
  }
  return num;
};

export const computeShippingAmount = (subtotal) => {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
};

/**
 * Validates raw cart items against MongoDB products, variants, active stock reservations,
 * backend prices, shipping rules, and optional coupon code.
 */
export const validateCartItems = async (
  rawItems = [],
  { couponCode = null, userId = null, customerEmail = null } = {}
) => {
  const safeInput = Array.isArray(rawItems) ? rawItems : [];
  const productIds = Array.from(
    new Set(
      safeInput
        .map((item) => item?.productId || item?.product)
        .filter(Boolean)
        .map(String)
    )
  );

  const [products, reservedMap] = await Promise.all([
    productIds.length > 0
      ? Product.find({ _id: { $in: productIds } })
          .populate('category', 'name slug')
          .lean()
      : [],
    getActiveReservedQuantities(productIds),
  ]);

  const productMap = new Map(products.map((p) => [String(p._id), p]));
  const items = [];
  const warnings = [];

  for (const raw of safeInput) {
    const pid = String(raw?.productId || raw?.product || '');
    const sku = String(raw?.variantSku || '').trim().toUpperCase();
    const requestedQty =
      raw?.quantity === undefined
        ? 1
        : parseStrictQuantity(raw.quantity, 'Item quantity');

    const product = productMap.get(pid);
    if (!product || !product.isActive) {
      warnings.push(`An item in your cart is no longer available and was skipped.`);
      continue;
    }

    const variant = (product.variants || []).find(
      (v) => String(v.sku || '').toUpperCase() === sku && v.isActive !== false
    );
    if (!variant) {
      warnings.push(`${product.name} (${sku}) is no longer available.`);
      continue;
    }

    const primaryImage =
      product.images?.find((img) => img.isPrimary) || product.images?.[0] || null;
    const formattedImage = primaryImage
      ? formatImageWithPreviews(primaryImage)
      : null;

    const availableVariants = (product.variants || [])
      .filter((v) => v.isActive !== false)
      .map((v) => {
        const resKey = `${pid}:${String(v.sku).toUpperCase()}`;
        const reserved = reservedMap.get(resKey) || 0;
        const available = Math.max(0, Number(v.stockQuantity || 0) - reserved);
        return {
          sku: v.sku,
          size: v.size,
          colourName: v.colour?.name || '',
          colourHex: v.colour?.hex || '#301A0D',
          stockQuantity: Number(v.stockQuantity || 0),
          availableStock: available,
          price: v.priceOverride ?? product.sellingPrice,
        };
      });

    const currentVariantInfo = availableVariants.find((v) => v.sku === variant.sku);
    const availableStock = currentVariantInfo?.availableStock ?? 0;
    const unitPrice = Number(variant.priceOverride ?? product.sellingPrice);
    const clampedQty =
      availableStock > 0 ? Math.min(requestedQty, availableStock) : requestedQty;

    if (availableStock === 0) {
      warnings.push(`${product.name} (${variant.size}) is currently out of stock.`);
    } else if (requestedQty > availableStock) {
      warnings.push(
        `Adjusted ${product.name} (${variant.size}) quantity to ${availableStock} available.`
      );
    }

    items.push({
      key: `${pid}-${variant.sku}`,
      productId: pid,
      slug: product.slug,
      name: product.name,
      categoryId: product.category?._id ? String(product.category._id) : null,
      categoryName: product.category?.name || '',
      image: formattedImage?.thumbnailUrl || formattedImage?.url || '',
      variantSku: variant.sku,
      size: variant.size,
      colourName: variant.colour?.name || '',
      colourHex: variant.colour?.hex || '#301A0D',
      quantity: clampedQty,
      requestedQuantity: requestedQty,
      availableStock,
      inStock: availableStock > 0,
      hasStockIssue: availableStock < requestedQty,
      unitPrice,
      originalPrice: Number(product.originalPrice || unitPrice),
      lineTotal: unitPrice * clampedQty,
      availableVariants,
    });
  }

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const shippingAmount = computeShippingAmount(subtotal);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  let appliedCoupon = null;
  let discountAmount = 0;
  let couponError = null;

  if (couponCode && items.length > 0) {
    try {
      const couponResult = await validateAndComputeCoupon({
        code: couponCode,
        items,
        subtotal,
        userId,
        customerEmail,
      });
      appliedCoupon = couponResult.coupon;
      discountAmount = couponResult.discountAmount;
    } catch (err) {
      couponError = err.message;
    }
  }

  const totalAmount = Math.max(0, subtotal - discountAmount + shippingAmount);

  return {
    items,
    count,
    subtotal,
    shippingAmount,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    discountAmount,
    coupon: appliedCoupon,
    couponCode: appliedCoupon?.code || null,
    couponError,
    totalAmount,
    warnings,
  };
};

const syncCartTotalsAndSave = async (cart, userId) => {
  const hydrated = await validateCartItems(
    cart.items.map((item) => ({
      productId: item.product,
      variantSku: item.variantSku,
      quantity: item.quantity,
    })),
    { couponCode: cart.couponCode, userId }
  );

  cart.items = hydrated.items.map((item) => ({
    product: item.productId,
    variantSku: item.variantSku,
    size: item.size,
    colourName: item.colourName,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
  }));
  cart.couponCode = hydrated.couponCode;
  cart.discountAmount = hydrated.discountAmount;

  await cart.save();
  return hydrated;
};

export const getOrCreateUserCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

export const getHydratedUserCart = async (userId) => {
  const cart = await getOrCreateUserCart(userId);
  return syncCartTotalsAndSave(cart, userId);
};

export const addItemToUserCart = async (
  userId,
  { productId, variantSku, quantity = 1 }
) => {
  if (!productId || !variantSku) {
    throw new ApiError(400, 'productId and variantSku are required');
  }

  const qty = parseStrictQuantity(quantity, 'Quantity');
  const product = await Product.findById(productId).lean();
  if (!product || !product.isActive) {
    throw new ApiError(404, 'Product not found or unavailable');
  }

  const normalizedSku = String(variantSku).trim().toUpperCase();
  const variant = (product.variants || []).find(
    (v) => String(v.sku).toUpperCase() === normalizedSku && v.isActive !== false
  );
  if (!variant) {
    throw new ApiError(404, 'Selected product variant not found');
  }

  const reservedMap = await getActiveReservedQuantities([productId]);
  const reserved = reservedMap.get(`${String(productId)}:${normalizedSku}`) || 0;
  const availableStock = Math.max(0, Number(variant.stockQuantity || 0) - reserved);
  if (availableStock <= 0) {
    throw new ApiError(409, 'Selected variant is currently out of stock');
  }

  const cart = await getOrCreateUserCart(userId);
  const existing = cart.items.find(
    (i) =>
      String(i.product) === String(productId) &&
      String(i.variantSku).toUpperCase() === normalizedSku
  );

  const desiredQty = existing ? existing.quantity + qty : qty;
  if (desiredQty > availableStock) {
    throw new ApiError(
      409,
      `Only ${availableStock} unit(s) available for ${product.name} (${variant.size})`
    );
  }

  const unitPrice = Number(variant.priceOverride ?? product.sellingPrice);
  if (existing) {
    existing.quantity = Math.min(MAX_ITEM_QUANTITY, desiredQty);
    existing.unitPrice = unitPrice;
  } else {
    cart.items.push({
      product: product._id,
      variantSku: variant.sku,
      size: variant.size,
      colourName: variant.colour?.name || '',
      quantity: Math.min(MAX_ITEM_QUANTITY, desiredQty),
      unitPrice,
    });
  }

  return syncCartTotalsAndSave(cart, userId);
};

export const updateUserCartItem = async (
  userId,
  variantSku,
  { quantity, newVariantSku } = {}
) => {
  const normalizedSku = String(variantSku || '').trim().toUpperCase();
  const cart = await getOrCreateUserCart(userId);
  const index = cart.items.findIndex(
    (i) => String(i.variantSku).toUpperCase() === normalizedSku
  );
  if (index === -1) {
    throw new ApiError(404, 'Cart item not found');
  }

  const currentItem = cart.items[index];
  const targetSku = newVariantSku
    ? String(newVariantSku).trim().toUpperCase()
    : normalizedSku;

  const product = await Product.findById(currentItem.product).lean();
  if (!product || !product.isActive) {
    throw new ApiError(404, 'Product is no longer available');
  }

  const variant = (product.variants || []).find(
    (v) => String(v.sku).toUpperCase() === targetSku && v.isActive !== false
  );
  if (!variant) {
    throw new ApiError(404, 'Target variant not found');
  }

  const reservedMap = await getActiveReservedQuantities([product._id]);
  const reserved = reservedMap.get(`${String(product._id)}:${targetSku}`) || 0;
  const availableStock = Math.max(0, Number(variant.stockQuantity || 0) - reserved);

  const nextQty =
    quantity !== undefined
      ? parseStrictQuantity(quantity, 'Quantity')
      : currentItem.quantity;

  const duplicateIndex =
    targetSku !== normalizedSku
      ? cart.items.findIndex(
          (i, idx) => idx !== index && String(i.variantSku).toUpperCase() === targetSku
        )
      : -1;

  const combinedQty =
    duplicateIndex !== -1
      ? Math.min(MAX_ITEM_QUANTITY, nextQty + cart.items[duplicateIndex].quantity)
      : nextQty;

  if (combinedQty > availableStock) {
    throw new ApiError(
      409,
      availableStock === 0
        ? `${product.name} (${variant.size}) is out of stock`
        : `Only ${availableStock} unit(s) available for ${product.name} (${variant.size})`
    );
  }

  const unitPrice = Number(variant.priceOverride ?? product.sellingPrice);

  if (duplicateIndex !== -1) {
    cart.items[duplicateIndex].quantity = combinedQty;
    cart.items[duplicateIndex].unitPrice = unitPrice;
    cart.items.splice(index, 1);
  } else {
    currentItem.variantSku = variant.sku;
    currentItem.size = variant.size;
    currentItem.colourName = variant.colour?.name || '';
    currentItem.quantity = combinedQty;
    currentItem.unitPrice = unitPrice;
  }

  return syncCartTotalsAndSave(cart, userId);
};

export const removeUserCartItem = async (userId, variantSku) => {
  const normalizedSku = String(variantSku || '').trim().toUpperCase();
  const cart = await getOrCreateUserCart(userId);
  cart.items = cart.items.filter(
    (i) => String(i.variantSku).toUpperCase() !== normalizedSku
  );
  return syncCartTotalsAndSave(cart, userId);
};

export const mergeGuestCart = async (
  userId,
  { items = [], couponCode = null } = {}
) => {
  const cart = await getOrCreateUserCart(userId);

  for (const guestItem of Array.isArray(items) ? items : []) {
    const pid = String(guestItem?.productId || '');
    const sku = String(guestItem?.variantSku || '').trim().toUpperCase();
    const qty = Math.max(1, Math.min(MAX_ITEM_QUANTITY, parseInt(guestItem?.quantity || 1, 10) || 1));
    if (!pid || !sku) continue;

    const existing = cart.items.find(
      (i) =>
        String(i.product) === pid &&
        String(i.variantSku).toUpperCase() === sku
    );
    if (existing) {
      existing.quantity = Math.min(MAX_ITEM_QUANTITY, existing.quantity + qty);
    } else {
      const product = await Product.findById(pid).lean();
      const variant = product?.variants?.find(
        (v) => String(v.sku).toUpperCase() === sku && v.isActive !== false
      );
      if (product && product.isActive && variant) {
        cart.items.push({
          product: product._id,
          variantSku: variant.sku,
          size: variant.size,
          colourName: variant.colour?.name || '',
          quantity: qty,
          unitPrice: Number(variant.priceOverride ?? product.sellingPrice),
        });
      }
    }
  }

  if (couponCode && !cart.couponCode) {
    cart.couponCode = String(couponCode).trim().toUpperCase();
  }

  return syncCartTotalsAndSave(cart, userId);
};

export const applyCouponToUserCart = async (userId, code) => {
  const cart = await getOrCreateUserCart(userId);
  const hydrated = await validateCartItems(
    cart.items.map((item) => ({
      productId: item.product,
      variantSku: item.variantSku,
      quantity: item.quantity,
    })),
    { userId }
  );

  if (hydrated.items.length === 0) {
    throw new ApiError(400, 'Add items to your cart before applying a coupon');
  }

  const couponResult = await validateAndComputeCoupon({
    code,
    items: hydrated.items,
    subtotal: hydrated.subtotal,
    userId,
  });

  cart.couponCode = couponResult.coupon.code;
  cart.discountAmount = couponResult.discountAmount;
  await cart.save();

  return syncCartTotalsAndSave(cart, userId);
};

export const removeCouponFromUserCart = async (userId) => {
  const cart = await getOrCreateUserCart(userId);
  cart.couponCode = null;
  cart.discountAmount = 0;
  return syncCartTotalsAndSave(cart, userId);
};

export const clearUserCart = async (userId) => {
  const cart = await getOrCreateUserCart(userId);
  cart.items = [];
  cart.couponCode = null;
  cart.discountAmount = 0;
  return syncCartTotalsAndSave(cart, userId);
};

