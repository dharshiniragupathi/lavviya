import {
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { trackInitiateCheckout } from '../utils/metaPixel';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import {
  Btn,
  EmptyState,
  ErrorMessage,
  FALLBACK_IMAGE_URL,
  SafeImage,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { abandonCheckout, prepareCheckout } from '../services/api';

const formatPrice = (n = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);

const createIdempotencyKey = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[0-9\s-]{8,16}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const {
    items,
    count,
    subtotal,
    shippingAmount,
    discountAmount,
    couponCode,
    couponError,
    totalAmount,
    applyCoupon,
    removeCoupon,
    clearCart,
    restoreItemsToCart,
  } = useCart();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    deliveryInstructions: '',
    saveAddress: true,
  });
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [localCouponErr, setLocalCouponErr] = useState('');

  const [preparedOrder, setPreparedOrder] = useState(null);
  const checkoutTrackedRef = useRef(false);

  useEffect(() => {
    if (!checkoutTrackedRef.current && items.length > 0 && !preparedOrder) {
      checkoutTrackedRef.current = true;
      trackInitiateCheckout(items, subtotal);
    }
  }, [items, subtotal, preparedOrder]);
  const [releasing, setReleasing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const idempotencyKeyRef = useRef(createIdempotencyKey());

  // Pre-fill customer profile & default address when logged in
  useEffect(() => {
    if (!user) return;
    const addresses = user.addresses || [];
    const defaultAddr =
      addresses.find((a) => a.isDefault) || addresses[0] || null;

    setForm((prev) => ({
      ...prev,
      name: prev.name || user.name || '',
      email: prev.email || user.email || '',
      phone: prev.phone || defaultAddr?.phone || user.phone || '',
      line1: prev.line1 || defaultAddr?.line1 || '',
      line2: prev.line2 || defaultAddr?.line2 || '',
      city: prev.city || defaultAddr?.city || '',
      state: prev.state || defaultAddr?.state || '',
      postalCode: prev.postalCode || defaultAddr?.postalCode || '',
    }));
    if (defaultAddr && !selectedAddressId) {
      setSelectedAddressId(defaultAddr._id);
    }
  }, [user, selectedAddressId]);

  // Countdown timer for reservation window
  useEffect(() => {
    if (!preparedOrder?.reservationExpiresAt) return undefined;
    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor(
          (new Date(preparedOrder.reservationExpiresAt).getTime() - Date.now()) /
            1000
        )
      );
      setSecondsLeft(diff);
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [preparedOrder]);

  const formattedCountdown = useMemo(() => {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [secondsLeft]);

  const handleSelectSavedAddress = (addr) => {
    setSelectedAddressId(addr._id);
    setForm((prev) => ({
      ...prev,
      name: addr.recipientName || prev.name,
      phone: addr.phone || prev.phone,
      line1: addr.line1 || '',
      line2: addr.line2 || '',
      city: addr.city || '',
      state: addr.state || '',
      postalCode: addr.postalCode || '',
    }));
    setFieldErrors({});
  };

  const validateClientForm = () => {
    const errs = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      errs.name = 'Full name is required (min 2 characters)';
    }
    if (!EMAIL_REGEX.test(form.email.trim())) {
      errs.email = 'Please enter a valid email address';
    }
    if (!PHONE_REGEX.test(form.phone.trim())) {
      errs.phone = 'Please enter a valid 8–16 digit phone number';
    }
    if (!form.line1.trim() || form.line1.trim().length < 4) {
      errs.line1 = 'Street address is required';
    }
    if (!form.city.trim() || form.city.trim().length < 2) {
      errs.city = 'City is required';
    }
    if (!form.state.trim() || form.state.trim().length < 2) {
      errs.state = 'State is required';
    }
    if (!PINCODE_REGEX.test(form.postalCode.trim())) {
      errs.postalCode = 'Enter a valid 6-digit pincode';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setLocalCouponErr('');
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    try {
      const updated = await applyCoupon(couponInput.trim(), form.email.trim());
      toast.success(`Coupon "${updated.couponCode}" applied`);
      setCouponInput('');
    } catch (err) {
      setLocalCouponErr(err.message);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validateClientForm()) {
      setSubmitError('Please review the highlighted address and contact fields.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        recipientName: form.name.trim(),
        line1: form.line1.trim(),
        line2: form.line2.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        postalCode: form.postalCode.trim(),
        deliveryInstructions: form.deliveryInstructions.trim(),
        saveAddress: Boolean(user && form.saveAddress),
        couponCode: couponCode || null,
        idempotencyKey: idempotencyKeyRef.current,
        items: items.map((i) => ({
          productId: i.productId,
          variantSku: i.variantSku,
          quantity: i.quantity,
        })),
      };

      const res = await prepareCheckout(payload);
      const order = res.data.order;
      setPreparedOrder(order);
      await clearCart();
      if (user) {
        await refreshUser().catch(() => null);
      }
      toast.success(
        res.data.isDuplicate
          ? `Order ${order.orderNumber} already prepared`
          : `Order ${order.orderNumber} prepared & stock reserved`
      );
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReleaseAndEditCart = async () => {
    if (!preparedOrder) return;
    setReleasing(true);
    try {
      await abandonCheckout(preparedOrder._id, {
        email: preparedOrder.customerSnapshot?.email,
      });
      await restoreItemsToCart(
        preparedOrder.items || [],
        preparedOrder.discount?.code || null
      );
      idempotencyKeyRef.current = createIdempotencyKey();
      setPreparedOrder(null);
      toast.success('Reservation released and items restored to cart');
      navigate('/cart');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setReleasing(false);
    }
  };

  // Prepared / Payment-Ready View
  if (preparedOrder) {
    return (
      <div className="min-h-screen bg-warm-ivory py-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="rounded-2xl border border-soft-sand bg-white p-6 sm:p-10 shadow-sm space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-soft-sand pb-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.26em] text-muted-mocha">
                    Order Prepared · Pending Payment
                  </p>
                  <h1 className="font-display text-3xl text-deep-chocolate mt-1">
                    Order #{preparedOrder.orderNumber}
                  </h1>
                  <p className="text-xs text-muted-mocha mt-1">
                    {preparedOrder.isGuestOrder
                      ? `Guest checkout for ${preparedOrder.customerSnapshot?.email}`
                      : `Account checkout for ${preparedOrder.customerSnapshot?.email}`}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 flex items-center gap-2">
                <Clock size={14} />
                <span>
                  Stock reserved for <strong>{formattedCountdown}</strong>
                </span>
              </div>
            </div>

            {/* Payment Instructions */}
            <div className="rounded-xl border border-champagne-beige/60 bg-soft-sand/30 p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-medium text-deep-chocolate">
                <Lock size={14} /> Next Step: Payment Integration Ready
              </div>
              <p className="text-sm text-warm-charcoal/85 leading-relaxed">
                All items, variants, stock availability, and totals have been
                verified on the server and temporarily reserved for{' '}
                <strong>15 minutes</strong>. Permanent stock deduction and order
                confirmation will occur upon Razorpay payment verification.
              </p>
            </div>

            {/* Customer & Address Snapshot */}
            <div className="grid sm:grid-cols-2 gap-5 text-sm">
              <div className="rounded-xl border border-soft-sand p-4">
                <p className="text-xs uppercase tracking-widest text-muted-mocha mb-2">
                  Delivery Address
                </p>
                <p className="font-medium text-deep-chocolate">
                  {preparedOrder.deliveryAddressSnapshot?.recipientName}
                </p>
                <p className="text-xs text-muted-mocha mt-1 leading-relaxed">
                  {preparedOrder.deliveryAddressSnapshot?.line1}
                  {preparedOrder.deliveryAddressSnapshot?.line2
                    ? `, ${preparedOrder.deliveryAddressSnapshot.line2}`
                    : ''}
                  <br />
                  {preparedOrder.deliveryAddressSnapshot?.city},{' '}
                  {preparedOrder.deliveryAddressSnapshot?.state} –{' '}
                  {preparedOrder.deliveryAddressSnapshot?.postalCode}
                </p>
                <p className="text-xs text-muted-mocha mt-1">
                  Phone: {preparedOrder.deliveryAddressSnapshot?.phone}
                </p>
                {preparedOrder.deliveryInstructions && (
                  <p className="text-xs text-deep-chocolate mt-2 italic">
                    Note: "{preparedOrder.deliveryInstructions}"
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-soft-sand p-4 space-y-2 text-sm">
                <p className="text-xs uppercase tracking-widest text-muted-mocha mb-2">
                  Payment Summary
                </p>
                <div className="flex justify-between text-muted-mocha">
                  <span>Subtotal</span>
                  <span>{formatPrice(preparedOrder.subtotal)}</span>
                </div>
                {preparedOrder.discount?.amount > 0 && (
                  <div className="flex justify-between text-emerald-800">
                    <span>Discount ({preparedOrder.discount.code})</span>
                    <span>-{formatPrice(preparedOrder.discount.amount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted-mocha">
                  <span>Shipping</span>
                  <span>
                    {preparedOrder.shippingAmount === 0
                      ? 'Free'
                      : formatPrice(preparedOrder.shippingAmount)}
                  </span>
                </div>
                <div className="border-t border-soft-sand pt-2 flex justify-between font-semibold text-deep-chocolate text-base">
                  <span>Total Payable</span>
                  <span>{formatPrice(preparedOrder.totalAmount)}</span>
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-widest text-muted-mocha">
                Reserved Items
              </p>
              {(preparedOrder.items || []).map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-4 rounded-xl border border-soft-sand p-3"
                >
                  <div className="flex items-center gap-3">
                    <SafeImage
                      src={item.imageUrl || FALLBACK_IMAGE_URL}
                      alt={item.productName}
                      className="h-14 w-11 rounded-lg object-cover border border-soft-sand"
                    />
                    <div>
                      <p className="text-sm font-medium text-deep-chocolate">
                        {item.productName}
                      </p>
                      <p className="text-xs text-muted-mocha">
                        {item.variantDetails?.size} ·{' '}
                        {item.variantDetails?.colourName} · Qty {item.quantity}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-deep-chocolate">
                    {formatPrice(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-soft-sand">
              <Btn
                type="button"
                variant="secondary"
                onClick={handleReleaseAndEditCart}
                disabled={releasing}
              >
                {releasing ? 'Releasing…' : 'Cancel & Edit Cart'}
              </Btn>

              <div className="flex flex-wrap gap-3">
                {user && (
                  <Link to="/account">
                    <Btn variant="champagne">View My Orders</Btn>
                  </Link>
                )}
                <Link to="/shop">
                  <Btn>Continue Shopping</Btn>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (count === 0 && items.length === 0) {
    return (
      <div className="min-h-screen bg-warm-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20">
          <EmptyState
            title="Your cart is empty"
            description="Add pieces from our collection before checking out."
            action={<Btn onClick={() => navigate('/shop')}>Explore Shop</Btn>}
          />
        </div>
      </div>
    );
  }

  const inputCls = (field) =>
    `w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-deep-chocolate outline-none transition-colors ${
      fieldErrors[field]
        ? 'border-red-400 focus:border-red-500'
        : 'border-soft-sand focus:border-champagne-beige'
    }`;

  return (
    <div className="min-h-screen bg-warm-ivory">
      <div className="border-b border-soft-sand bg-soft-sand/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-muted-mocha">
              Secure Checkout
            </p>
            <h1 className="font-display text-3xl sm:text-4xl text-deep-chocolate mt-1">
              Shipping & Order Review
            </h1>
          </div>

          {!user ? (
            <p className="text-xs text-muted-mocha">
              Checking out as Guest ·{' '}
              <Link
                to="/login"
                state={{ from: '/checkout' }}
                className="text-deep-chocolate underline font-medium"
              >
                Sign in for saved addresses
              </Link>
            </p>
          ) : (
            <p className="text-xs text-muted-mocha">
              Signed in as{' '}
              <span className="font-medium text-deep-chocolate">
                {user.name}
              </span>
            </p>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        {submitError && (
          <div className="mb-6">
            <ErrorMessage message={submitError} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-10">
          {/* Left Column: Customer & Address Form */}
          <div className="lg:col-span-7 space-y-6">
            {/* Saved Address Picker */}
            {user?.addresses?.length > 0 && (
              <div className="rounded-2xl border border-soft-sand bg-white p-6">
                <p className="text-xs uppercase tracking-widest text-muted-mocha mb-3">
                  Saved Addresses
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  {user.addresses.map((addr) => {
                    const selected = selectedAddressId === addr._id;
                    return (
                      <button
                        key={addr._id}
                        type="button"
                        onClick={() => handleSelectSavedAddress(addr)}
                        className={`text-left rounded-xl border p-3.5 text-xs transition-colors ${
                          selected
                            ? 'border-deep-chocolate bg-soft-sand/30'
                            : 'border-soft-sand hover:border-champagne-beige'
                        }`}
                      >
                        <p className="font-medium text-deep-chocolate uppercase tracking-wider mb-1">
                          {addr.label || 'Home'}
                        </p>
                        <p className="text-deep-chocolate">
                          {addr.recipientName}
                        </p>
                        <p className="text-muted-mocha line-clamp-2 mt-0.5">
                          {addr.line1}, {addr.city} – {addr.postalCode}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Contact Information */}
            <div className="rounded-2xl border border-soft-sand bg-white p-6 space-y-4">
              <h2 className="font-display text-xl text-deep-chocolate">
                Contact Information
              </h2>

              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="Your full name"
                  className={inputCls('name')}
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.name}</p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, email: e.target.value }))
                    }
                    placeholder="you@example.com"
                    className={inputCls('email')}
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-red-700">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, phone: e.target.value }))
                    }
                    placeholder="+91 98765 43210"
                    className={inputCls('phone')}
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1 text-xs text-red-700">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="rounded-2xl border border-soft-sand bg-white p-6 space-y-4">
              <h2 className="font-display text-xl text-deep-chocolate">
                Delivery Address
              </h2>

              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                  Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={form.line1}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, line1: e.target.value }))
                  }
                  placeholder="House / Flat no., Building, Street, Locality"
                  className={inputCls('line1')}
                />
                {fieldErrors.line1 && (
                  <p className="mt-1 text-xs text-red-700">
                    {fieldErrors.line1}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                  Landmark / Apartment (Optional)
                </label>
                <input
                  type="text"
                  value={form.line2}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, line2: e.target.value }))
                  }
                  placeholder="Near landmark or apartment block"
                  className={inputCls('line2')}
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, city: e.target.value }))
                    }
                    placeholder="Bengaluru"
                    className={inputCls('city')}
                  />
                  {fieldErrors.city && (
                    <p className="mt-1 text-xs text-red-700">
                      {fieldErrors.city}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.state}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, state: e.target.value }))
                    }
                    placeholder="Karnataka"
                    className={inputCls('state')}
                  />
                  {fieldErrors.state && (
                    <p className="mt-1 text-xs text-red-700">
                      {fieldErrors.state}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                    Pincode *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={form.postalCode}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, postalCode: e.target.value }))
                    }
                    placeholder="560001"
                    className={inputCls('postalCode')}
                  />
                  {fieldErrors.postalCode && (
                    <p className="mt-1 text-xs text-red-700">
                      {fieldErrors.postalCode}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                  Delivery Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={form.deliveryInstructions}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      deliveryInstructions: e.target.value,
                    }))
                  }
                  placeholder="Call on arrival, leave with security, etc."
                  className={inputCls('deliveryInstructions')}
                />
              </div>

              {user && (
                <label className="inline-flex items-center gap-2 text-xs text-deep-chocolate cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.saveAddress}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, saveAddress: e.target.checked }))
                    }
                    className="accent-deep-chocolate"
                  />
                  Save this address to my account
                </label>
              )}
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-soft-sand bg-soft-sand/35 p-6 sticky top-24 space-y-5">
              <h2 className="font-display text-xl text-deep-chocolate">
                Order Summary ({count} {count === 1 ? 'item' : 'items'})
              </h2>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 border border-soft-sand"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SafeImage
                        src={item.image || FALLBACK_IMAGE_URL}
                        alt={item.name}
                        className="h-14 w-11 rounded-lg object-cover flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-deep-chocolate truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-muted-mocha">
                          {item.size} · {item.colourName} · Qty {item.quantity}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs font-semibold text-deep-chocolate whitespace-nowrap">
                      {formatPrice(item.lineTotal)}
                    </p>
                  </div>
                ))}
              </div>

              {/* Coupon */}
              <div className="border-t border-soft-sand pt-4">
                {couponCode ? (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50/80 px-3.5 py-2 text-xs text-emerald-900">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Tag size={13} /> {couponCode} (-
                      {formatPrice(discountAmount)})
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-emerald-800 hover:text-deep-chocolate"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) =>
                        setCouponInput(e.target.value.toUpperCase())
                      }
                      placeholder="Have a coupon? (e.g., LAAVIYA10)"
                      className="flex-1 rounded-xl border border-soft-sand bg-white px-3.5 py-2 text-xs uppercase outline-none focus:border-champagne-beige"
                    />
                    <Btn
                      type="button"
                      variant="secondary"
                      onClick={handleApplyCoupon}
                      disabled={applyingCoupon}
                      className="px-4 py-2"
                    >
                      {applyingCoupon ? '…' : 'Apply'}
                    </Btn>
                  </div>
                )}
                {(localCouponErr || couponError) && (
                  <p className="mt-1.5 text-xs text-red-700">
                    {localCouponErr || couponError}
                  </p>
                )}
              </div>

              {/* Totals */}
              <div className="border-t border-soft-sand pt-4 space-y-2.5 text-sm">
                <div className="flex justify-between text-muted-mocha">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-800">
                    <span>Coupon Discount</span>
                    <span>-{formatPrice(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted-mocha">
                  <span>Shipping</span>
                  <span>
                    {shippingAmount === 0 ? 'Free' : formatPrice(shippingAmount)}
                  </span>
                </div>
                <div className="border-t border-soft-sand pt-3 flex justify-between font-semibold text-deep-chocolate text-base">
                  <span>Total Payable</span>
                  <span>{formatPrice(totalAmount)}</span>
                </div>
              </div>

              <Btn type="submit" disabled={submitting} className="w-full">
                {submitting
                  ? 'Preparing Order…'
                  : 'Prepare Order & Continue to Payment'}
              </Btn>

              <div className="space-y-1.5 text-[11px] text-muted-mocha pt-1">
                <p className="flex items-center gap-2">
                  <ShieldCheck size={13} /> Prices & stock verified by server
                  before order creation
                </p>
                <p className="flex items-center gap-2">
                  <Truck size={13} /> Free shipping on orders ₹2,000 and above
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CheckoutPage;

