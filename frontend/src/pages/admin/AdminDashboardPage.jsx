import {
  AlertTriangle,
  ArrowRight,
  Clock,
  IndianRupee,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Btn, ErrorMessage, SafeImage } from '../../components/ui';
import { getAdminDashboard } from '../../services/adminApi';

const formatPrice = (n = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);

const STATUS_BADGE = {
  placed: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  packed: 'bg-indigo-100 text-indigo-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-red-100 text-red-800',
  returned: 'bg-stone-200 text-stone-700',
};

const AdminDashboardPage = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminDashboard({ threshold: 5 });
      setDashboard(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading && !dashboard) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 rounded-xl shimmer" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl shimmer" />
          ))}
        </div>
        <div className="h-72 rounded-2xl shimmer" />
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="space-y-4">
        <ErrorMessage message={error} />
        <Btn onClick={loadDashboard}>Retry</Btn>
      </div>
    );
  }

  const metrics = dashboard?.metrics || {};
  const dailySales = dashboard?.salesOverview?.dailySales || [];
  const maxDailyRevenue = Math.max(
    1,
    ...dailySales.map((d) => Number(d.revenue || 0))
  );
  const statusBreakdown = dashboard?.salesOverview?.statusBreakdown || [];
  const lowStockProducts = dashboard?.lowStockProducts || [];
  const outOfStockProducts = dashboard?.outOfStockProducts || [];
  const recentOrders = dashboard?.recentOrders || [];

  const statCards = [
    {
      label: 'Total Products',
      value: metrics.totalProducts ?? 0,
      sub: `${metrics.activeProducts ?? 0} active · ${metrics.inactiveProducts ?? 0} inactive`,
      icon: Package,
      to: '/admin/products',
    },
    {
      label: 'Total Orders',
      value: metrics.totalOrders ?? 0,
      sub: `${metrics.pendingOrders ?? 0} awaiting fulfillment`,
      icon: ShoppingBag,
      to: '/admin/orders',
    },
    {
      label: 'Total Customers',
      value: metrics.totalCustomers ?? 0,
      sub: 'Registered shopper accounts',
      icon: Users,
      to: '/admin/orders',
    },
    {
      label: 'Total Revenue',
      value: formatPrice(metrics.totalRevenue ?? 0),
      sub: 'Net of cancelled & returned orders',
      icon: IndianRupee,
      to: '/admin/orders',
    },
    {
      label: 'Pending Orders',
      value: metrics.pendingOrders ?? 0,
      sub: 'Placed, confirmed, or packed',
      icon: Clock,
      to: '/admin/orders?status=placed',
    },
    {
      label: 'Low-Stock Alerts',
      value: (metrics.lowStockCount ?? 0) + (metrics.outOfStockCount ?? 0),
      sub: `${metrics.lowStockCount ?? 0} low · ${metrics.outOfStockCount ?? 0} out of stock`,
      icon: AlertTriangle,
      to: '/admin/inventory?filter=low',
      highlight: (metrics.lowStockCount ?? 0) + (metrics.outOfStockCount ?? 0) > 0,
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-muted-mocha">
            Atelier Overview
          </p>
          <h1 className="font-display text-3xl text-deep-chocolate mt-1">
            Admin Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Btn variant="secondary" onClick={loadDashboard} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </Btn>
          <Link to="/admin/categories/new">
            <Btn variant="secondary">
              <Plus size={14} />
              Add Category
            </Btn>
          </Link>
          <Link to="/admin/products/new">
            <Btn>
              <Plus size={14} />
              Add Product
            </Btn>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className={`group rounded-2xl border p-6 transition-all hover:shadow-md ${
                card.highlight
                  ? 'border-amber-300 bg-amber-50/70'
                  : 'border-soft-sand bg-white hover:border-champagne-beige'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-mocha">
                    {card.label}
                  </p>
                  <p className="mt-3 font-display text-3xl text-deep-chocolate">
                    {card.value}
                  </p>
                  <p className="mt-2 text-xs text-muted-mocha">{card.sub}</p>
                </div>
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    card.highlight
                      ? 'bg-amber-200/70 text-amber-900'
                      : 'bg-soft-sand/60 text-deep-chocolate group-hover:bg-champagne-beige/60'
                  }`}
                >
                  <Icon size={20} />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Sales Overview + Low-Stock Products */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* 7-day Sales Overview */}
        <div className="lg:col-span-2 rounded-2xl border border-soft-sand bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-xl text-deep-chocolate">
                Sales Overview (Last 7 Days)
              </h2>
              <p className="text-xs text-muted-mocha mt-0.5">
                Live revenue & order volume from MongoDB
              </p>
            </div>
            <span className="rounded-full bg-soft-sand/60 px-3 py-1 text-xs text-deep-chocolate font-medium">
              {formatPrice(
                dailySales.reduce((sum, d) => sum + Number(d.revenue || 0), 0)
              )}{' '}
              · 7d
            </span>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-48 pt-6 border-b border-soft-sand pb-3">
            {dailySales.map((day) => {
              const heightPct =
                day.revenue > 0
                  ? Math.max(12, Math.round((day.revenue / maxDailyRevenue) * 100))
                  : 4;
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center justify-end h-full gap-2 group"
                  title={`${day.label}: ${formatPrice(day.revenue)} (${day.orders} orders)`}
                >
                  <span className="text-[10px] text-muted-mocha opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    {day.revenue > 0 ? formatPrice(day.revenue) : '₹0'}
                  </span>
                  <div className="w-full max-w-[38px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-lg transition-all ${
                        day.revenue > 0
                          ? 'bg-deep-chocolate group-hover:bg-muted-mocha'
                          : 'bg-soft-sand/70'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-muted-mocha">{day.label}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {statusBreakdown
              .filter((s) => s.count > 0)
              .map((s) => (
                <span
                  key={s.status}
                  className={`rounded-full px-3 py-1 text-xs capitalize font-medium ${
                    STATUS_BADGE[s.status] || 'bg-soft-sand text-deep-chocolate'
                  }`}
                >
                  {s.status}: {s.count}
                </span>
              ))}
          </div>
        </div>

        {/* Low-Stock Products */}
        <div className="rounded-2xl border border-soft-sand bg-white p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl text-deep-chocolate">
              Stock Alerts
            </h2>
            <Link
              to="/admin/inventory?filter=low"
              className="text-xs text-muted-mocha hover:text-deep-chocolate flex items-center gap-1"
            >
              Manage <ArrowRight size={13} />
            </Link>
          </div>

          {outOfStockProducts.length === 0 && lowStockProducts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <p className="text-sm font-medium text-deep-chocolate">
                All stock levels healthy
              </p>
              <p className="text-xs text-muted-mocha mt-1">
                No variants at or below {dashboard?.lowStockThreshold ?? 5} units.
              </p>
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-72 pr-1">
              {outOfStockProducts.map((item) => (
                <Link
                  key={item._id}
                  to={`/admin/inventory?search=${encodeURIComponent(item.sku)}`}
                  className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50/60 p-3 hover:bg-red-50 transition-colors"
                >
                  <SafeImage
                    src={item.image?.thumbnailUrl || item.image?.url}
                    alt={item.name}
                    className="h-12 w-10 rounded-lg object-cover flex-shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-deep-chocolate truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-red-700 font-medium">
                      Out of stock (0 units)
                    </p>
                  </div>
                </Link>
              ))}

              {lowStockProducts.map((item) => (
                <Link
                  key={item._id}
                  to={`/admin/inventory?search=${encodeURIComponent(item.sku)}`}
                  className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3 hover:bg-amber-50 transition-colors"
                >
                  <SafeImage
                    src={item.image?.thumbnailUrl || item.image?.url}
                    alt={item.name}
                    className="h-12 w-10 rounded-lg object-cover flex-shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-deep-chocolate truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-amber-800">
                      {item.lowVariants?.length > 0
                        ? item.lowVariants
                            .map((v) => `${v.size}: ${v.stockQuantity}`)
                            .join(', ')
                        : `${item.totalStock} total left`}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl border border-soft-sand bg-white p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-xl text-deep-chocolate">
              Recent Orders
            </h2>
            <p className="text-xs text-muted-mocha mt-0.5">
              Latest customer purchases across the storefront
            </p>
          </div>
          <Link
            to="/admin/orders"
            className="text-xs uppercase tracking-[0.18em] text-muted-mocha hover:text-deep-chocolate flex items-center gap-1"
          >
            View All <ArrowRight size={13} />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="text-sm text-muted-mocha py-8 text-center">
            No orders recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-soft-sand text-[11px] uppercase tracking-[0.18em] text-muted-mocha">
                  <th className="py-3 pr-4">Order #</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Items</th>
                  <th className="py-3 pr-4">Total</th>
                  <th className="py-3 pr-4">Payment</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soft-sand/60">
                {recentOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-warm-ivory/60">
                    <td className="py-3.5 pr-4 font-medium text-deep-chocolate">
                      {order.orderNumber}
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="text-deep-chocolate">
                        {order.customerSnapshot?.name || 'Customer'}
                      </p>
                      <p className="text-xs text-muted-mocha">
                        {order.customerSnapshot?.email}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 text-muted-mocha">
                      {order.items?.reduce((s, i) => s + (i.quantity || 1), 0) || 0}{' '}
                      pcs
                    </td>
                    <td className="py-3.5 pr-4 font-medium text-deep-chocolate">
                      {formatPrice(order.totalAmount)}
                    </td>
                    <td className="py-3.5 pr-4 capitalize text-xs text-muted-mocha">
                      {order.paymentStatus}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-xs capitalize font-medium ${
                          STATUS_BADGE[order.orderStatus] ||
                          'bg-soft-sand text-deep-chocolate'
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </td>
                    <td className="py-3.5 text-xs text-muted-mocha whitespace-nowrap">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboardPage;

