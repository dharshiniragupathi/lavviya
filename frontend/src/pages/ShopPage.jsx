import { ChevronDown, Filter, SlidersHorizontal, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';
import { Btn, EmptyState, ErrorMessage } from '../components/ui';
import { useCategories } from '../hooks/useCategories';
import { useProducts } from '../hooks/useProducts';
import { SIZES_ORDER, SORT_OPTIONS } from '../utils/constants';

const PRICE_RANGES = [
  { label: 'Under ₹1,500', min: '', max: '1500' },
  { label: '₹1,500 – ₹3,000', min: '1500', max: '3000' },
  { label: '₹3,000 – ₹5,000', min: '3000', max: '5000' },
  { label: 'Above ₹5,000', min: '5000', max: '' },
];

const FilterSection = ({ title, children, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-soft-sand py-4">
      <button
        className="flex items-center justify-between w-full text-xs uppercase tracking-widest text-deep-chocolate font-medium"
        onClick={() => setOpen(v => !v)}
      >
        {title}
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="mt-4">{children}</div>}
    </div>
  );
};

const ShopPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const getParam = (key) => searchParams.get(key) || '';

  const params = useMemo(() => ({
    category: getParam('category'),
    search: getParam('search'),
    sort: getParam('sort') || 'newest',
    minPrice: getParam('minPrice'),
    maxPrice: getParam('maxPrice'),
    size: getParam('size'),
    featured: getParam('featured'),
    newArrival: getParam('newArrival'),
    inStock: getParam('inStock'),
    page: getParam('page') || '1',
    limit: '12',
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [searchParams.toString()]);

  const { data, loading, error } = useProducts(params);
  const { categories } = useCategories();

  const products = data?.products || [];
  const pagination = data?.pagination || {};

  const setParams = useCallback((updates) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      Object.entries(updates).forEach(([key, value]) => {
        if (value) next.set(key, value);
        else next.delete(key);
      });
      next.set('page', '1');
      return next;
    });
  }, [setSearchParams]);

  const setParam = useCallback((key, value) => {
    setParams({ [key]: value });
  }, [setParams]);

  const clearAll = () => setSearchParams({ sort: 'newest' });

  const hasActiveFilters = !!(params.category || params.minPrice || params.maxPrice || params.size || params.search || params.inStock || params.featured || params.newArrival);

  const FiltersPanel = () => (
    <div>
      {hasActiveFilters && (
        <button onClick={clearAll} className="text-xs text-muted-mocha hover:text-deep-chocolate flex items-center gap-1 mb-4">
          <X size={12} /> Clear all filters
        </button>
      )}

      <FilterSection title="Category">
        <div className="space-y-2">
          <button
            onClick={() => setParam('category', '')}
            className={`block text-sm w-full text-left py-1 ${!params.category ? 'text-deep-chocolate font-medium' : 'text-muted-mocha hover:text-deep-chocolate'}`}
          >
            All Products
          </button>
          {categories.map(cat => (
            <button
              key={cat._id}
              onClick={() => setParam('category', cat.slug)}
              className={`flex items-center justify-between text-sm w-full text-left py-1 ${params.category === cat.slug ? 'text-deep-chocolate font-medium' : 'text-muted-mocha hover:text-deep-chocolate'}`}
            >
              <span>{cat.name}</span>
              {cat.productCount > 0 && (
                <span className="text-xs text-muted-mocha/60">({cat.productCount})</span>
              )}
            </button>
          ))}
        </div>
      </FilterSection>

      <FilterSection title="Price Range">
        <div className="space-y-2">
          {PRICE_RANGES.map(range => {
            const active = params.minPrice === range.min && params.maxPrice === range.max;
            return (
              <button
                key={range.label}
                onClick={() => {
                  setParams({
                    minPrice: active ? '' : range.min,
                    maxPrice: active ? '' : range.max,
                  });
                }}
                className={`block text-sm w-full text-left py-1 ${active ? 'text-deep-chocolate font-medium' : 'text-muted-mocha hover:text-deep-chocolate'}`}
              >
                {range.label}
              </button>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title="Size">
        <div className="flex flex-wrap gap-2">
          {SIZES_ORDER.map(size => {
            const active = params.size === size;
            return (
              <button
                key={size}
                onClick={() => setParam('size', active ? '' : size)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-deep-chocolate text-warm-ivory border-deep-chocolate'
                    : 'border-soft-sand text-muted-mocha hover:border-deep-chocolate hover:text-deep-chocolate'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title="Availability" defaultOpen={false}>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={params.inStock === 'true'}
            onChange={e => setParam('inStock', e.target.checked ? 'true' : '')}
            className="accent-deep-chocolate"
          />
          <span className="text-sm text-muted-mocha">In Stock Only</span>
        </label>
      </FilterSection>
    </div>
  );

  return (
    <div className="min-h-screen bg-warm-ivory">
      {/* Header */}
      <div className="border-b border-soft-sand bg-soft-sand/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-mocha mb-2">
            {params.category
              ? categories.find(c => c.slug === params.category)?.name || 'Shop'
              : 'All Collections'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl text-deep-chocolate">
            {params.search ? `Results for "${params.search}"` : 'Shop'}
          </h1>
          {!loading && (
            <p className="mt-2 text-sm text-muted-mocha">
              {pagination.total || 0} {pagination.total === 1 ? 'piece' : 'pieces'} found
            </p>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Mobile filter / sort bar */}
        <div className="flex items-center justify-between mb-6 lg:hidden">
          <button
            onClick={() => setMobileFiltersOpen(true)}
            className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted-mocha border border-soft-sand rounded-full px-4 py-2"
          >
            <Filter size={14} /> Filters {hasActiveFilters && '•'}
          </button>
          <select
            value={params.sort}
            onChange={e => setParam('sort', e.target.value)}
            className="text-xs text-muted-mocha bg-transparent border border-soft-sand rounded-full px-4 py-2 outline-none"
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        <div className="flex gap-8">
          {/* Desktop sidebar */}
          <aside className="hidden lg:block w-56 flex-shrink-0">
            <div className="sticky top-24">
              <div className="flex items-center gap-2 mb-4">
                <SlidersHorizontal size={14} className="text-muted-mocha" />
                <span className="text-xs uppercase tracking-widest text-muted-mocha font-medium">Filters</span>
              </div>
              <FiltersPanel />
            </div>
          </aside>

          {/* Product grid */}
          <div className="flex-1 min-w-0">
            {/* Desktop sort */}
            <div className="hidden lg:flex justify-end mb-6">
              <select
                value={params.sort}
                onChange={e => setParam('sort', e.target.value)}
                className="text-xs text-muted-mocha bg-transparent border border-soft-sand rounded-full px-4 py-2 outline-none focus:border-champagne-beige"
              >
                {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>

            {error ? (
              <ErrorMessage message={error} />
            ) : loading ? (
              <ProductGridSkeleton count={12} />
            ) : products.length === 0 ? (
              <EmptyState
                title="No products found"
                description="Try adjusting your filters or search term."
                action={<Btn onClick={clearAll}>Clear Filters</Btn>}
              />
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6">
                  {products.map(p => <ProductCard key={p._id} product={p} />)}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-3 mt-12">
                    <Btn
                      variant="secondary"
                      disabled={!pagination.hasPrevPage}
                      onClick={() => setParam('page', String(Number(params.page) - 1))}
                    >
                      ← Previous
                    </Btn>
                    <span className="text-xs text-muted-mocha">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <Btn
                      variant="secondary"
                      disabled={!pagination.hasNextPage}
                      onClick={() => setParam('page', String(Number(params.page) + 1))}
                    >
                      Next →
                    </Btn>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile filters drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-deep-chocolate/40" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative ml-auto w-80 max-w-full bg-warm-ivory h-full overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-5 border-b border-soft-sand">
              <span className="text-xs uppercase tracking-widest font-medium text-deep-chocolate">Filters</span>
              <button onClick={() => setMobileFiltersOpen(false)}><X size={18} className="text-muted-mocha" /></button>
            </div>
            <div className="px-6 py-4">
              <FiltersPanel />
            </div>
            <div className="px-6 py-4 border-t border-soft-sand">
              <Btn className="w-full" onClick={() => setMobileFiltersOpen(false)}>
                View {pagination.total || 0} Results
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShopPage;
