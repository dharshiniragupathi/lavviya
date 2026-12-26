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
    positionClass: 'object-[center_35%]',
  },
  {
    src: heroSlide4,
    alt: 'LAAVIYA Autumn-Winter Collection — Sage Floral Kurti',
    positionClass: 'object-[center_35%]',
  },
  {
    src: heroSlide5,
    alt: 'LAAVIYA Autumn-Winter Collection — Indigo Block Print Kurti',
    positionClass: 'object-[center_35%]',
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
      className="relative w-full bg-warm-ivory border-b border-soft-sand overflow-hidden"
      aria-roledescription="carousel"
      aria-label="Hero showcase"
    >
      <div className="flex flex-col md:flex-row w-full md:min-h-[78vh]">
        {/* Left Panel (50% on desktop): Full-bleed Deep Chocolate Brown */}
        <div className="w-full md:w-1/2 bg-[rgba(48,26,13,0.95)] flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-10 md:px-10 lg:px-14 xl:px-16 text-center md:text-left">
          <div className="max-w-lg mx-auto md:mx-0">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.28em] sm:tracking-[0.34em] text-champagne-beige mb-3 animate-fade-in">
              New Collection · Autumn–Winter 2026
            </p>
            <h1 className="font-display text-[clamp(2.1rem,4.2vw,3.85rem)] text-warm-ivory leading-[1.08] animate-slide-up">
              Elegance in<br />
              <em className="text-champagne-beige not-italic">Every Thread</em>
            </h1>
            <p className="mt-4 text-sm sm:text-base text-warm-ivory/90 leading-relaxed animate-fade-in">
              Discover thoughtfully curated styles that celebrate timeless elegance
              and modern femininity.
            </p>
            <div className="mt-6 flex flex-wrap md:flex-nowrap justify-center md:justify-start gap-3 sm:gap-4 animate-fade-in">
              <Link
                to="/shop"
                className="inline-flex items-center justify-center whitespace-nowrap bg-champagne-beige text-deep-chocolate px-6 sm:px-7 py-3 rounded-full text-xs font-semibold uppercase tracking-[0.2em] hover:bg-warm-ivory transition-colors"
              >
                Explore Collection
              </Link>
              <Link
                to="/shop?featured=true"
                className="inline-flex items-center justify-center whitespace-nowrap border border-warm-ivory/75 text-warm-ivory px-6 sm:px-7 py-3 rounded-full text-xs font-semibold uppercase tracking-[0.2em] hover:bg-warm-ivory/15 transition-colors"
              >
                Shop Now
              </Link>
            </div>
          </div>
        </div>

        {/* Right Panel (50% on desktop): Full-outfit slideshow */}
        <div
          className="relative w-full md:w-1/2 aspect-[3/4] md:aspect-auto md:min-h-[78vh] bg-[#EFE5D8] overflow-hidden"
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
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />

          {/* Minimal navigation dots */}
          <div
            className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2.5"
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
    </section>
  );
};
