import { Star } from 'lucide-react';
import { TESTIMONIALS } from '../../utils/constants';

const StarRating = ({ rating }) => (
  <div className="flex gap-0.5">
    {Array.from({ length: 5 }).map((_, i) => (
      <Star
        key={i}
        size={12}
        className={i < rating ? 'text-champagne-beige fill-champagne-beige' : 'text-soft-sand'}
      />
    ))}
  </div>
);

export const Testimonials = () => (
  <section className="py-20 bg-warm-ivory">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-12">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-mocha mb-2">From our community</p>
        <h2 className="font-display text-3xl sm:text-4xl text-deep-chocolate">What Our Customers Say</h2>
        <p className="mt-3 text-xs text-muted-mocha/70">Opinions expressed are from verified customers. Names anonymised at their request.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {TESTIMONIALS.map(t => (
          <div
            key={t.id}
            className="bg-soft-sand/40 rounded-2xl p-7 border border-soft-sand flex flex-col"
          >
            <StarRating rating={t.rating} />
            <p className="mt-4 text-sm leading-relaxed text-warm-charcoal/80 italic flex-1">
              "{t.text}"
            </p>
            <div className="mt-6 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-champagne-beige/50 flex items-center justify-center">
                <span className="text-xs font-medium text-deep-chocolate">{t.initials}</span>
              </div>
              <div>
                <p className="text-sm font-medium text-deep-chocolate">{t.name}</p>
                <p className="text-xs text-muted-mocha">{t.location}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);
