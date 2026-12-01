import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Btn, EmptyState } from '../components/ui';
import { useCart } from '../context/CartContext';

const formatPrice = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const CartPage = () => {
  const { items, updateQty, removeItem, subtotal, count } = useCart();
  const navigate = useNavigate();

  if (count === 0) {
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

  const shipping = subtotal >= 2000 ? 0 : 150;
  const total = subtotal + shipping;

  return (
    <div className="min-h-screen bg-warm-ivory">
      <div className="border-b border-soft-sand">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="font-display text-3xl sm:text-4xl text-deep-chocolate">Your Cart</h1>
          <p className="mt-1 text-sm text-muted-mocha">{count} {count === 1 ? 'item' : 'items'}</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid lg:grid-cols-3 gap-10">
          {/* Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map(item => (
              <div key={item.key} className="flex gap-5 bg-white rounded-2xl p-5 border border-soft-sand">
                <Link to={`/products/${item.slug}`} className="flex-shrink-0">
                  <img
                    src={item.image || 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=200&q=70'}
                    alt={item.name}
                    className="w-20 h-28 sm:w-24 sm:h-32 object-cover rounded-xl"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/products/${item.slug}`} className="font-medium text-deep-chocolate hover:text-muted-mocha transition-colors line-clamp-2 text-sm">
                    {item.name}
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-mocha">
                    <span>Size: {item.size}</span>
                    <span>Colour: {item.colourName}</span>
                  </div>
                  <p className="mt-2 font-semibold text-deep-chocolate text-sm">{formatPrice(item.price)}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center border border-soft-sand rounded-full">
                      <button onClick={() => updateQty(item.key, item.quantity - 1)} className="w-8 h-8 flex items-center justify-center text-muted-mocha hover:text-deep-chocolate">
                        <Minus size={12} />
                      </button>
                      <span className="w-7 text-center text-xs font-medium text-deep-chocolate">{item.quantity}</span>
                      <button onClick={() => updateQty(item.key, item.quantity + 1)} className="w-8 h-8 flex items-center justify-center text-muted-mocha hover:text-deep-chocolate">
                        <Plus size={12} />
                      </button>
                    </div>
                    <button onClick={() => removeItem(item.key)} className="text-muted-mocha/60 hover:text-muted-mocha transition-colors">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div>
            <div className="bg-soft-sand/40 rounded-2xl p-6 border border-soft-sand sticky top-24">
              <h2 className="font-display text-xl text-deep-chocolate mb-5">Order Summary</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-muted-mocha">
                  <span>Subtotal ({count} items)</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-muted-mocha">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
                </div>
                {shipping > 0 && (
                  <p className="text-xs text-muted-mocha/70">
                    Add {formatPrice(2000 - subtotal)} more for free shipping
                  </p>
                )}
                <div className="border-t border-soft-sand pt-3 flex justify-between font-semibold text-deep-chocolate">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>
              <Btn className="w-full mt-6" onClick={() => navigate('/checkout')}>
                Proceed to Checkout
              </Btn>
              <Link to="/shop" className="block mt-3 text-center text-xs text-muted-mocha hover:text-deep-chocolate transition-colors">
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
