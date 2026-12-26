import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import heroSlide1 from '../../assets/hero-banner.jpg';
import heroSlide2 from '../../assets/hero-banner-2.jpg';
import heroSlide3 from '../../assets/hero-banner-3.jpg';
import heroSlide4 from '../../assets/hero-banner-4.jpg';
import heroSlide5 from '../../assets/hero-banner-5.jpg';

const HERO_SLIDES = [
  {
    src: heroSlide1,
    alt: 'LAAVIYA Autumn-Winter Collection — Mustard Block Print Kurti',
    positionClass: 'object-[center_45%]',
  },
  {
    src: heroSlide2,
    alt: 'LAAVIYA Autumn-Winter Collection — Crimson Floral Kurti',
    positionClass: 'object-[center_45%]',
  },
  {
    src: heroSlide3,
    alt: 'LAAVIYA Autumn-Winter Collection — Plum Paisley Kurti',
    positionClass: 'object-[center_55%]',
  },
  {
    src: heroSlide4,
    alt: 'LAAVIYA Autumn-Winter Collection — Sage Floral Kurti',
    positionClass: 'object-[center_55%]',
  },
  {
    src: heroSlide5,
    alt: 'LAAVIYA Autumn-Winter Collection — Indigo Block Print Kurti',
    positionClass: 'object-[center_55%]',
  },
];

const SLIDE_INTERVAL_MS = 5000;

export const HeroBanner = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const touchStartX = useRef(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    const onChange = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', onChange);
    return () => mediaQuery.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || HERO_SLIDES.length <= 1) return undefined;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, SLIDE_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [prefersReducedMotion, activeIndex]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const deltaX = endX - touchStartX.current;
    touchStartX.current = null;

    if (Math.abs(deltaX) < 40) return;
    if (deltaX < 0) {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    } else {
      setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
    }
  };

  return (
    <section
      className="relative bg-warm-ivory border-b border-soft-sand overflow-hidden"
      aria-roledescription="carousel"
      aria-label="Hero showcase"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Stationary editorial copy */}
          <div className="lg:col-span-6 order-2 lg:order-1">
            <p className="text-xs uppercase tracking-[0.36em] text-muted-mocha mb-5 animate-fade-in">
              New Collection · Autumn–Winter 2026
            </p>
            <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl text-deep-chocolate leading-tight animate-slide-up">
              Elegance in<br />
              <em className="text-muted-mocha not-italic">Every Thread</em>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-warm-charcoal/80 leading-relaxed max-w-lg animate-fade-in">
              Discover thoughtfully curated styles that celebrate timeless elegance
              and modern femininity.
            </p>
            <div className="mt-9 flex flex-wrap gap-4 animate-fade-in">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 bg-deep-chocolate text-warm-ivory px-8 py-3.5 rounded-full text-xs font-semibold uppercase tracking-[0.22em] hover:bg-muted-mocha transition-colors"
              >
                Explore Collection
              </Link>
              <Link
                to="/shop?featured=true"
                className="inline-flex items-center gap-2 border border-deep-chocolate text-deep-chocolate px-8 py-3.5 rounded-full text-xs font-semibold uppercase tracking-[0.22em] hover:bg-deep-chocolate hover:text-warm-ivory transition-colors"
              >
                Shop Now
              </Link>
            </div>
          </div>

          {/* Portrait-proportioned outfit slideshow */}
          <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col items-center">
            <div
              className="relative w-full max-w-md lg:max-w-lg aspect-[3/4] rounded-2xl overflow-hidden bg-soft-sand/40 shadow-lg"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {HERO_SLIDES.map((slide, index) => {
                const isActive = index === activeIndex;
                return (
                  <img
                    key={slide.src}
                    src={slide.src}
                    alt={slide.alt}
                    aria-hidden={!isActive}
                    fetchPriority={index === 0 ? 'high' : 'auto'}
                    decoding="async"
                    className={`absolute inset-0 w-full h-full object-cover ${slide.positionClass} ${
                      prefersReducedMotion ? '' : 'transition-opacity duration-1000 ease-in-out'
                    } ${isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                  />
                );
              })}

              {/* Subtle bottom gradient only for dot contrast */}
              <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/25 to-transparent pointer-events-none" />

              {/* Minimal navigation dots */}
              <div
                className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2.5"
                role="tablist"
                aria-label="Hero slide navigation"
              >
                {HERO_SLIDES.map((slide, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={slide.src}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Show slide ${index + 1} of ${HERO_SLIDES.length}`}
                      onClick={() => setActiveIndex(index)}
                      className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                        isActive
                          ? 'w-6 bg-warm-ivory'
                          : 'w-2 bg-warm-ivory/60 hover:bg-warm-ivory/90'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
