export const ProductCardSkeleton = () => (
  <div className="block">
    <div className="aspect-[3/4] rounded-2xl shimmer" />
    <div className="mt-3 space-y-2">
      <div className="h-4 w-3/4 rounded shimmer" />
      <div className="h-4 w-1/2 rounded shimmer" />
    </div>
  </div>
);

export const ProductGridSkeleton = ({ count = 8 }) => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
    {Array.from({ length: count }).map((_, i) => (
      <ProductCardSkeleton key={i} />
    ))}
  </div>
);
