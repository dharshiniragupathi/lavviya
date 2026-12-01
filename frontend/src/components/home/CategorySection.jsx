import { Link } from 'react-router-dom';
import { SIGNATURE_CATEGORIES } from '../../utils/constants';

export const CategorySection = () => (
  <section className="py-20 bg-warm-ivory">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-10 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-mocha mb-2">Our Collections</p>
        <h2 className="font-display text-3xl sm:text-4xl text-deep-chocolate">Shop by Category</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {SIGNATURE_CATEGORIES.map((cat, index) => (
          <Link
            key={cat.id}
            to={`/shop?category=${cat.slug}`}
            className="group relative overflow-hidden rounded-2xl aspect-[3/4] block"
          >
            <img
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
              <h3 className="font-display text-2xl text-warm-ivory">{cat.title}</h3>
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
