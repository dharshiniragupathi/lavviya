import { useEffect, useState } from 'react';

export const FALLBACK_IMAGE_URL = '/images/placeholder.svg';

export const SafeImage = ({ src, fallbackSrc = FALLBACK_IMAGE_URL, alt = '', ...props }) => {
  const [imgSrc, setImgSrc] = useState(src || fallbackSrc);

  useEffect(() => {
    setImgSrc(src || fallbackSrc);
  }, [src, fallbackSrc]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      decoding="async"
      onError={() => {
        if (imgSrc !== fallbackSrc) {
          setImgSrc(fallbackSrc);
        }
      }}
      {...props}
    />
  );
};

export const SectionHeader = ({ eyebrow, title, subtitle, center = false }) => (
  <div className={`mb-10 ${center ? 'text-center' : ''}`}>
    {eyebrow && (
      <p className="text-xs uppercase tracking-[0.28em] text-muted-mocha mb-2">{eyebrow}</p>
    )}
    <h2 className="font-display text-3xl sm:text-4xl text-deep-chocolate">{title}</h2>
    {subtitle && (
      <p className="mt-3 text-sm leading-relaxed text-warm-charcoal/70 max-w-xl">{subtitle}</p>
    )}
  </div>
);

export const Btn = ({ children, variant = 'primary', className = '', ...props }) => {
  const base = 'inline-flex items-center justify-center gap-2 font-medium text-xs uppercase tracking-[0.2em] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-deep-chocolate text-warm-ivory px-7 py-3 rounded-full hover:bg-muted-mocha',
    secondary: 'border border-deep-chocolate text-deep-chocolate px-7 py-3 rounded-full hover:bg-deep-chocolate hover:text-warm-ivory',
    ghost: 'text-muted-mocha hover:text-deep-chocolate',
    champagne: 'bg-champagne-beige text-deep-chocolate px-7 py-3 rounded-full hover:bg-soft-sand',
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

export const EmptyState = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    <div className="w-16 h-16 rounded-full bg-soft-sand flex items-center justify-center mb-6">
      <span className="text-2xl text-muted-mocha">◇</span>
    </div>
    <h3 className="font-display text-xl text-deep-chocolate mb-2">{title}</h3>
    {description && <p className="text-sm text-muted-mocha max-w-sm">{description}</p>}
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export const ErrorMessage = ({ message }) => (
  <div className="rounded-xl border border-soft-sand bg-soft-sand/40 px-5 py-4 text-sm text-muted-mocha">
    {message || 'Something went wrong. Please try again.'}
  </div>
);
