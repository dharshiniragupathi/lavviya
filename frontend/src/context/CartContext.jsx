import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

const CartContext = createContext(null);

const STORAGE_KEY = 'laaviya_cart';

const loadCart = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
};

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(loadCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((product, variant, qty = 1) => {
    setItems(prev => {
      const key = `${product._id}-${variant.sku}`;
      const existing = prev.find(i => i.key === key);
      if (existing) {
        const newQty = Math.min(existing.quantity + qty, 10);
        toast.success(`Updated quantity to ${newQty}`);
        return prev.map(i => i.key === key ? { ...i, quantity: newQty } : i);
      }
      toast.success('Added to cart');
      return [...prev, {
        key,
        productId: product._id,
        slug: product.slug,
        name: product.name,
        image: product.images?.[0]?.thumbnailUrl || product.images?.[0]?.url || '',
        variantSku: variant.sku,
        size: variant.size,
        colourName: variant.colour?.name,
        colourHex: variant.colour?.hex,
        price: variant.priceOverride ?? product.sellingPrice,
        originalPrice: product.originalPrice,
        quantity: qty,
      }];
    });
  }, []);

  const updateQty = useCallback((key, qty) => {
    if (qty < 1) return;
    setItems(prev => prev.map(i => i.key === key ? { ...i, quantity: Math.min(qty, 10) } : i));
  }, []);

  const removeItem = useCallback((key) => {
    setItems(prev => prev.filter(i => i.key !== key));
    toast.success('Removed from cart');
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totals = useMemo(() => {
    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const count = items.reduce((s, i) => s + i.quantity, 0);
    return { subtotal, count };
  }, [items]);

  const value = useMemo(() => ({
    items, addItem, updateQty, removeItem, clearCart, ...totals,
  }), [items, addItem, updateQty, removeItem, clearCart, totals]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
