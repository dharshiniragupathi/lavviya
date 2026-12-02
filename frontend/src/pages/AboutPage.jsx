import { SafeImage } from '../components/ui';
import { WHY_LAAVIYA } from '../utils/constants';

const AboutPage = () => (
  <div className="bg-warm-ivory min-h-screen">
    {/* Hero */}
    <section className="relative py-28 overflow-hidden bg-deep-chocolate">
      <div className="absolute inset-0">
        <SafeImage
          src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&q=80"
          alt=""
          className="w-full h-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-deep-chocolate/70" />
      </div>
      <div className="relative mx-auto max-w-4xl px-4 sm:px-6 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-champagne-beige mb-4">About LAAVIYA</p>
        <h1 className="font-display text-4xl sm:text-6xl text-warm-ivory leading-tight">
          Rooted in Craft,<br />
          <em className="text-champagne-beige not-italic">Dressed in Intention.</em>
        </h1>
      </div>
    </section>

    {/* Story */}
    <section className="py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-mocha mb-4">Our Story</p>
            <h2 className="font-display text-3xl text-deep-chocolate">Born from a love of thoughtful dressing</h2>
            <p className="mt-5 text-sm leading-loose text-warm-charcoal/80">
              LAAVIYA was born from a simple belief — that everyday Indian dressing deserves
              the same thought and artistry as occasion wear. Each piece in our collection
              is designed to live beyond a single season, crafted in natural fabrics that
              breathe and move with you through every part of your day.
            </p>
            <p className="mt-4 text-sm leading-loose text-warm-charcoal/80">
              We work closely with weavers and artisans across India, bringing together
              traditional craft techniques with quiet, modern silhouettes. Earth tones.
              Breathable fabrics. Understated details. That is the LAAVIYA way.
            </p>
          </div>
          <div className="relative">
            <SafeImage
              src="https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=700&q=80"
              alt="LAAVIYA Artisan"
              className="rounded-2xl w-full object-cover aspect-[4/5]"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </section>

    {/* Values */}
    <section className="py-20 bg-soft-sand/30">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl text-deep-chocolate">What We Stand For</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {WHY_LAAVIYA.map((item, i) => (
            <div key={i} className="bg-warm-ivory rounded-2xl p-7 border border-soft-sand text-center">
              <span className="text-2xl text-champagne-beige">{item.icon}</span>
              <h3 className="font-display text-lg text-deep-chocolate mt-4">{item.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-warm-charcoal/70">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  </div>
);

export default AboutPage;
