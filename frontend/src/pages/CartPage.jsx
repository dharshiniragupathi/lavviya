import { AlertTriangle, Minus, Plus, Tag, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { Btn, EmptyState, FALLBACK_IMAGE_URL, SafeImage } from '../components/ui';
import { useCart } from '../context/CartContext';

const formatPrice = (n = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);

const CartPage = () => {
  const {
    items,
    updateQty,
    changeVariant,
    removeItem,
    subtotal,
    shippingAmount,
    freeShippingThreshold,
    discountAmount,
    couponCode,
    couponError,
    totalAmount,
    warnings,
    applyCoupon,
    removeCoupon,
    count,
  } = useCart();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [couponMessage, setCouponMessage] = useState('');

  if (count === 0 && items.length === 0) {
    return (
      <div className="min-h-screen bg-warm-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20">
          <EmptyState
            title="Your cart is empty"
            description="Discover our curated collections and add pieces you love."
            action={<Btn onClick={() => navigate('/shop')}>Shop Now</Btn>}
          />
        </div>
      </div>
    );
  }

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponMessage('');
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    try {
      const updated = await applyCoupon(couponInput.trim());
      toast.success(`Coupon "${updated.couponCode}" applied`);
      setCouponInput('');
    } catch (err) {
      setCouponMessage(err.message);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const hasUnavailableItems = items.some((i) => !i.inStock || i.hasStockIssue);

  return (
    <div className="min-h-screen bg-warm-ivory">
      <div className="border-b border-soft-sand">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="font-display text-3xl sm:text-4xl text-deep-chocolate">
            Your Cart
          </h1>
          <p className="mt-1 text-sm text-muted-mocha">
            {count} {count === 1 ? 'item' : 'items'}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        {warnings.length > 0 && (
          <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50/80 p-4 text-xs text-amber-900 space-y-1">
            {warnings.map((w, idx) => (
              <p key={idx} className="flex items-center gap-2">
                <AlertTriangle size={14} className="flex-shrink-0" />
                <span>{w}</span>
              </p>
            ))}
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-10">
          {/* Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => {
              const maxAllowed = Math.min(
                20,
                Math.max(1, Number(item.availableStock || 0))
              );

              return (
                <div
                  key={item.key}
                  className="flex gap-4 sm:gap-5 bg-white rounded-2xl p-5 border border-soft-sand"
                >
                  <Link to={`/products/${item.slug}`} className="flex-shrink-0">
                    <SafeImage
                      src={item.image || FALLBACK_IMAGE_URL}
                      alt={item.name}
                      className="w-20 h-28 sm:w-24 sm:h-32 object-cover rounded-xl"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/products/${item.slug}`}
                        className="font-medium text-deep-chocolate hover:text-muted-mocha transition-colors line-clamp-2 text-sm sm:text-base"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="text-muted-mocha/60 hover:text-red-600 transition-colors p-1"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted-mocha">
                      <span>Size: {item.size}</span>
                      <span className="inline-flex items-center gap-1">
                        Colour:
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-deep-chocolate/20"
                          style={{ backgroundColor: item.colourHex || '#301A0D' }}
                        />
                        {item.colourName}
                      </span>
                    </div>

                    {/* Variant selector */}
                    {item.availableVariants?.length > 1 && (
                      <div className="mt-2.5">
                        <select
                          aria-label={`Change variant for ${item.name}`}
                          value={item.variantSku}
                          onChange={(e) =>
                            changeVariant(item.variantSku, e.target.value)
                          }
                          className="rounded-lg border border-soft-sand bg-warm-ivory/60 px-2.5 py-1 text-xs text-deep-chocolate outline-none focus:border-champagne-beige"
                        >
                          {item.availableVariants.map((v) => (
                            <option
                              key={v.sku}
                              value={v.sku}
                              disabled={v.availableStock <= 0}
                            >
                              {v.size} · {v.colourName}{' '}
                              {v.availableStock <= 0
                                ? '(Out of stock)'
                                : v.availableStock <= 5
                                  ? `(${v.availableStock} left)`
                                  : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-deep-chocolate text-sm">
                          {formatPrice(item.unitPrice)}
                          {item.quantity > 1 && (
                            <span className="ml-2 font-normal text-xs text-muted-mocha">
                              ({formatPrice(item.lineTotal)} total)
                            </span>
                          )}
                        </p>
                        {!item.inStock ? (
                          <p className="text-xs text-red-700 font-medium mt-0.5">
                            Out of stock — remove or switch variant
                          </p>
                        ) : item.availableStock <= 5 ? (
                          <p className="text-xs text-amber-800 mt-0.5">
                            Only {item.availableStock} left in stock
                          </p>
                        ) : null}
                      </div>

                      <div className="flex items-center border border-soft-sand rounded-full">
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(item.key, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                          className="w-8 h-8 flex items-center justify-center text-muted-mocha hover:text-deep-chocolate disabled:opacity-30"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-7 text-center text-xs font-medium text-deep-chocolate">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(item.key, item.quantity + 1)
                          }
                          disabled={item.quantity >= maxAllowed}
                          className="w-8 h-8 flex items-center justify-center text-muted-mocha hover:text-deep-chocolate disabled:opacity-30"
                          aria-label="Increase quantity"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary + Coupon */}
          <div>
            <div className="bg-soft-sand/40 rounded-2xl p-6 border border-soft-sand sticky top-24 space-y-5">
              <h2 className="font-display text-xl text-deep-chocolate">
                Order Summary
              </h2>

              {/* Coupon Form */}
              <div>
                {couponCode ? (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-900">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Tag size={13} /> {couponCode} applied (-
                      {formatPrice(discountAmount)})
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-emerald-800 hover:text-deep-chocolate"
                      aria-label="Remove coupon"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) =>
                        setCouponInput(e.target.value.toUpperCase())
                      }
                      placeholder="Coupon code (e.g., LAAVIYA10)"
                      className="flex-1 rounded-xl border border-soft-sand bg-white px-3.5 py-2 text-xs uppercase text-deep-chocolate outline-none focus:border-champagne-beige"
                    />
                    <Btn
                      type="submit"
                      variant="secondary"
                      disabled={applyingCoupon}
                      className="px-4 py-2"
                    >
                      {applyingCoupon ? '…' : 'Apply'}
                    </Btn>
                  </form>
                )}
                {(couponMessage || couponError) && (
                  <p className="mt-1.5 text-xs text-red-700">
                    {couponMessage || couponError}
                  </p>
                )}
              </div>

              <div className="space-y-3 text-sm border-t border-soft-sand pt-4">
                <div className="flex justify-between text-muted-mocha">
                  <span>Subtotal ({count} items)</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-800">
                    <span>Discount ({couponCode})</span>
                    <span>-{formatPrice(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted-mocha">
                  <span>Shipping</span>
                  <span>
                    {shippingAmount === 0 ? 'Free' : formatPrice(shippingAmount)}
                  </span>
                </div>
                {shippingAmount > 0 && (
                  <p className="text-xs text-muted-mocha/80">
                    Add {formatPrice(freeShippingThreshold - subtotal)} more for
                    free shipping
                  </p>
                )}
                <div className="border-t border-soft-sand pt-3 flex justify-between font-semibold text-deep-chocolate text-base">
                  <span>Final Total</span>
                  <span>{formatPrice(totalAmount)}</span>
                </div>
              </div>

              <Btn
                className="w-full"
                disabled={hasUnavailableItems || items.length === 0}
                onClick={() => navigate('/checkout')}
              >
                Proceed to Checkout
              </Btn>

              <Link
                to="/shop"
                className="block text-center text-xs text-muted-mocha hover:text-deep-chocolate transition-colors"
              >
                ← Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
