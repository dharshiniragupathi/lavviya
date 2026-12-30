import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '../../hooks/useProducts';
import { CONTACT_INFO } from '../../utils/constants';
import { SafeImage } from '../ui';

const PREFERRED_SLUGS = [
  'blue-cotton',
  'red-lenin',
  'olive-dreams',
  'marigold-charm',
  'lavender-mist',
  'grey-lenin',
];

export const InstagramSection = () => {
  const { data, loading } = useProducts({ limit: 24 });
  const products = data?.products;

  const galleryItems = useMemo(() => {
    const withImages = (products || []).filter((product) => {
      const img =
        product.images?.find((item) => item.isPrimary) || product.images?.[0];
      return Boolean(img?.previewUrl || img?.thumbnailUrl || img?.url);
    });

    if (withImages.length === 0) return [];

    const bySlug = new Map(withImages.map((p) => [p.slug, p]));
    const picked = [];
    const seenIds = new Set();
    const seenColours = new Set();

    const addProduct = (product) => {
      if (!product || seenIds.has(product._id)) return;
      const primary =
        product.images?.find((item) => item.isPrimary) || product.images?.[0];
      const src =
        primary?.thumbnailUrl || primary?.previewUrl || primary?.url || '';
      if (!src) return;

      seenIds.add(product._id);
      (product.colours || []).forEach((c) => {
        if (c?.name) seenColours.add(c.name.trim().toLowerCase());
      });

      picked.push({
        id: product._id,
        slug: product.slug,
        name: product.name,
        colourLabel: product.colours?.[0]?.name || '',
        src,
      });
    };

    // Prefer our curated mix of distinct colours first
    for (const slug of PREFERRED_SLUGS) {
      if (picked.length >= 6) break;
      addProduct(bySlug.get(slug));
    }

    // Fill remaining slots with products featuring distinct colours
    for (const product of withImages) {
      if (picked.length >= 6) break;
      if (seenIds.has(product._id)) continue;
      const hasNewColour = (product.colours || []).some(
        (c) => c?.name && !seenColours.has(c.name.trim().toLowerCase())
      );
      if (hasNewColour) addProduct(product);
    }

    // Top up to 6 if fewer than 6 unique colour sets exist
    for (const product of withImages) {
      if (picked.length >= 6) break;
      addProduct(product);
    }

    return picked;
  }, [products]);

  if (!loading && galleryItems.length === 0) {
    return null;
  }

  return (
    <section className="py-20 bg-soft-sand/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-mocha mb-2">
            Follow Along
          </p>
          <h2 className="font-display text-3xl text-deep-chocolate">
            @laaviya on Instagram
          </h2>
          <a
            href={CONTACT_INFO.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-2 text-xs text-muted-mocha hover:text-deep-chocolate transition-colors"
          >
            Follow us for style inspiration ↗
          </a>
        </div>

        <div className="grid grid-cols-3 md:grid-cols-6 gap-2 sm:gap-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="rounded-xl aspect-square shimmer" />
              ))
            : galleryItems.map((item) => (
                <Link
                  key={item.id}
                  to={`/products/${item.slug}`}
                  title={
                    item.colourLabel
                      ? `${item.name} — ${item.colourLabel}`
                      : item.name
                  }
                  className="group relative overflow-hidden rounded-xl aspect-square block bg-soft-sand/40"
                >
                  <SafeImage
                    src={item.src}
                    alt={item.name}
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-110"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-deep-chocolate/0 group-hover:bg-deep-chocolate/35 transition-colors duration-300 flex items-end p-2.5">
                    <span className="text-[10px] font-medium text-warm-ivory opacity-0 group-hover:opacity-100 transition-opacity line-clamp-1">
                      {item.name}
                    </span>
                  </div>
                </Link>
              ))}
        </div>
      </div>
    </section>
  );
};
