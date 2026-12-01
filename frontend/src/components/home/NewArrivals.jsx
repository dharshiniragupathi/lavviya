import { Link } from 'react-router-dom';
import { ProductCard } from '../ProductCard';
import { ProductGridSkeleton } from '../Skeletons';
import { EmptyState } from '../ui';
import { useProducts } from '../../hooks/useProducts';

export const NewArrivals = () => {
  const { data, loading } = useProducts({ newArrival: 'true', limit: 4 });
  const products = data?.products || [];

  return (
    <section className="py-20 bg-soft-sand/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-muted-mocha mb-2">Just Arrived</p>
            <h2 className="font-display text-3xl sm:text-4xl text-deep-chocolate">New Arrivals</h2>
          </div>
          <Link
            to="/shop?newArrival=true"
            className="hidden sm:inline-flex text-xs uppercase tracking-[0.2em] text-muted-mocha hover:text-deep-chocolate border-b border-muted-mocha/40 pb-0.5 hover:border-deep-chocolate transition-colors"
          >
            View All →
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : products.length === 0 ? (
          <EmptyState title="Coming Soon" description="New arrivals will appear here." />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6">
            {products.map(p => <ProductCard key={p._id} product={p} />)}
          </div>
        )}
      </div>
    </section>
  );
};
