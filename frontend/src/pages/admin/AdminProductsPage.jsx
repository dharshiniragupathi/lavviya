import {
  Boxes,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useSearchParams } from 'react-router-dom';
import { invalidateCategoriesCache } from '../../hooks/useCategories';
import { invalidateProductsCache } from '../../hooks/useProducts';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { Btn, EmptyState, ErrorMessage, SafeImage } from '../../components/ui';
import {
  deleteAdminProduct,
  getAdminCategories,
  getAdminProducts,
  updateAdminProduct,
  updateAdminProductStock,
} from '../../services/adminApi';

const formatPrice = (n = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);

const AdminProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const categoryFilter = searchParams.get('category') || '';
  const statusFilter = searchParams.get('status') || 'all';
  const stockFilter = searchParams.get('stockStatus') || '';
  const page = Number(searchParams.get('page') || 1);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [stockModalProduct, setStockModalProduct] = useState(null);
  const [variantDrafts, setVariantDrafts] = useState({});
  const [stockReason, setStockReason] = useState('Quick stock update');
  const [savingStock, setSavingStock] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const res = await getAdminCategories();
      setCategories(res.data?.categories || []);
    } catch {
      setCategories([]);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminProducts({
        includeInactive: 'true',
        search: searchParams.get('search') || '',
        category: categoryFilter,
        stockStatus: stockFilter,
        page,
        limit: 20,
      });
      let items = res.data?.products || [];
      if (statusFilter === 'active') {
        items = items.filter((p) => p.isActive);
      } else if (statusFilter === 'inactive') {
        items = items.filter((p) => !p.isActive);
      }
      setProducts(items);
      setPagination(res.data?.pagination || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [searchParams, categoryFilter, statusFilter, stockFilter, page]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const updateFilter = (key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      next.set('page', '1');
      return next;
    });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateFilter('search', searchInput.trim());
  };

  const handleToggleActive = async (product) => {
    try {
      await updateAdminProduct(product._id, { isActive: !product.isActive });
      invalidateProductsCache();
      invalidateCategoriesCache();
      toast.success(
        product.isActive
          ? `"${product.name}" hidden from storefront`
          : `"${product.name}" is now active on storefront`
      );
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeactivateOnly = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminProduct(deleteTarget._id, { permanent: false });
      invalidateProductsCache();
      invalidateCategoriesCache();
      toast.success(`"${deleteTarget.name}" deactivated`);
      setDeleteTarget(null);
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminProduct(deleteTarget._id, { permanent: true });
      invalidateProductsCache();
      invalidateCategoriesCache();
      toast.success(`"${deleteTarget.name}" permanently deleted`);
      setDeleteTarget(null);
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const openStockModal = (product) => {
    const drafts = {};
    (product.variants || []).forEach((v) => {
      drafts[v.sku] = String(v.stockQuantity ?? 0);
    });
    setVariantDrafts(drafts);
    setStockReason('Quick stock update');
    setStockModalProduct(product);
  };

  const handleSaveQuickStock = async (e) => {
    e.preventDefault();
    if (!stockModalProduct) return;

    const updates = [];
    for (const v of stockModalProduct.variants || []) {
      const parsed = Number(variantDrafts[v.sku]);
      if (!Number.isInteger(parsed) || parsed < 0) {
        toast.error(`Stock for ${v.sku} must be a non-negative whole number`);
        return;
      }
      updates.push({
        variantId: v._id,
        variantSku: v.sku,
        stockQuantity: parsed,
      });
    }

    setSavingStock(true);
    try {
      await updateAdminProductStock(stockModalProduct._id, {
        updates,
        reason: stockReason,
      });
      toast.success(`Updated stock for "${stockModalProduct.name}"`);
      setStockModalProduct(null);
      loadProducts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingStock(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-muted-mocha">
            Catalog Management
          </p>
          <h1 className="font-display text-3xl text-deep-chocolate mt-1">
            Products
          </h1>
        </div>
        <Link
          to={
            categoryFilter
              ? `/admin/products/new?category=${encodeURIComponent(categoryFilter)}`
              : '/admin/products/new'
          }
        >
          <Btn>
            <Plus size={14} />
            Add New Product
          </Btn>
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="rounded-2xl border border-soft-sand bg-white p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <form onSubmit={handleSearchSubmit} className="md:col-span-5 flex gap-2">
            <div className="relative flex-1">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-mocha"
              />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name, SKU, or fabric…"
                className="w-full rounded-xl border border-soft-sand bg-warm-ivory/40 pl-10 pr-3 py-2.5 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
              />
            </div>
            <Btn type="submit" variant="secondary" className="px-4 py-2.5">
              Search
            </Btn>
          </form>

          <select
            value={categoryFilter}
            onChange={(e) => updateFilter('category', e.target.value)}
            className="md:col-span-3 rounded-xl border border-soft-sand bg-warm-ivory/40 px-3 py-2.5 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat.slug}>
                {cat.name} {!cat.isActive ? '(Inactive)' : ''}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => updateFilter('status', e.target.value)}
            className="md:col-span-2 rounded-xl border border-soft-sand bg-warm-ivory/40 px-3 py-2.5 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>

          <select
            value={stockFilter}
            onChange={(e) => updateFilter('stockStatus', e.target.value)}
            className="md:col-span-2 rounded-xl border border-soft-sand bg-warm-ivory/40 px-3 py-2.5 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
          >
            <option value="">All Stock</option>
            <option value="low">Low Stock (≤5)</option>
            <option value="out">Out of Stock</option>
            <option value="in">Healthy Stock</option>
          </select>
        </div>
      </div>

      {/* Content */}
      {error && <ErrorMessage message={error} />}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 rounded-2xl shimmer" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-soft-sand bg-white p-6">
          <EmptyState
            title="No products match your filters"
            description="Add a new piece to your collection or adjust your filters."
            action={
              <Link
                to={
                  categoryFilter
                    ? `/admin/products/new?category=${encodeURIComponent(categoryFilter)}`
                    : '/admin/products/new'
                }
              >
                <Btn>Add First Product</Btn>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-soft-sand bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-soft-sand bg-soft-sand/25 text-[11px] uppercase tracking-[0.18em] text-muted-mocha">
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Price</th>
                  <th className="py-3.5 px-4">Stock</th>
                  <th className="py-3.5 px-4">Visibility</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soft-sand/60">
                {products.map((product) => {
                  const primaryImage =
                    product.images?.find((i) => i.isPrimary) ||
                    product.images?.[0];
                  const isOut = Number(product.totalStock || 0) === 0;
                  const isLow =
                    !isOut &&
                    (Number(product.totalStock || 0) <= 5 ||
                      (product.variants || []).some(
                        (v) => Number(v.stockQuantity || 0) <= 5
                      ));

                  return (
                    <tr key={product._id} className="hover:bg-warm-ivory/40">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3.5">
                          <SafeImage
                            src={primaryImage?.thumbnailUrl || primaryImage?.url}
                            alt={product.name}
                            className="h-14 w-11 rounded-lg object-cover border border-soft-sand flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-deep-chocolate truncate max-w-[230px]">
                              {product.name}
                            </p>
                            <p className="text-xs text-muted-mocha">
                              SKU: {product.sku}
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {product.isFeatured && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-champagne-beige/40 px-2 py-0.5 text-[10px] text-deep-chocolate">
                                  <Star size={10} /> Featured
                                </span>
                              )}
                              {product.isNewArrival && (
                                <span className="rounded-full bg-deep-chocolate px-2 py-0.5 text-[10px] text-warm-ivory">
                                  New
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-muted-mocha">
                        {product.category?.name || '—'}
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="font-medium text-deep-chocolate">
                          {formatPrice(product.sellingPrice)}
                        </p>
                        {product.originalPrice > product.sellingPrice && (
                          <p className="text-xs text-muted-mocha/70 line-through">
                            {formatPrice(product.originalPrice)}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              isOut
                                ? 'bg-red-100 text-red-700'
                                : isLow
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {isOut
                              ? 'Out of stock'
                              : `${product.totalStock} in stock`}
                          </span>
                          <span className="text-[11px] text-muted-mocha">
                            {product.variants?.length || 0} variants
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(product)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                            product.isActive
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                          }`}
                          title="Click to toggle storefront visibility"
                        >
                          {product.isActive ? (
                            <>
                              <Eye size={12} /> Active
                            </>
                          ) : (
                            <>
                              <EyeOff size={12} /> Inactive
                            </>
                          )}
                        </button>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openStockModal(product)}
                            className="rounded-lg border border-soft-sand p-2 text-muted-mocha hover:border-deep-chocolate hover:text-deep-chocolate transition-colors"
                            title="Update stock"
                          >
                            <Boxes size={15} />
                          </button>

                          <Link
                            to={`/admin/products/${product._id}/edit`}
                            className="rounded-lg border border-soft-sand p-2 text-muted-mocha hover:border-deep-chocolate hover:text-deep-chocolate transition-colors"
                            title="Edit product"
                          >
                            <Edit3 size={15} />
                          </Link>

                          {product.isActive && (
                            <Link
                              to={`/products/${product.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg border border-soft-sand p-2 text-muted-mocha hover:border-deep-chocolate hover:text-deep-chocolate transition-colors"
                              title="View on storefront"
                            >
                              <ExternalLink size={15} />
                            </Link>
                          )}

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            className="rounded-lg border border-soft-sand p-2 text-red-600 hover:border-red-300 hover:bg-red-50 transition-colors"
                            title="Deactivate or delete product"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-soft-sand px-4 py-3 text-xs text-muted-mocha">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total}{' '}
                products)
              </span>
              <div className="flex gap-2">
                <Btn
                  variant="secondary"
                  className="px-4 py-1.5"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => updateFilter('page', String(page - 1))}
                >
                  Previous
                </Btn>
                <Btn
                  variant="secondary"
                  className="px-4 py-1.5"
                  disabled={!pagination.hasNextPage}
                  onClick={() => updateFilter('page', String(page + 1))}
                >
                  Next
                </Btn>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete / Deactivate Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Remove "${deleteTarget?.name || ''}"?`}
        description="You can safely deactivate this product to hide it from customers while keeping order history intact, or permanently delete it and remove its images from Cloudinary."
        confirmLabel="Delete Permanently"
        secondaryAction={
          deleteTarget?.isActive
            ? {
                label: 'Deactivate (Hide)',
                onClick: handleDeactivateOnly,
              }
            : null
        }
        loading={deleting}
        onConfirm={handlePermanentDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Quick Stock Update Modal */}
      {stockModalProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-deep-chocolate/50"
            onClick={() => !savingStock && setStockModalProduct(null)}
          />
          <form
            onSubmit={handleSaveQuickStock}
            className="relative w-full max-w-lg rounded-2xl border border-soft-sand bg-warm-ivory p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={() => setStockModalProduct(null)}
              className="absolute right-4 top-4 text-muted-mocha hover:text-deep-chocolate"
            >
              <X size={18} />
            </button>

            <h2 className="font-display text-2xl text-deep-chocolate">
              Update Stock
            </h2>
            <p className="text-xs text-muted-mocha mt-1">
              {stockModalProduct.name} · {stockModalProduct.sku}
            </p>

            <div className="mt-5 space-y-3">
              {(stockModalProduct.variants || []).map((v) => (
                <div
                  key={v.sku}
                  className="flex items-center justify-between gap-4 rounded-xl border border-soft-sand bg-white px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-deep-chocolate">
                      Size {v.size} · {v.colour?.name}
                    </p>
                    <p className="text-xs text-muted-mocha">{v.sku}</p>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={variantDrafts[v.sku] ?? '0'}
                    onChange={(e) =>
                      setVariantDrafts((prev) => ({
                        ...prev,
                        [v.sku]: e.target.value,
                      }))
                    }
                    className="w-24 rounded-lg border border-soft-sand px-3 py-1.5 text-sm text-center font-medium text-deep-chocolate outline-none focus:border-champagne-beige"
                  />
                </div>
              ))}
            </div>

            <div className="mt-4">
              <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                Adjustment Reason
              </label>
              <input
                type="text"
                value={stockReason}
                onChange={(e) => setStockReason(e.target.value)}
                placeholder="Restock, inventory audit, etc."
                className="w-full rounded-xl border border-soft-sand bg-white px-3.5 py-2.5 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Btn
                type="button"
                variant="secondary"
                onClick={() => setStockModalProduct(null)}
                disabled={savingStock}
              >
                Cancel
              </Btn>
              <Btn type="submit" disabled={savingStock}>
                {savingStock ? 'Saving…' : 'Save Stock'}
              </Btn>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminProductsPage;

