import { Link } from 'react-router-dom';
import { WHY_LAAVIYA } from '../../utils/constants';
import brandStoryImg from '../../assets/brand-story-logo.jpg';
import { SafeImage } from '../ui';

export const BrandStory = () => (
  <>
    {/* Brand Story */}
    <section className="py-20 bg-deep-chocolate text-warm-ivory overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-champagne-beige mb-4">Our Story</p>
            <h2 className="font-display text-3xl sm:text-4xl text-warm-ivory leading-snug">
              Rooted in Craft,<br />
              <em className="text-champagne-beige not-italic">Dressed in Intention.</em>
            </h2>
            <p className="mt-6 text-sm leading-loose text-warm-ivory/75">
              LAAVIYA was born from a simple belief — that everyday Indian dressing deserves
              the same thought and artistry as occasion wear. Each piece is designed to live
              beyond a single season, crafted in natural fabrics that move with you.
            </p>
            <p className="mt-4 text-sm leading-loose text-warm-ivory/75">
              We work with weavers and artisans across India to bring you silhouettes that
              feel as considered as they look. Earth tones. Breathable fabrics. Quiet details.
            </p>
            <Link
              to="/about"
              className="inline-flex mt-8 text-xs uppercase tracking-[0.24em] text-champagne-beige border-b border-champagne-beige/40 pb-0.5 hover:border-champagne-beige transition-colors"
            >
              Read Our Full Story →
            </Link>
          </div>

          <div className="relative">
            <SafeImage
              src={brandStoryImg}
              alt="LAAVIYA Atelier"
              className="rounded-2xl w-full object-contain bg-[#301A0D] aspect-[4/5]"
              loading="lazy"
              decoding="async"
            />
            <div className="absolute -bottom-6 -left-6 bg-champagne-beige rounded-xl p-5 shadow-xl max-w-[180px]">
              <p className="font-display text-3xl text-deep-chocolate">3</p>
              <p className="text-xs text-muted-mocha mt-1">Signature collections crafted for the modern Indian woman</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* Why LAAVIYA */}
    <section className="py-20 bg-soft-sand/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-mocha mb-2">The LAAVIYA Way</p>
          <h2 className="font-display text-3xl sm:text-4xl text-deep-chocolate">Why Choose LAAVIYA</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {WHY_LAAVIYA.map((item, index) => (
            <div
              key={index}
              className="bg-warm-ivory rounded-2xl p-7 border border-soft-sand hover:border-champagne-beige transition-colors group"
            >
              <span className="text-2xl text-champagne-beige">{item.icon}</span>
              <h3 className="font-display text-lg text-deep-chocolate mt-4">{item.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-warm-charcoal/70">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  </>
);
