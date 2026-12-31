import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import toast from 'react-hot-toast';
import { trackAddToCart } from '../utils/metaPixel';
import {
  addServerCartItem,
  applyServerCartCoupon,
  clearServerCart,
  getServerCart,
  mergeServerCart,
  removeServerCartCoupon,
  removeServerCartItem,
  updateServerCartItem,
  validateCart,
  validateCoupon,
} from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const STORAGE_KEY = 'laaviya_cart';
const COUPON_KEY = 'laaviya_coupon';

const EMPTY_CART = {
  items: [],
  count: 0,
  subtotal: 0,
  shippingAmount: 0,
  freeShippingThreshold: 2000,
  discountAmount: 0,
  coupon: null,
  couponCode: null,
  couponError: null,
  totalAmount: 0,
  warnings: [],
};

const loadGuestStorage = () => {
  try {
    const items = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const couponCode = localStorage.getItem(COUPON_KEY) || null;
    return { items: Array.isArray(items) ? items : [], couponCode };
  } catch {
    return { items: [], couponCode: null };
  }
};

const saveGuestStorage = (items, couponCode) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  if (couponCode) {
    localStorage.setItem(COUPON_KEY, couponCode);
  } else {
    localStorage.removeItem(COUPON_KEY);
  }
};

const clearGuestStorage = () => {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(COUPON_KEY);
};

