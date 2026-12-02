import { Link } from 'react-router-dom';
import { SafeImage } from '../ui';

export const HeroBanner = () => (
  <section className="relative min-h-[85vh] flex items-center overflow-hidden bg-deep-chocolate">
    {/* Background image with overlay */}
    <div className="absolute inset-0">
      <SafeImage
        src="https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=1600&q=80"
        alt=""
        className="w-full h-full object-cover opacity-40"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-deep-chocolate/90 via-deep-chocolate/60 to-transparent" />
    </div>

    <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24">
      <div className="max-w-2xl">
        <p className="text-xs uppercase tracking-[0.36em] text-champagne-beige mb-6 animate-fade-in">
          New Collection · Autumn–Winter 2026
        </p>
        <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl text-warm-ivory leading-tight animate-slide-up">
          Elegance in<br />
          <em className="text-champagne-beige not-italic">Every Thread</em>
        </h1>
        <p className="mt-6 text-base sm:text-lg text-warm-ivory/80 leading-relaxed max-w-lg animate-fade-in">
          Discover thoughtfully curated styles that celebrate timeless elegance
          and modern femininity.
        </p>
        <div className="mt-10 flex flex-wrap gap-4 animate-fade-in">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 bg-champagne-beige text-deep-chocolate px-8 py-3.5 rounded-full text-xs font-semibold uppercase tracking-[0.22em] hover:bg-warm-ivory transition-colors"
          >
            Explore Collection
          </Link>
          <Link
            to="/shop?featured=true"
            className="inline-flex items-center gap-2 border border-warm-ivory/50 text-warm-ivory px-8 py-3.5 rounded-full text-xs font-semibold uppercase tracking-[0.22em] hover:bg-warm-ivory/10 transition-colors"
          >
            Shop Now
          </Link>
        </div>
      </div>
    </div>

    {/* Scroll indicator */}
    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
      <span className="text-[10px] uppercase tracking-widest text-warm-ivory/50">Scroll</span>
      <div className="w-px h-10 bg-gradient-to-b from-warm-ivory/40 to-transparent" />
    </div>
  </section>
);
