import { SIGNATURE_CATEGORIES } from '../utils/constants';

export const CategoryPreview = () => (
  <section className="mx-auto max-w-6xl px-6 py-14 sm:px-10">
    <div className="mb-10 flex flex-col gap-3 border-b border-soft-sand pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.28em] text-muted-mocha">
          Core Collections
        </p>
        <h2 className="mt-2 font-display text-3xl text-deep-chocolate sm:text-4xl">
          Designed in Quiet Elegance
        </h2>
      </div>
      <p className="max-w-md text-sm leading-relaxed text-warm-charcoal/75">
        Three foundational silhouettes crafted around warm earth tones,
        breathable textiles, and timeless Indian sensibilities.
      </p>
    </div>

    <div className="grid gap-6 md:grid-cols-3">
      {SIGNATURE_CATEGORIES.map((category, index) => (
        <article
          key={category.id}
          className="group flex flex-col justify-between rounded-2xl border border-soft-sand bg-warm-ivory p-7 transition-colors duration-300 hover:border-champagne-beige hover:bg-soft-sand/35"
        >
          <div>
            <span className="text-xs font-medium tracking-[0.22em] text-muted-mocha">
              0{index + 1}
            </span>
            <h3 className="mt-4 font-display text-2xl text-deep-chocolate">
              {category.title}
            </h3>
            <p className="mt-1 font-editorial text-lg italic text-muted-mocha">
              {category.subtitle}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-warm-charcoal/80">
              {category.description}
            </p>
          </div>
          <div className="mt-8 flex items-center justify-between border-t border-soft-sand pt-4 text-xs uppercase tracking-[0.2em] text-deep-chocolate">
            <span>Collection Ready</span>
            <span className="h-2 w-2 rounded-full bg-champagne-beige transition-transform group-hover:scale-125" />
          </div>
        </article>
      ))}
    </div>
  </section>
);
