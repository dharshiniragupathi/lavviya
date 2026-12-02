import {
  Edit3,
  Eye,
  EyeOff,
  FolderOpen,
  Plus,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Btn, EmptyState, ErrorMessage, SafeImage } from '../../components/ui';
import {
  createAdminCategory,
  getAdminCategories,
  getAdminProducts,
  updateAdminCategory,
} from '../../services/adminApi';

const AdminCategoriesPage = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal state for Add / Edit category
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [saving, setSaving] = useState(false);

  // View category products modal
  const [viewingCategory, setViewingCategory] = useState(null);
  const [categoryProducts, setCategoryProducts] = useState([]);
  const [loadingCatProducts, setLoadingCatProducts] = useState(false);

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

  const openCreateModal = () => {
    setEditingCategory(null);
    setName('');
    setDescription('');
    setDisplayOrder(String(categories.length + 1));
    setIsActive(true);
    setImageFile(null);
    setImagePreview('');
    setModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setName(cat.name || '');
    setDescription(cat.description || '');
    setDisplayOrder(String(cat.displayOrder ?? 0));
    setIsActive(cat.isActive !== false);
    setImageFile(null);
    setImagePreview(cat.image?.thumbnailUrl || cat.image?.url || '');
    setModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Category name must be at least 2 characters');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('description', description.trim());
      formData.append('displayOrder', String(Number(displayOrder) || 0));
      formData.append('isActive', String(isActive));
      if (imageFile) {
        formData.append('image', imageFile);
      }

      if (editingCategory) {
        await updateAdminCategory(editingCategory._id, formData);
        toast.success(`Updated "${name.trim()}"`);
      } else {
        await createAdminCategory(formData);
        toast.success(`Created category "${name.trim()}"`);
      }

      setModalOpen(false);
      loadCategories();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (cat) => {
    try {
      await updateAdminCategory(cat._id, { isActive: !cat.isActive });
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
        <Btn onClick={openCreateModal}>
          <Plus size={14} /> Add Category
        </Btn>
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
            action={<Btn onClick={openCreateModal}>Add Category</Btn>}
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

                <button
                  type="button"
                  onClick={() => openEditModal(cat)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-soft-sand px-3 py-1.5 text-xs text-deep-chocolate hover:border-deep-chocolate"
                >
                  <Edit3 size={12} /> Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-deep-chocolate/50"
            onClick={() => !saving && setModalOpen(false)}
          />
          <form
            onSubmit={handleSaveCategory}
            className="relative w-full max-w-lg rounded-2xl border border-soft-sand bg-warm-ivory p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4"
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 text-muted-mocha hover:text-deep-chocolate"
            >
              <X size={18} />
            </button>

            <h2 className="font-display text-2xl text-deep-chocolate">
              {editingCategory ? 'Edit Category' : 'Add New Category'}
            </h2>

            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                Category Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Festive Anarkalis"
                className="w-full rounded-xl border border-soft-sand bg-white px-4 py-2.5 text-sm outline-none focus:border-champagne-beige"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short editorial description shown on storefront…"
                className="w-full rounded-xl border border-soft-sand bg-white px-4 py-2.5 text-sm outline-none focus:border-champagne-beige"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                  Display Order
                </label>
                <input
                  type="number"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                  className="w-full rounded-xl border border-soft-sand bg-white px-3.5 py-2 text-sm outline-none focus:border-champagne-beige"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-deep-chocolate pt-5">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-deep-chocolate"
                />
                Active on Storefront
              </label>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                Category Image (Optional)
              </label>
              <div className="flex items-center gap-4">
                {imagePreview && (
                  <SafeImage
                    src={imagePreview}
                    alt="Category preview"
                    className="h-16 w-16 rounded-xl object-cover border border-soft-sand"
                  />
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setImageFile(file);
                      setImagePreview(URL.createObjectURL(file));
                    }
                  }}
                  className="text-xs text-muted-mocha"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <Btn
                type="button"
                variant="secondary"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </Btn>
              <Btn type="submit" disabled={saving}>
                {saving
                  ? 'Saving…'
                  : editingCategory
                    ? 'Save Category'
                    : 'Create Category'}
              </Btn>
            </div>
          </form>
        </div>
      )}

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
              <Link to="/admin/products/new">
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

