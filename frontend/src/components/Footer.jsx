import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { BRAND_NAME, CONTACT_INFO, NAV_LINKS } from '../utils/constants';
import { BrandLogo } from './BrandLogo';

const POLICY_LINKS = [
  { label: 'Privacy Policy', path: '/privacy-policy' },
  { label: 'Terms & Conditions', path: '/terms' },
  { label: 'Returns & Exchanges', path: '/returns' },
];

export const Footer = () => {
  const [email, setEmail] = useState('');

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success('Thank you for joining the LAAVIYA circle');
    setEmail('');
  };

  return (
    <footer className="bg-deep-chocolate text-warm-ivory">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Newsletter strip */}
        <div className="border-b border-warm-ivory/10 py-10">
          <div className="max-w-xl mx-auto text-center">
            <p className="text-xs uppercase tracking-widest text-champagne-beige mb-2">Stay in the circle</p>
            <h3 className="font-display text-2xl mb-4 text-warm-ivory">
              Artisanal finds, slow fashion stories.
            </h3>
            <form
              onSubmit={handleSubscribe}
              className="flex gap-2 max-w-sm mx-auto"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                className="flex-1 bg-warm-ivory/10 border border-warm-ivory/20 rounded-full px-4 py-2 text-sm text-warm-ivory placeholder-warm-ivory/50 outline-none focus:border-champagne-beige"
              />
            <button
              type="submit"
              className="bg-champagne-beige text-deep-chocolate px-5 py-2 rounded-full text-xs font-medium uppercase tracking-widest hover:bg-warm-ivory transition-colors"
            >
              Join
            </button>
          </form>
        </div>
      </div>

      {/* Links grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-12">
        <div className="col-span-2 md:col-span-1">
          <Link to="/" className="inline-block" aria-label="LAAVIYA Home">
            <BrandLogo variant="light" className="h-14 w-auto" />
          </Link>
          <p className="mt-3 text-xs leading-relaxed text-warm-ivory/60 max-w-[200px]">
            Contemporary Indian women's wear rooted in artisanal craft and thoughtful design.
          </p>
        </div>

        <div>
          <p className="text-xs uppercase tracking-widest text-champagne-beige mb-4">Shop</p>
          <ul className="space-y-2">
            {NAV_LINKS.slice(1, 5).map(l => (
              <li key={l.path}>
                <Link to={l.path} className="text-xs text-warm-ivory/70 hover:text-champagne-beige transition-colors">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs uppercase tracking-widest text-champagne-beige mb-4">Support</p>
          <ul className="space-y-2">
            {POLICY_LINKS.map(l => (
              <li key={l.path}>
                <Link to={l.path} className="text-xs text-warm-ivory/70 hover:text-champagne-beige transition-colors">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/contact" className="text-xs text-warm-ivory/70 hover:text-champagne-beige transition-colors">
                Contact Us
              </Link>
            </li>
            <li>
              <Link to="/admin/login" className="text-xs text-warm-ivory/70 hover:text-champagne-beige transition-colors">
                Admin Portal
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs uppercase tracking-widest text-champagne-beige mb-4">Connect</p>
          <ul className="space-y-2 text-xs text-warm-ivory/70">
            <li>{CONTACT_INFO.email}</li>
            <li>{CONTACT_INFO.phone}</li>
            <li className="mt-3">
              <a
                href={CONTACT_INFO.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-champagne-beige transition-colors"
              >
                Instagram ↗
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-warm-ivory/10 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-warm-ivory/40">
        <span>© {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.</span>
        <span>Made with care in India</span>
      </div>
    </div>
  </footer>
  );
};
