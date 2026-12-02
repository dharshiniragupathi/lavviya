import { Link } from 'react-router-dom';
import { useCategories } from '../../hooks/useCategories';
import { SIGNATURE_CATEGORIES } from '../../utils/constants';
import { FALLBACK_IMAGE_URL, SafeImage } from '../ui';

const FALLBACK_BY_SLUG = new Map(
  SIGNATURE_CATEGORIES.map((cat) => [cat.slug, cat])
);

export const CategorySection = () => {
  const { categories } = useCategories();

  const items =
    categories.length > 0
      ? categories.map((cat) => {
          const fallback = FALLBACK_BY_SLUG.get(cat.slug);
          return {
            id: cat._id || cat.slug,
            slug: cat.slug,
            title: cat.name,
            subtitle: fallback?.subtitle || 'Curated Collection',
            description:
              cat.description ||
              fallback?.description ||
              `Explore our ${cat.name} collection crafted in natural fabrics.`,
            image:
              cat.image?.previewUrl ||
              cat.image?.url ||
              fallback?.image ||
              FALLBACK_IMAGE_URL ||
              'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80',
          };
        })
      : SIGNATURE_CATEGORIES;

  return (
    <section className="py-20 bg-warm-ivory">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-mocha mb-2">
            Our Collections
          </p>
          <h2 className="font-display text-3xl sm:text-4xl text-deep-chocolate">
            Shop by Category
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((cat, index) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="group relative overflow-hidden rounded-2xl aspect-[3/4] block"
            >
              <SafeImage
                src={cat.image}
                alt={cat.title}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                loading={index === 0 ? 'eager' : 'lazy'}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-deep-chocolate/85 via-deep-chocolate/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <p className="text-[10px] uppercase tracking-[0.26em] text-champagne-beige mb-1">
                  {cat.subtitle}
                </p>
                <h3 className="font-display text-2xl text-warm-ivory">
                  {cat.title}
                </h3>
                <p className="mt-2 text-xs text-warm-ivory/70 leading-relaxed line-clamp-2">
                  {cat.description}
                </p>
                <span className="inline-block mt-4 text-[10px] uppercase tracking-[0.24em] text-champagne-beige border-b border-champagne-beige/50 pb-0.5 group-hover:border-champagne-beige transition-colors">
                  Shop {cat.title} →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};
