import { ChevronLeft, ChevronRight, Minus, Plus, Shield, Truck, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { trackViewContent } from '../utils/metaPixel';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';
import { Btn, ErrorMessage, SafeImage } from '../components/ui';
import { useCart } from '../context/CartContext';
import { useProduct } from '../hooks/useProduct';
import { useProducts } from '../hooks/useProducts';

const formatPrice = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const SizeGuideModal = ({ onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
    <div className="absolute inset-0 bg-deep-chocolate/40 backdrop-blur-sm" onClick={onClose} />
    <div className="relative bg-warm-ivory rounded-2xl shadow-2xl p-8 max-w-md w-full">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-display text-xl text-deep-chocolate">Size Guide</h3>
        <button onClick={onClose}><X size={18} className="text-muted-mocha" /></button>
      </div>
      <table className="w-full text-xs text-muted-mocha">
        <thead>
          <tr className="border-b border-soft-sand">
            {['Size', 'Bust (cm)', 'Waist (cm)', 'Hip (cm)'].map(h => (
              <th key={h} className="py-2 text-left font-medium text-deep-chocolate">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-soft-sand/60">
          {[
            ['XS', '78–82', '62–66', '86–90'],
            ['S', '82–86', '66–70', '90–94'],
            ['M', '86–90', '70–74', '94–98'],
            ['L', '90–94', '74–78', '98–102'],
            ['XL', '94–98', '78–82', '102–106'],
            ['XXL', '98–102', '82–86', '106–110'],
          ].map(row => (
            <tr key={row[0]}>
              {row.map((cell, i) => (
                <td key={i} className={`py-2 ${i === 0 ? 'font-medium text-deep-chocolate' : ''}`}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-xs text-muted-mocha/70">
        Measurements are approximate. For best results, measure over light clothing.
      </p>
    </div>
  </div>
);

const ProductDetailPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { product, loading, error } = useProduct(slug);
  const { addItem } = useCart();
  const trackedProductId = useRef(null);

  useEffect(() => {
    if (product?._id && trackedProductId.current !== product._id) {
      trackedProductId.current = product._id;
      trackViewContent(product);
    }
  }, [product]);

  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColour, setSelectedColour] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  useEffect(() => {
    setSelectedSize(null);
    setSelectedColour(null);
    setQuantity(1);
    setActiveImageIndex(0);
    setShowSizeGuide(false);
  }, [slug]);

  const selectedVariant = useMemo(() => {
    if (!product?.variants || !selectedSize || !selectedColour) return null;
    return product.variants.find(
      v => v.size === selectedSize &&
        v.colour?.name?.toLowerCase() === selectedColour.toLowerCase() &&
        v.isActive !== false
    ) || null;
  }, [product, selectedSize, selectedColour]);

  const isVariantAvailable = useCallback((size, colourName) => {
    return product?.variants?.some(
      v => v.size === size &&
        v.colour?.name?.toLowerCase() === colourName.toLowerCase() &&
        v.isActive !== false &&
        v.stockQuantity > 0
    ) || false;
  }, [product]);

  const isSizeAvailable = useCallback((size) => {
    return product?.variants?.some(
      v => v.size === size && v.isActive !== false && v.stockQuantity > 0
    ) || false;
  }, [product]);

  const handleAddToCart = () => {
    if (!selectedVariant) return;
    addItem(product, selectedVariant, quantity);
  };

  const handleBuyNow = () => {
    if (!selectedVariant) return;
    addItem(product, selectedVariant, quantity);
    navigate('/cart');
  };

  const images = product?.images || [];
  const discount = product
    ? Math.round(((product.originalPrice - product.sellingPrice) / product.originalPrice) * 100)
    : 0;

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-2 gap-12">
          <div className="aspect-[3/4] rounded-2xl shimmer" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 rounded shimmer" />
            <div className="h-6 w-1/2 rounded shimmer" />
            <div className="h-32 rounded shimmer" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 text-center">
        <ErrorMessage message={error || 'Product not found'} />
        <div className="mt-6"><Btn onClick={() => navigate('/shop')}>Back to Shop</Btn></div>
      </div>
    );
  }

  return (
    <div className="bg-warm-ivory min-h-screen">
      {/* Breadcrumb */}
      <div className="border-b border-soft-sand">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center gap-2 text-xs text-muted-mocha">
            <Link to="/" className="hover:text-deep-chocolate">Home</Link>
            <span>/</span>
            <Link to="/shop" className="hover:text-deep-chocolate">Shop</Link>
            {product.category && (
              <>
                <span>/</span>
                <Link
                  to={`/shop?category=${product.category.slug}`}
                  className="hover:text-deep-chocolate capitalize"
                >
                  {product.category.name}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="text-deep-chocolate line-clamp-1">{product.name}</span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid md:grid-cols-2 gap-10 lg:gap-16">
          {/* Image Gallery */}
          <div className="flex flex-col-reverse md:flex-row gap-4">
            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-y-auto scrollbar-hide">
                {images.map((img, i) => (
                  <button
                    key={img._id || i}
                    onClick={() => setActiveImageIndex(i)}
                    className={`flex-shrink-0 w-16 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                      activeImageIndex === i ? 'border-deep-chocolate' : 'border-transparent'
                    }`}
                  >
                    <SafeImage
                      src={img.thumbnailUrl || img.url}
                      alt={img.alt || product.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Main image */}
            <div className="relative flex-1 aspect-[3/4] rounded-2xl overflow-hidden bg-soft-sand/40">
              {images[activeImageIndex]?.url ? (
                <SafeImage
                  src={images[activeImageIndex].previewUrl || images[activeImageIndex].url}
                  alt={images[activeImageIndex].alt || product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-mocha/40 text-sm">
                  No image available
                </div>
              )}
              {/* Nav arrows */}
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setActiveImageIndex(i => Math.max(0, i - 1))}
                    disabled={activeImageIndex === 0}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-warm-ivory/80 flex items-center justify-center disabled:opacity-30 hover:bg-warm-ivory transition-colors"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() => setActiveImageIndex(i => Math.min(images.length - 1, i + 1))}
                    disabled={activeImageIndex === images.length - 1}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-warm-ivory/80 flex items-center justify-center disabled:opacity-30 hover:bg-warm-ivory transition-colors"
                  >
                    <ChevronRight size={16} />
                  </button>
                </>
              )}
              {product.isNewArrival && (
                <span className="absolute top-4 left-4 bg-deep-chocolate text-warm-ivory text-[10px] uppercase tracking-[0.18em] px-3 py-1 rounded-full">
                  New Arrival
                </span>
              )}
            </div>
          </div>

          {/* Product Info */}
          <div>
            {product.category && (
              <Link
                to={`/shop?category=${product.category.slug}`}
                className="text-xs uppercase tracking-[0.24em] text-muted-mocha hover:text-deep-chocolate transition-colors"
              >
                {product.category.name}
              </Link>
            )}
            <h1 className="font-display text-2xl sm:text-3xl text-deep-chocolate mt-2 leading-snug">
              {product.name}
            </h1>
            <p className="text-xs text-muted-mocha/60 mt-1">SKU: {product.sku}</p>

            {/* Price */}
            <div className="flex items-baseline gap-3 mt-5">
              <span className="font-display text-2xl text-deep-chocolate">
                {formatPrice(product.sellingPrice)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-sm text-muted-mocha/60 line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                  <span className="text-xs bg-muted-mocha/10 text-muted-mocha px-2 py-0.5 rounded-full">
                    {discount}% off
                  </span>
                </>
              )}
            </div>

            {/* Stock status */}
            <p className={`mt-2 text-xs font-medium ${product.inStock ? 'text-green-700' : 'text-muted-mocha'}`}>
              {product.inStock ? '✓ In Stock' : '✗ Sold Out'}
            </p>

            <div className="w-16 h-px bg-soft-sand my-6" />

            {/* Description */}
            <p className="text-sm leading-relaxed text-warm-charcoal/80">{product.description}</p>

            <div className="w-16 h-px bg-soft-sand my-6" />

            {/* Colour selection */}
            {product.colours?.length > 0 && (
              <div className="mb-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs uppercase tracking-[0.2em] text-deep-chocolate font-medium">
                    Colour: {selectedColour && <span className="text-muted-mocha capitalize">{selectedColour}</span>}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.colours.map(colour => {
                    const hasStock = product.variants?.some(
                      v => v.colour?.name?.toLowerCase() === colour.name?.toLowerCase() && v.stockQuantity > 0
                    );
                    const active = selectedColour?.toLowerCase() === colour.name?.toLowerCase();
                    return (
                      <button
                        key={colour.name}
                        title={colour.name}
                        disabled={!hasStock}
                        onClick={() => { setSelectedColour(colour.name); setSelectedSize(null); }}
                        className={`w-8 h-8 rounded-full border-2 transition-all ${
                          active ? 'border-deep-chocolate scale-110' : 'border-soft-sand hover:border-muted-mocha'
                        } ${!hasStock ? 'opacity-30 cursor-not-allowed' : ''}`}
                        style={{ backgroundColor: colour.hex || '#CDB295' }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size selection */}
            {product.sizes?.length > 0 && (
              <div className="mb-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs uppercase tracking-[0.2em] text-deep-chocolate font-medium">
                    Size: {selectedSize && <span className="text-muted-mocha">{selectedSize}</span>}
                  </span>
                  <button
                    onClick={() => setShowSizeGuide(true)}
                    className="text-xs text-muted-mocha underline hover:text-deep-chocolate"
                  >
                    Size Guide
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map(size => {
                    const available = selectedColour
                      ? isVariantAvailable(size, selectedColour)
                      : isSizeAvailable(size);
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        disabled={!available}
                        onClick={() => setSelectedSize(size)}
                        className={`px-4 py-2 rounded-full text-xs font-medium border transition-all ${
                          active
                            ? 'bg-deep-chocolate text-warm-ivory border-deep-chocolate'
                            : available
                              ? 'border-soft-sand text-muted-mocha hover:border-deep-chocolate hover:text-deep-chocolate'
                              : 'border-soft-sand text-muted-mocha/30 cursor-not-allowed line-through'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="mb-6">
              <span className="text-xs uppercase tracking-[0.2em] text-deep-chocolate font-medium block mb-3">
                Quantity
              </span>
              <div className="flex items-center gap-4">
                <div className="flex items-center border border-soft-sand rounded-full">
                  <button
                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                    className="w-10 h-10 flex items-center justify-center text-muted-mocha hover:text-deep-chocolate"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-8 text-center text-sm font-medium text-deep-chocolate">{quantity}</span>
                  <button
                    onClick={() =>
                      setQuantity((q) =>
                        Math.min(Math.min(10, selectedVariant?.stockQuantity || 10), q + 1)
                      )
                    }
                    className="w-10 h-10 flex items-center justify-center text-muted-mocha hover:text-deep-chocolate"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                {selectedVariant && (
                  <span className="text-xs text-muted-mocha">
                    {selectedVariant.stockQuantity} available
                  </span>
                )}
              </div>
            </div>

            {/* Variant prompt */}
            {(!selectedSize || !selectedColour) && product.variants?.length > 0 && (
              <p className="text-xs text-muted-mocha mb-4">
                Please select {!selectedColour ? 'a colour' : ''}{!selectedColour && !selectedSize ? ' and ' : ''}{!selectedSize ? 'a size' : ''} to continue.
              </p>
            )}

            {/* CTA */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Btn
                onClick={handleAddToCart}
                disabled={!selectedVariant || !product.inStock}
                className="flex-1"
              >
                Add to Cart
              </Btn>
              <Btn
                variant="champagne"
                onClick={handleBuyNow}
                disabled={!selectedVariant || !product.inStock}
                className="flex-1"
              >
                Buy Now
              </Btn>
            </div>

            {/* Trust badges */}
            <div className="mt-6 flex flex-wrap gap-5 text-xs text-muted-mocha">
              <div className="flex items-center gap-2">
                <Truck size={14} />
                <span>Free shipping above ₹2000</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield size={14} />
                <span>15-day hassle-free returns</span>
              </div>
            </div>

            {/* Fabric & care */}
            {(product.fabricDetails?.fabric || product.careInstructions?.length > 0) && (
              <div className="mt-8 border-t border-soft-sand pt-6 space-y-4">
                {product.fabricDetails?.fabric && (
                  <div>
                    <p className="text-xs uppercase tracking-widest text-deep-chocolate font-medium mb-2">Fabric</p>
                    <div className="grid grid-cols-2 gap-1 text-xs text-muted-mocha">
                      {Object.entries(product.fabricDetails)
                        .filter(([, v]) => v)
                        .map(([k, v]) => (
                          <div key={k}>
                            <span className="text-deep-chocolate/70 capitalize">{k}: </span>
                            {v}
                          </div>
                        ))}
                    </div>
                  </div>
                )}
                {product.careInstructions?.length > 0 && (
                  <div>
                    <p className="text-xs uppercase tracking-widest text-deep-chocolate font-medium mb-2">Care</p>
                    <ul className="space-y-1 text-xs text-muted-mocha">
                      {product.careInstructions.map((inst, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <span className="text-champagne-beige">◇</span> {inst}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Related Products */}
        {product.category && (
          <RelatedProducts categorySlug={product.category.slug} excludeSlug={slug} />
        )}
      </div>

      {showSizeGuide && <SizeGuideModal onClose={() => setShowSizeGuide(false)} />}
    </div>
  );
};

const RelatedProducts = ({ categorySlug, excludeSlug }) => {
  const { data, loading } = useProducts({ category: categorySlug, limit: 4 });
  const products = (data?.products || []).filter(p => p.slug !== excludeSlug).slice(0, 4);

  if (!loading && products.length === 0) return null;

  return (
    <section className="mt-20 pt-12 border-t border-soft-sand">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-mocha mb-2">From the same collection</p>
        <h2 className="font-display text-2xl sm:text-3xl text-deep-chocolate">You May Also Like</h2>
      </div>
      {loading ? (
        <ProductGridSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6">
          {products.map(p => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
    </section>
  );
};

export default ProductDetailPage;