export const CartProvider = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(() => {
    const guest = loadGuestStorage();
    if (guest.items.length === 0) return EMPTY_CART;
    const subtotal = guest.items.reduce(
      (sum, i) => sum + Number(i.lineTotal ?? Number(i.unitPrice || 0) * Number(i.quantity || 1)),
      0
    );
    return {
      ...EMPTY_CART,
      items: guest.items,
      couponCode: guest.couponCode,
      subtotal,
      totalAmount: subtotal,
    };
  });
  const [syncing, setSyncing] = useState(false);
  const prevUserIdRef = useRef(null);

  const hydrateGuestCart = useCallback(async (rawItems, couponCode) => {
    if (!rawItems || rawItems.length === 0) {
      saveGuestStorage([], null);
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }

    const res = await validateCart({
      items: rawItems.map((i) => ({
        productId: i.productId,
        variantSku: i.variantSku,
        quantity: i.quantity,
      })),
      couponCode,
    });
    const validated = res.data.cart;
    saveGuestStorage(validated.items, validated.couponCode);
    setCart(validated);
    return validated;
  }, []);

  // Reconcile guest cart on login or hydrate cart on session start/logout
  useEffect(() => {
    if (authLoading) return;

    let active = true;
    const sync = async () => {
      const currentUserId = user?.id || user?._id || null;
      const prevUserId = prevUserIdRef.current;
      prevUserIdRef.current = currentUserId;

      if (currentUserId) {
        setSyncing(true);
        try {
          const guest = loadGuestStorage();
          let res;
          if (guest.items.length > 0) {
            res = await mergeServerCart({
              items: guest.items.map((i) => ({
                productId: i.productId,
                variantSku: i.variantSku,
                quantity: i.quantity,
              })),
              couponCode: guest.couponCode,
            });
            clearGuestStorage();
            if (active && guest.items.length > 0) {
              toast.success('Your cart items were synced to your account');
            }
          } else {
            res = await getServerCart();
          }
          if (active) {
            setCart(res.data.cart || EMPTY_CART);
          }
        } catch {
          // Leave existing state if temporary error
        } finally {
          if (active) setSyncing(false);
        }
      } else {
        if (prevUserId) {
          clearGuestStorage();
          if (active) setCart(EMPTY_CART);
          return;
        }
        const guest = loadGuestStorage();
        if (guest.items.length === 0) {
          if (active) setCart(EMPTY_CART);
          return;
        }
        setSyncing(true);
        try {
          const res = await validateCart({
            items: guest.items.map((i) => ({
              productId: i.productId,
              variantSku: i.variantSku,
              quantity: i.quantity,
            })),
            couponCode: guest.couponCode,
          });
          if (active) {
            const validated = res.data.cart;
            saveGuestStorage(validated.items, validated.couponCode);
            setCart(validated);
          }
        } catch {
          // Keep stored guest items offline
        } finally {
          if (active) setSyncing(false);
        }
      }
    };

    sync();
    return () => {
      active = false;
    };
  }, [user, authLoading]);

  const addItem = useCallback(
    async (product, variant, qty = 1) => {
      if (!product || !variant) return;
      trackAddToCart(product, variant, qty);

      if (user) {
        try {
          const res = await addServerCartItem({
            productId: product._id,
            variantSku: variant.sku,
            quantity: qty,
          });
          setCart(res.data.cart);
          toast.success('Added to cart');
        } catch (err) {
          toast.error(err.message);
        }
        return;
      }

      const guest = loadGuestStorage();
      const existingIndex = guest.items.findIndex(
        (i) => i.productId === product._id && i.variantSku === variant.sku
      );

      const nextRaw = [...guest.items];
      const desiredQty =
        existingIndex !== -1
          ? Math.min(20, nextRaw[existingIndex].quantity + qty)
          : Math.min(20, qty);

      const availableStock = Number(variant.stockQuantity ?? 20);
      if (desiredQty > availableStock) {
        toast.error(
          availableStock === 0
            ? 'This variant is currently out of stock'
            : `Only ${availableStock} unit(s) available`
        );
        return;
      }

      if (existingIndex !== -1) {
        nextRaw[existingIndex] = {
          ...nextRaw[existingIndex],
          quantity: desiredQty,
        };
      } else {
        nextRaw.push({
          productId: product._id,
          variantSku: variant.sku,
          quantity: desiredQty,
        });
      }

      try {
        await hydrateGuestCart(nextRaw, guest.couponCode);
        toast.success(existingIndex !== -1 ? `Updated quantity to ${desiredQty}` : 'Added to cart');
      } catch (err) {
        toast.error(err.message);
      }
    },
    [user, hydrateGuestCart]
  );

  const updateQty = useCallback(
    async (keyOrSku, qty) => {
      if (qty < 1) return;
      const item = cart.items.find(
        (i) => i.key === keyOrSku || i.variantSku === keyOrSku
      );
      if (!item) return;

      if (user) {
        try {
          const res = await updateServerCartItem(item.variantSku, { quantity: qty });
          setCart(res.data.cart);
        } catch (err) {
          toast.error(err.message);
        }
        return;
      }

      if (qty > Number(item.availableStock || 0)) {
        toast.error(`Only ${item.availableStock} unit(s) available`);
        return;
      }

      const nextRaw = cart.items.map((i) =>
        i.variantSku === item.variantSku ? { ...i, quantity: Math.min(20, qty) } : i
      );
      try {
        await hydrateGuestCart(nextRaw, cart.couponCode);
      } catch (err) {
        toast.error(err.message);
      }
    },
    [user, cart.items, cart.couponCode, hydrateGuestCart]
  );

  const changeVariant = useCallback(
    async (oldVariantSku, newVariantSku) => {
      if (!newVariantSku || oldVariantSku === newVariantSku) return;
      const item = cart.items.find((i) => i.variantSku === oldVariantSku);
      if (!item) return;

      if (user) {
        try {
          const res = await updateServerCartItem(oldVariantSku, { newVariantSku });
          setCart(res.data.cart);
          toast.success('Updated variant selection');
        } catch (err) {
          toast.error(err.message);
        }
        return;
      }

      const targetVariant = (item.availableVariants || []).find(
        (v) => v.sku === newVariantSku
      );
      if (!targetVariant || targetVariant.availableStock <= 0) {
        toast.error('Selected variant is out of stock');
        return;
      }

      const duplicate = cart.items.find(
        (i) => i.variantSku === newVariantSku && i.variantSku !== oldVariantSku
      );
      const nextRaw = [];
      for (const entry of cart.items) {
        if (entry.variantSku === oldVariantSku) {
          if (!duplicate) {
            nextRaw.push({
              ...entry,
              variantSku: newVariantSku,
              quantity: Math.min(entry.quantity, targetVariant.availableStock),
            });
          }
        } else if (duplicate && entry.variantSku === newVariantSku) {
          nextRaw.push({
            ...entry,
            quantity: Math.min(
              entry.quantity + item.quantity,
              targetVariant.availableStock
            ),
          });
        } else {
          nextRaw.push(entry);
        }
      }

      try {
        await hydrateGuestCart(nextRaw, cart.couponCode);
        toast.success('Updated variant selection');
      } catch (err) {
        toast.error(err.message);
      }
    },
    [user, cart.items, cart.couponCode, hydrateGuestCart]
  );

  const removeItem = useCallback(
    async (keyOrSku) => {
      const item = cart.items.find(
        (i) => i.key === keyOrSku || i.variantSku === keyOrSku
      );
      if (!item) return;

      if (user) {
        try {
          const res = await removeServerCartItem(item.variantSku);
          setCart(res.data.cart);
          toast.success('Removed from cart');
        } catch (err) {
          toast.error(err.message);
        }
        return;
      }

      const nextRaw = cart.items.filter((i) => i.variantSku !== item.variantSku);
      try {
        await hydrateGuestCart(nextRaw, cart.couponCode);
        toast.success('Removed from cart');
      } catch (err) {
        toast.error(err.message);
      }
    },
    [user, cart.items, cart.couponCode, hydrateGuestCart]
  );

  const applyCoupon = useCallback(
    async (code, email = null) => {
      const trimmed = String(code || '').trim().toUpperCase();
      if (!trimmed) {
        throw new Error('Please enter a coupon code');
      }

      if (user) {
        const res = await applyServerCartCoupon(trimmed);
        setCart(res.data.cart);
        return res.data.cart;
      }

      await validateCoupon({
        code: trimmed,
        items: cart.items.map((i) => ({
          productId: i.productId,
          variantSku: i.variantSku,
          quantity: i.quantity,
        })),
        email,
      });

      return hydrateGuestCart(cart.items, trimmed);
    },
    [user, cart.items, hydrateGuestCart]
  );

  const removeCoupon = useCallback(async () => {
    if (user) {
      try {
        const res = await removeServerCartCoupon();
        setCart(res.data.cart);
        toast.success('Coupon removed');
      } catch (err) {
        toast.error(err.message);
      }
      return;
    }

    await hydrateGuestCart(cart.items, null);
    toast.success('Coupon removed');
  }, [user, cart.items, hydrateGuestCart]);

  const clearCart = useCallback(async () => {
    if (user) {
      await clearServerCart().catch(() => null);
    }
    clearGuestStorage();
    setCart(EMPTY_CART);
  }, [user]);

  const restoreItemsToCart = useCallback(
    async (itemsToRestore = [], couponCode = null) => {
      if (user) {
        const res = await mergeServerCart({
          items: itemsToRestore.map((i) => ({
            productId: i.productId || i.product,
            variantSku: i.variantSku,
            quantity: i.quantity,
          })),
          couponCode,
        });
        setCart(res.data.cart);
        return res.data.cart;
      }
      return hydrateGuestCart(
        itemsToRestore.map((i) => ({
          productId: i.productId || i.product,
          variantSku: i.variantSku,
          quantity: i.quantity,
        })),
        couponCode
      );
    },
    [user, hydrateGuestCart]
  );

  const refreshCart = useCallback(async () => {
    if (user) {
      const res = await getServerCart();
      setCart(res.data.cart || EMPTY_CART);
      return res.data.cart;
    }
    const guest = loadGuestStorage();
    return hydrateGuestCart(guest.items, guest.couponCode);
  }, [user, hydrateGuestCart]);

  const value = useMemo(
    () => ({
      items: cart.items,
      count: cart.count,
      subtotal: cart.subtotal,
      shippingAmount: cart.shippingAmount,
      freeShippingThreshold: cart.freeShippingThreshold ?? 2000,
      discountAmount: cart.discountAmount,
      coupon: cart.coupon,
      couponCode: cart.couponCode,
      couponError: cart.couponError,
      totalAmount: cart.totalAmount,
      warnings: cart.warnings || [],
      syncing,
      addItem,
      updateQty,
      changeVariant,
      removeItem,
      applyCoupon,
      removeCoupon,
      clearCart,
      restoreItemsToCart,
      refreshCart,
    }),
    [
      cart,
      syncing,
      addItem,
      updateQty,
      changeVariant,
      removeItem,
      applyCoupon,
      removeCoupon,
      clearCart,
      restoreItemsToCart,
      refreshCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
