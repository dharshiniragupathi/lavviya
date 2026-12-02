import { CONTACT_INFO } from '../../utils/constants';
import { SafeImage } from '../ui';

const IG_IMAGES = [
  'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=400&q=80',
  'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=400&q=80',
  'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=400&q=80',
  'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=400&q=80',
  'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80',
  'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?w=400&q=80',
];

export const InstagramSection = () => (
  <section className="py-20 bg-soft-sand/20">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-mocha mb-2">Follow Along</p>
        <h2 className="font-display text-3xl text-deep-chocolate">@laaviya on Instagram</h2>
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
        {IG_IMAGES.map((src, i) => (
          <a
            key={i}
            href={CONTACT_INFO.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative overflow-hidden rounded-xl aspect-square block"
          >
            <SafeImage
              src={src}
              alt={`Instagram post ${i + 1}`}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-deep-chocolate/0 group-hover:bg-deep-chocolate/30 transition-colors duration-300" />
          </a>
        ))}
      </div>
    </div>
  </section>
);
