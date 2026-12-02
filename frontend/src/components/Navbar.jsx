import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCategories } from '../hooks/useCategories';
import { BRAND_NAME, NAV_LINKS } from '../utils/constants';

const isNavLinkActive = (linkPath, location) => {
  const [targetPathname, targetQuery = ''] = linkPath.split('?');
  if (location.pathname !== targetPathname) {
    return false;
  }
  if (!targetQuery) {
    const currentCategory = new URLSearchParams(location.search).get('category');
    return targetPathname !== '/shop' || !currentCategory;
  }
  const targetCategory = new URLSearchParams(targetQuery).get('category');
  const currentCategory = new URLSearchParams(location.search).get('category');
  return targetCategory === currentCategory;
};

export const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const searchRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { count } = useCart();
  const { categories } = useCategories();

  const navLinks = useMemo(() => {
    if (!categories || categories.length === 0) {
      return NAV_LINKS;
    }
    const categoryLinks = categories.slice(0, 4).map((cat) => ({
      label: cat.name,
      path: `/shop?category=${cat.slug}`,
    }));
    return [
      { label: 'Home', path: '/' },
      { label: 'Shop', path: '/shop' },
      ...categoryLinks,
      { label: 'About', path: '/about' },
      { label: 'Contact', path: '/contact' },
    ];
  }, [categories]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (mobileOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery('');
    setSearchOpen(false);
  };

  return (
    <>
      {/* Announcement Bar */}
      <div className="bg-deep-chocolate text-warm-ivory text-center py-2 text-xs tracking-widest uppercase">
        Free shipping on orders above ₹2000 &nbsp;·&nbsp; Use code <span className="text-champagne-beige font-medium">LAAVIYA10</span> for 10% off
      </div>

      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-warm-ivory/95 backdrop-blur-md shadow-sm border-b border-soft-sand'
            : 'bg-warm-ivory border-b border-soft-sand/60'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Mobile hamburger */}
            <button
              className="lg:hidden p-2 text-deep-chocolate"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            {/* Logo */}
            <Link to="/" className="flex flex-col items-center lg:items-start">
              <span className="font-display text-xl sm:text-2xl tracking-[0.22em] text-deep-chocolate">
                {BRAND_NAME}
              </span>
              <span className="hidden sm:block text-[9px] tracking-[0.3em] uppercase text-muted-mocha">
                Atelier · India
              </span>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden lg:flex items-center gap-7 text-xs font-medium uppercase tracking-[0.18em]">
              {navLinks.map(link => {
                const active = isNavLinkActive(link.path, location);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`transition-colors duration-200 pb-0.5 border-b-2 ${
                      active
                        ? 'text-deep-chocolate border-champagne-beige'
                        : 'text-muted-mocha border-transparent hover:text-deep-chocolate hover:border-champagne-beige/50'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {/* Icons */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSearchOpen(v => !v)}
                className="p-2 text-muted-mocha hover:text-deep-chocolate transition-colors"
                aria-label="Search"
              >
                <Search size={18} />
              </button>

              <Link
                to={user ? '/account' : '/login'}
                className="p-2 text-muted-mocha hover:text-deep-chocolate transition-colors"
                aria-label="Account"
              >
                <User size={18} />
              </Link>

              <Link
                to="/cart"
                className="relative p-2 text-muted-mocha hover:text-deep-chocolate transition-colors"
                aria-label={`Cart (${count} items)`}
              >
                <ShoppingBag size={18} />
                {count > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-deep-chocolate text-warm-ivory text-[9px] font-bold flex items-center justify-center">
                    {count > 9 ? '9+' : count}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* Search bar */}
          {searchOpen && (
            <div className="border-t border-soft-sand py-3 animate-fade-in">
              <form onSubmit={handleSearch} className="flex items-center gap-3">
                <Search size={16} className="text-muted-mocha flex-shrink-0" />
                <input
                  ref={searchRef}
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search for kurtis, maxi dresses, co-ord sets…"
                  className="flex-1 bg-transparent text-sm text-deep-chocolate placeholder-muted-mocha/60 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="text-muted-mocha hover:text-deep-chocolate"
                >
                  <X size={16} />
                </button>
              </form>
            </div>
          )}
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="absolute inset-0 bg-deep-chocolate/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-warm-ivory h-full flex flex-col shadow-xl animate-slide-up">
            <div className="flex items-center justify-between px-6 py-5 border-b border-soft-sand">
              <span className="font-display text-xl tracking-[0.2em] text-deep-chocolate">{BRAND_NAME}</span>
              <button onClick={() => setMobileOpen(false)} className="text-muted-mocha">
                <X size={20} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-6 py-6 space-y-1">
              {navLinks.map(link => {
                const active = isNavLinkActive(link.path, location);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setMobileOpen(false)}
                    className={`block py-3 text-sm font-medium uppercase tracking-[0.18em] border-b border-soft-sand/60 ${
                      active ? 'text-deep-chocolate' : 'text-muted-mocha'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
            <div className="px-6 py-5 border-t border-soft-sand space-y-3">
              <Link
                to={user ? '/account' : '/login'}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 text-sm text-muted-mocha"
              >
                <User size={16} />
                {user ? `Hi, ${user.name.split(' ')[0]}` : 'Login / Register'}
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
