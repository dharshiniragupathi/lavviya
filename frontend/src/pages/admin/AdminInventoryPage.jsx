import {
  AlertTriangle,
  Check,
  History,
  Minus,
  Package,
  Plus,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useSearchParams } from 'react-router-dom';
import { Btn, EmptyState, ErrorMessage, SafeImage } from '../../components/ui';
import {
  getAdminCategories,
  getAdminInventory,
  getAdminInventoryHistory,
  updateAdminProductStock,
} from '../../services/adminApi';

const STATUS_STYLES = {
  in_stock: 'bg-emerald-100 text-emerald-800',
  low_stock: 'bg-amber-100 text-amber-800',
  out_of_stock: 'bg-red-100 text-red-700',
};

const STATUS_LABELS = {
  in_stock: 'In Stock',
  low_stock: 'Low Stock',
  out_of_stock: 'Out of Stock',
};

const AdminInventoryPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'history' ? 'history' : 'levels'
  );

  // Stock levels state
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({});
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const filter = searchParams.get('filter') || 'all';
  const category = searchParams.get('category') || '';

  // Per-variant draft edits: { [productId]: { [sku]: number } }
  const [drafts, setDrafts] = useState({});
  const [reasons, setReasons] = useState({});
  const [savingProductId, setSavingProductId] = useState(null);

  // Inventory history state
  const [logs, setLogs] = useState([]);
  const [historyPagination, setHistoryPagination] = useState({});
  const [historyPage, setHistoryPage] = useState(1);
  const [historySearch, setHistorySearch] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [invRes, catRes] = await Promise.all([
        getAdminInventory({
          filter,
          category,
          search: searchParams.get('search') || '',
          threshold: 5,
        }),
        getAdminCategories(),
      ]);
      const loadedItems = invRes.data?.items || [];
      setItems(loadedItems);
      setSummary(invRes.data?.summary || {});
      setCategories(catRes.data?.categories || []);

      const initialDrafts = {};
      loadedItems.forEach((p) => {
        initialDrafts[p._id] = {};
        (p.variants || []).forEach((v) => {
          initialDrafts[p._id][v.sku] = Number(v.stockQuantity || 0);
        });
      });
      setDrafts(initialDrafts);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter, category, searchParams]);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await getAdminInventoryHistory({
        page: historyPage,
        limit: 20,
        search: historySearch,
      });
      setLogs(res.data?.logs || []);
      setHistoryPagination(res.data?.pagination || {});
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoadingHistory(false);
    }
  }, [historyPage, historySearch]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  useEffect(() => {
    if (activeTab === 'history') {
      loadHistory();
    }
  }, [activeTab, loadHistory]);

  const updateParam = (key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });
  };

  const setVariantQty = (productId, sku, value) => {
    const clamped = Math.max(0, parseInt(value || '0', 10) || 0);
    setDrafts((prev) => ({
      ...prev,
      [productId]: {
        ...(prev[productId] || {}),
        [sku]: clamped,
      },
    }));
  };

  const hasUnsavedChanges = (product) => {
    const productDraft = drafts[product._id] || {};
    return (product.variants || []).some(
      (v) => Number(productDraft[v.sku]) !== Number(v.stockQuantity || 0)
    );
  };

  const handleSaveProductStock = async (product) => {
    const productDraft = drafts[product._id] || {};
    const updates = [];

    for (const v of product.variants || []) {
      const qty = Number(productDraft[v.sku]);
      if (!Number.isInteger(qty) || qty < 0) {
        toast.error(`Stock for ${v.sku} cannot be negative`);
        return;
      }
      updates.push({
        variantId: v._id,
        variantSku: v.sku,
        stockQuantity: qty,
      });
    }

    setSavingProductId(product._id);
    try {
      await updateAdminProductStock(product._id, {
        updates,
        reason: reasons[product._id] || 'Inventory stock adjustment',
      });
      toast.success(`Saved stock updates for "${product.name}"`);
      await loadInventory();
      if (activeTab === 'history') {
        await loadHistory();
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProductId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-muted-mocha">
            Stock Control
          </p>
          <h1 className="font-display text-3xl text-deep-chocolate mt-1">
            Inventory Management
          </h1>
        </div>

        <div className="inline-flex rounded-full border border-soft-sand bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab('levels')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
              activeTab === 'levels'
                ? 'bg-deep-chocolate text-warm-ivory'
                : 'text-muted-mocha hover:text-deep-chocolate'
            }`}
          >
            <Package size={13} /> Stock Levels
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
              activeTab === 'history'
                ? 'bg-deep-chocolate text-warm-ivory'
                : 'text-muted-mocha hover:text-deep-chocolate'
            }`}
          >
            <History size={13} /> Inventory History
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-soft-sand bg-white p-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-mocha">
            Total Variants
          </p>
          <p className="font-display text-2xl text-deep-chocolate mt-1">
            {summary.totalVariants ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-soft-sand bg-white p-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-mocha">
            Total Units
          </p>
          <p className="font-display text-2xl text-deep-chocolate mt-1">
            {summary.totalUnits ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-amber-800">
            Low Stock (≤{summary.threshold ?? 5})
          </p>
          <p className="font-display text-2xl text-amber-900 mt-1">
            {summary.lowStockVariants ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-red-700">
            Out of Stock
          </p>
          <p className="font-display text-2xl text-red-800 mt-1">
            {summary.outOfStockVariants ?? 0}
          </p>
        </div>
      </div>

      {activeTab === 'levels' ? (
        <>
          {/* Filters */}
          <div className="rounded-2xl border border-soft-sand bg-white p-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateParam('search', searchInput.trim());
                }}
                className="md:col-span-6 flex gap-2"
              >
                <div className="relative flex-1">
                  <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-mocha"
                  />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search product or variant SKU…"
                    className="w-full rounded-xl border border-soft-sand bg-warm-ivory/40 pl-10 pr-3 py-2.5 text-sm outline-none focus:border-champagne-beige"
                  />
                </div>
                <Btn type="submit" variant="secondary" className="px-4 py-2.5">
                  Search
                </Btn>
              </form>

              <select
                value={category}
                onChange={(e) => updateParam('category', e.target.value)}
                className="md:col-span-3 rounded-xl border border-soft-sand bg-warm-ivory/40 px-3 py-2.5 text-sm outline-none"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <select
                value={filter}
                onChange={(e) => updateParam('filter', e.target.value)}
                className="md:col-span-3 rounded-xl border border-soft-sand bg-warm-ivory/40 px-3 py-2.5 text-sm outline-none"
              >
                <option value="all">All Stock Levels</option>
                <option value="low">Low Stock Only</option>
                <option value="out">Out of Stock Only</option>
                <option value="in">Healthy Stock Only</option>
              </select>
            </div>
          </div>

          {error && <ErrorMessage message={error} />}

          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-44 rounded-2xl shimmer" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-soft-sand bg-white p-6">
              <EmptyState
                title="No matching inventory items"
                description="Try switching stock filters or adding a new product."
              />
            </div>
          ) : (
            <div className="space-y-5">
              {items.map((product) => {
                const dirty = hasUnsavedChanges(product);
                const isSaving = savingProductId === product._id;

                return (
                  <div
                    key={product._id}
                    className="rounded-2xl border border-soft-sand bg-white p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-soft-sand/70 pb-4">
                      <div className="flex items-center gap-3.5">
                        <SafeImage
                          src={product.image?.thumbnailUrl || product.image?.url}
                          alt={product.name}
                          className="h-14 w-11 rounded-lg object-cover border border-soft-sand"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/admin/products/${product._id}/edit`}
                              className="font-display text-lg text-deep-chocolate hover:text-muted-mocha"
                            >
                              {product.name}
                            </Link>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                STATUS_STYLES[product.stockStatus]
                              }`}
                            >
                              {STATUS_LABELS[product.stockStatus]}
                            </span>
                          </div>
                          <p className="text-xs text-muted-mocha mt-0.5">
                            SKU: {product.sku} · {product.category?.name || 'Uncategorized'} · Total:{' '}
                            <strong className="text-deep-chocolate">
                              {product.totalStock}
                            </strong>{' '}
                            units
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={reasons[product._id] || ''}
                          onChange={(e) =>
                            setReasons((prev) => ({
                              ...prev,
                              [product._id]: e.target.value,
                            }))
                          }
                          placeholder="Reason (optional)"
                          className="rounded-xl border border-soft-sand px-3 py-2 text-xs outline-none focus:border-champagne-beige"
                        />
                        <Btn
                          type="button"
                          disabled={!dirty || isSaving}
                          onClick={() => handleSaveProductStock(product)}
                          className="px-5 py-2"
                        >
                          <Check size={13} />
                          {isSaving ? 'Saving…' : 'Save Stock'}
                        </Btn>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {(product.variants || []).map((v) => {
                        const draftQty =
                          drafts[product._id]?.[v.sku] ?? v.stockQuantity ?? 0;
                        const isLow =
                          draftQty > 0 && draftQty <= (summary.threshold ?? 5);
                        const isOut = draftQty === 0;

                        return (
                          <div
                            key={v.sku}
                            className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                              isOut
                                ? 'border-red-200 bg-red-50/40'
                                : isLow
                                  ? 'border-amber-200 bg-amber-50/40'
                                  : 'border-soft-sand bg-warm-ivory/40'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="h-3 w-3 rounded-full border border-deep-chocolate/20 flex-shrink-0"
                                  style={{
                                    backgroundColor: v.colour?.hex || '#301A0D',
                                  }}
                                />
                                <p className="text-sm font-medium text-deep-chocolate truncate">
                                  {v.size} · {v.colour?.name}
                                </p>
                              </div>
                              <p className="text-[11px] text-muted-mocha truncate mt-0.5">
                                {v.sku}
                              </p>
                              {(isOut || isLow) && (
                                <p
                                  className={`mt-1 inline-flex items-center gap-1 text-[10px] font-medium ${
                                    isOut ? 'text-red-700' : 'text-amber-800'
                                  }`}
                                >
                                  <AlertTriangle size={10} />
                                  {isOut ? 'Out of stock' : 'Low stock'}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center rounded-full border border-soft-sand bg-white">
                              <button
                                type="button"
                                onClick={() =>
                                  setVariantQty(
                                    product._id,
                                    v.sku,
                                    Math.max(0, draftQty - 1)
                                  )
                                }
                                disabled={draftQty <= 0}
                                className="h-8 w-8 flex items-center justify-center text-muted-mocha hover:text-deep-chocolate disabled:opacity-30"
                                aria-label={`Decrease ${v.sku}`}
                              >
                                <Minus size={12} />
                              </button>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={draftQty}
                                onChange={(e) =>
                                  setVariantQty(product._id, v.sku, e.target.value)
                                }
                                className="w-12 text-center text-xs font-semibold text-deep-chocolate outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setVariantQty(product._id, v.sku, draftQty + 1)
                                }
                                className="h-8 w-8 flex items-center justify-center text-muted-mocha hover:text-deep-chocolate"
                                aria-label={`Increase ${v.sku}`}
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Inventory History Tab */
        <div className="space-y-4">
          <div className="rounded-2xl border border-soft-sand bg-white p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setHistoryPage(1);
                loadHistory();
              }}
              className="flex gap-2 max-w-md"
            >
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Filter logs by product, SKU, or reason…"
                className="flex-1 rounded-xl border border-soft-sand bg-warm-ivory/40 px-3.5 py-2 text-sm outline-none focus:border-champagne-beige"
              />
              <Btn type="submit" variant="secondary" className="px-4 py-2">
                Filter
              </Btn>
            </form>
          </div>

          <div className="rounded-2xl border border-soft-sand bg-white overflow-hidden">
            {loadingHistory ? (
              <div className="p-6 space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-12 rounded-xl shimmer" />
                ))}
              </div>
            ) : logs.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No inventory changes logged yet"
                  description="Stock updates will automatically record an audit trail here."
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-soft-sand bg-soft-sand/25 text-[11px] uppercase tracking-[0.18em] text-muted-mocha">
                        <th className="py-3 px-4">Time</th>
                        <th className="py-3 px-4">Product / Variant</th>
                        <th className="py-3 px-4">Change</th>
                        <th className="py-3 px-4">Reason</th>
                        <th className="py-3 px-4">Updated By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-soft-sand/60">
                      {logs.map((log) => (
                        <tr key={log._id}>
                          <td className="py-3 px-4 text-xs text-muted-mocha whitespace-nowrap">
                            {new Date(log.createdAt).toLocaleString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-medium text-deep-chocolate">
                              {log.productName}
                            </p>
                            <p className="text-xs text-muted-mocha">
                              {log.variantSku} · {log.size} {log.colourName}
                            </p>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="text-muted-mocha">
                              {log.previousQuantity} →{' '}
                            </span>
                            <strong className="text-deep-chocolate">
                              {log.newQuantity}
                            </strong>{' '}
                            <span
                              className={`ml-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                                log.delta > 0
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {log.delta > 0 ? `+${log.delta}` : log.delta}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-muted-mocha">
                            {log.reason}
                          </td>
                          <td className="py-3 px-4 text-xs text-deep-chocolate">
                            {log.updatedByName}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {historyPagination.totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-soft-sand px-4 py-3 text-xs text-muted-mocha">
                    <span>
                      Page {historyPagination.page} of{' '}
                      {historyPagination.totalPages}
                    </span>
                    <div className="flex gap-2">
                      <Btn
                        variant="secondary"
                        className="px-4 py-1.5"
                        disabled={!historyPagination.hasPrevPage}
                        onClick={() => setHistoryPage((p) => p - 1)}
                      >
                        Previous
                      </Btn>
                      <Btn
                        variant="secondary"
                        className="px-4 py-1.5"
                        disabled={!historyPagination.hasNextPage}
                        onClick={() => setHistoryPage((p) => p + 1)}
                      >
                        Next
                      </Btn>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminInventoryPage;

