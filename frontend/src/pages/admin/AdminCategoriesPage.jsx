import {
  Edit3,
  Eye,
  EyeOff,
  FolderOpen,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { invalidateCategoriesCache } from '../../hooks/useCategories';
import { invalidateProductsCache } from '../../hooks/useProducts';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { Btn, EmptyState, ErrorMessage, SafeImage } from '../../components/ui';
import {
  deleteAdminCategory,
  getAdminCategories,
  getAdminProducts,
  updateAdminCategory,
} from '../../services/adminApi';

const AdminCategoriesPage = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // View category products modal
  const [viewingCategory, setViewingCategory] = useState(null);
  const [categoryProducts, setCategoryProducts] = useState([]);
  const [loadingCatProducts, setLoadingCatProducts] = useState(false);

  // Delete / deactivate confirmation dialog
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminCategories();
      setCategories(res.data?.categories || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleToggleActive = async (cat) => {
    try {
      await updateAdminCategory(cat._id, { isActive: !cat.isActive });
      invalidateCategoriesCache();
      invalidateProductsCache();
      toast.success(
        cat.isActive
          ? `"${cat.name}" deactivated`
          : `"${cat.name}" activated`
      );
      loadCategories();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleViewCategoryProducts = async (cat) => {
    setViewingCategory(cat);
    setLoadingCatProducts(true);
    try {
      const res = await getAdminProducts({
        category: cat.slug,
        includeInactive: 'true',
        limit: 50,
      });
      setCategoryProducts(res.data?.products || []);
    } catch (err) {
      toast.error(err.message);
      setCategoryProducts([]);
    } finally {
      setLoadingCatProducts(false);
    }
  };

  const handleDeactivateCategory = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminCategory(deleteTarget._id, { permanent: false });
      invalidateCategoriesCache();
      invalidateProductsCache();
      toast.success(`"${deleteTarget.name}" deactivated`);
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handlePermanentDeleteCategory = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminCategory(deleteTarget._id, { permanent: true });
      invalidateCategoriesCache();
      invalidateProductsCache();
      toast.success(`"${deleteTarget.name}" permanently deleted`);
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-muted-mocha">
            Collections
          </p>
          <h1 className="font-display text-3xl text-deep-chocolate mt-1">
            Categories
          </h1>
        </div>
        <Link to="/admin/categories/new">
          <Btn>
            <Plus size={14} /> Add Category
          </Btn>
        </Link>
      </div>

      {error && <ErrorMessage message={error} />}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-48 rounded-2xl shimmer" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="rounded-2xl border border-soft-sand bg-white p-6">
          <EmptyState
            title="No categories yet"
            description="Create your first product category to organize the collection."
            action={
              <Link to="/admin/categories/new">
                <Btn>Add Category</Btn>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="rounded-2xl border border-soft-sand bg-white p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {cat.image?.url && (
                      <SafeImage
                        src={cat.image.thumbnailUrl || cat.image.url}
                        alt={cat.name}
                        className="h-12 w-12 rounded-xl object-cover border border-soft-sand flex-shrink-0"
                      />
                    )}
                    <div>
                      <h2 className="font-display text-xl text-deep-chocolate">
                        {cat.name}
                      </h2>
                      <p className="text-xs text-muted-mocha">/{cat.slug}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleActive(cat)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                      cat.isActive
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-stone-200 text-stone-700'
                    }`}
                  >
                    {cat.isActive ? (
                      <>
                        <Eye size={11} /> Active
                      </>
                    ) : (
                      <>
                        <EyeOff size={11} /> Hidden
                      </>
                    )}
                  </button>
                </div>

                {cat.description && (
                  <p className="mt-3 text-xs leading-relaxed text-muted-mocha line-clamp-2">
                    {cat.description}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2 text-xs text-deep-chocolate">
                  <span className="rounded-full bg-soft-sand/60 px-3 py-1">
                    {cat.productCount ?? 0} active products
                  </span>
                  {cat.totalProductCount !== undefined &&
                    cat.totalProductCount !== cat.productCount && (
                      <span className="rounded-full bg-stone-100 px-3 py-1 text-muted-mocha">
                        {cat.totalProductCount} total
                      </span>
                    )}
                  <span className="rounded-full bg-warm-ivory border border-soft-sand px-3 py-1 text-muted-mocha">
                    Order #{cat.displayOrder ?? 0}
                  </span>
                  {cat.attributeSchema?.length > 0 && (
                    <span className="rounded-full bg-champagne-beige/30 px-3 py-1 text-deep-chocolate">
                      {cat.attributeSchema.length} attributes
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-soft-sand pt-4">
                <button
                  type="button"
                  onClick={() => handleViewCategoryProducts(cat)}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-muted-mocha hover:text-deep-chocolate"
                >
                  <FolderOpen size={14} /> View Products
                </button>

                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/admin/products/new?category=${cat._id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-champagne-beige bg-champagne-beige/20 px-2.5 py-1.5 text-xs text-deep-chocolate hover:bg-champagne-beige/40 transition-colors"
                    title={`Add product to ${cat.name}`}
                  >
                    <Plus size={12} /> Product
                  </Link>
                  <Link
                    to={`/admin/categories/${cat._id}/edit`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-soft-sand px-3 py-1.5 text-xs text-deep-chocolate hover:border-deep-chocolate"
                  >
                    <Edit3 size={12} /> Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cat)}
                    className="inline-flex items-center justify-center rounded-lg border border-soft-sand p-1.5 text-red-600 hover:border-red-300 hover:bg-red-50 transition-colors"
                    title="Deactivate or delete category"
                    aria-label={`Delete ${cat.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete / Deactivate Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Remove "${deleteTarget?.name || ''}"?`}
        description={
          (deleteTarget?.totalProductCount ?? deleteTarget?.productCount ?? 0) > 0
            ? `This category currently has ${deleteTarget.totalProductCount ?? deleteTarget.productCount} product(s). You can deactivate it to hide it from the storefront, or move/delete those products before permanently deleting it.`
            : 'You can safely deactivate this category to hide it from the storefront, or permanently delete it and remove its cover image.'
        }
        confirmLabel="Delete Permanently"
        secondaryAction={
          deleteTarget?.isActive
            ? {
                label: 'Deactivate (Hide)',
                onClick: handleDeactivateCategory,
              }
            : null
        }
        loading={deleting}
        onConfirm={handlePermanentDeleteCategory}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* View Category Products Modal */}
      {viewingCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-deep-chocolate/50"
            onClick={() => setViewingCategory(null)}
          />
          <div className="relative w-full max-w-2xl rounded-2xl border border-soft-sand bg-warm-ivory p-6 shadow-2xl max-h-[85vh] flex flex-col">
            <button
              type="button"
              onClick={() => setViewingCategory(null)}
              className="absolute right-4 top-4 text-muted-mocha hover:text-deep-chocolate"
            >
              <X size={18} />
            </button>

            <h2 className="font-display text-2xl text-deep-chocolate">
              {viewingCategory.name} Products
            </h2>
            <p className="text-xs text-muted-mocha mt-1">
              Manage or add pieces in this collection
            </p>

            <div className="mt-5 flex-1 overflow-y-auto space-y-2.5">
              {loadingCatProducts ? (
                <div className="space-y-2">
                  <div className="h-14 rounded-xl shimmer" />
                  <div className="h-14 rounded-xl shimmer" />
                </div>
              ) : categoryProducts.length === 0 ? (
                <p className="text-sm text-muted-mocha py-8 text-center">
                  No products assigned to {viewingCategory.name} yet.
                </p>
              ) : (
                categoryProducts.map((p) => (
                  <div
                    key={p._id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-soft-sand bg-white p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SafeImage
                        src={p.images?.[0]?.thumbnailUrl || p.images?.[0]?.url}
                        alt={p.name}
                        className="h-12 w-10 rounded-lg object-cover border border-soft-sand"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-deep-chocolate truncate">
                          {p.name}
                        </p>
                        <p className="text-xs text-muted-mocha">
                          {p.sku} · {p.totalStock} in stock ·{' '}
                          {p.isActive ? 'Active' : 'Inactive'}
                        </p>
                      </div>
                    </div>

                    <Link
                      to={`/admin/products/${p._id}/edit`}
                      className="rounded-lg border border-soft-sand px-3 py-1.5 text-xs text-deep-chocolate hover:border-deep-chocolate"
                    >
                      Edit
                    </Link>
                  </div>
                ))
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-soft-sand flex justify-between">
              <Link to={`/admin/products?category=${viewingCategory.slug}`}>
                <Btn variant="secondary">Open in Products List</Btn>
              </Link>
              <Link to={`/admin/products/new?category=${viewingCategory._id}`}>
                <Btn>+ Add Product</Btn>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCategoriesPage;

