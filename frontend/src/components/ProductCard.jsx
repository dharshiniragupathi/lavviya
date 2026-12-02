import { Link } from 'react-router-dom';
import { SafeImage } from './ui';

const formatPrice = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const discountPct = (selling, original) =>
  original > selling ? Math.round(((original - selling) / original) * 100) : 0;

export const ProductCard = ({ product }) => {
  if (!product) return null;

  const { name, slug, sellingPrice, originalPrice, images, isNewArrival, totalStock } = product;
  const primaryImage = images?.find(i => i.isPrimary) || images?.[0];
  const secondaryImage = images?.[1];
  const discount = discountPct(sellingPrice, originalPrice);
  const inStock = Number(totalStock || 0) > 0;

  return (
    <Link
      to={`/products/${slug}`}
      className="group block relative"
      aria-label={`View ${name}`}
    >
      {/* Image */}
      <div className="relative overflow-hidden rounded-2xl bg-soft-sand/40 aspect-[3/4]">
        {primaryImage?.url ? (
          <SafeImage
            src={primaryImage.thumbnailUrl || primaryImage.url}
            alt={primaryImage.alt || name}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-muted-mocha/40 text-xs tracking-widest uppercase">No image</span>
          </div>
        )}

        {/* Hover second image */}
        {secondaryImage?.url && (
          <SafeImage
            src={secondaryImage.thumbnailUrl || secondaryImage.url}
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          />
        )}

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {isNewArrival && (
            <span className="bg-deep-chocolate text-warm-ivory text-[10px] uppercase tracking-[0.18em] px-2.5 py-1 rounded-full">
              New
            </span>
          )}
          {discount > 0 && (
            <span className="bg-muted-mocha text-warm-ivory text-[10px] uppercase tracking-[0.12em] px-2.5 py-1 rounded-full">
              {discount}% off
            </span>
          )}
        </div>

        {!inStock && (
          <div className="absolute inset-0 bg-warm-ivory/50 flex items-center justify-center rounded-2xl">
            <span className="text-xs uppercase tracking-widest text-muted-mocha bg-warm-ivory/90 px-4 py-1.5 rounded-full">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="mt-3 px-0.5">
        <p className="text-sm font-medium text-deep-chocolate line-clamp-1 group-hover:text-muted-mocha transition-colors">
          {name}
        </p>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-sm font-semibold text-deep-chocolate">
            {formatPrice(sellingPrice)}
          </span>
          {discount > 0 && (
            <span className="text-xs text-muted-mocha/60 line-through">
              {formatPrice(originalPrice)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};
