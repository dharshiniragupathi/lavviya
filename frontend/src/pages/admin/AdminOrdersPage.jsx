import { Eye, Search, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSearchParams } from 'react-router-dom';
import { Btn, EmptyState, ErrorMessage, SafeImage } from '../../components/ui';
import { getAdminOrders, updateAdminOrderStatus } from '../../services/adminApi';

const ORDER_STATUSES = [
  'placed',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
];

const PAYMENT_STATUSES = [
  'pending',
  'paid',
  'failed',
  'refunded',
  'partially_refunded',
];

const formatPrice = (n = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);

const AdminOrdersPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const statusFilter = searchParams.get('status') || '';
  const page = Number(searchParams.get('page') || 1);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminOrders({
        orderStatus: statusFilter,
        search: searchParams.get('search') || '',
        page,
        limit: 20,
      });
      setOrders(res.data?.orders || []);
      setPagination(res.data?.pagination || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchParams, page]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const updateParam = (key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      next.set('page', '1');
      return next;
    });
  };

  const handleStatusChange = async (orderId, payload) => {
    try {
      const res = await updateAdminOrderStatus(orderId, payload);
      const updated = res.data?.order;
      setOrders((prev) => prev.map((o) => (o._id === orderId ? updated : o)));
      if (selectedOrder?._id === orderId) {
        setSelectedOrder(updated);
      }
      toast.success('Order status updated');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="text-xs uppercase tracking-[0.28em] text-muted-mocha">
          Fulfillment
        </p>
        <h1 className="font-display text-3xl text-deep-chocolate mt-1">
          Orders
        </h1>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-soft-sand bg-white p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParam('search', searchInput.trim());
            }}
            className="md:col-span-8 flex gap-2"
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
                placeholder="Search by order #, customer name, or email…"
                className="w-full rounded-xl border border-soft-sand bg-warm-ivory/40 pl-10 pr-3 py-2.5 text-sm outline-none focus:border-champagne-beige"
              />
            </div>
            <Btn type="submit" variant="secondary" className="px-4 py-2.5">
              Search
            </Btn>
          </form>

          <select
            value={statusFilter}
            onChange={(e) => updateParam('status', e.target.value)}
            className="md:col-span-4 rounded-xl border border-soft-sand bg-warm-ivory/40 px-3 py-2.5 text-sm capitalize outline-none"
          >
            <option value="">All Order Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s} className="capitalize">
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <ErrorMessage message={error} />}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 rounded-2xl shimmer" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-soft-sand bg-white p-6">
          <EmptyState
            title="No orders found"
            description="Orders placed by customers will appear here."
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-soft-sand bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-soft-sand bg-soft-sand/25 text-[11px] uppercase tracking-[0.18em] text-muted-mocha">
                  <th className="py-3.5 px-4">Order #</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4">Order Status</th>
                  <th className="py-3.5 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soft-sand/60">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-warm-ivory/40">
                    <td className="py-3.5 px-4 font-medium text-deep-chocolate">
                      <p>{order.orderNumber}</p>
                      <p className="text-[11px] text-muted-mocha">
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-deep-chocolate">
                        {order.customerSnapshot?.name}
                      </p>
                      <p className="text-xs text-muted-mocha">
                        {order.customerSnapshot?.email}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-deep-chocolate">
                      {formatPrice(order.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={order.paymentStatus}
                        onChange={(e) =>
                          handleStatusChange(order._id, {
                            paymentStatus: e.target.value,
                          })
                        }
                        className="rounded-lg border border-soft-sand bg-white px-2.5 py-1 text-xs capitalize outline-none"
                      >
                        {PAYMENT_STATUSES.map((ps) => (
                          <option key={ps} value={ps}>
                            {ps.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={order.orderStatus}
                        onChange={(e) =>
                          handleStatusChange(order._id, {
                            orderStatus: e.target.value,
                          })
                        }
                        className="rounded-lg border border-soft-sand bg-white px-2.5 py-1 text-xs capitalize outline-none"
                      >
                        {ORDER_STATUSES.map((os) => (
                          <option key={os} value={os}>
                            {os}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex items-center gap-1 rounded-lg border border-soft-sand px-3 py-1.5 text-xs text-deep-chocolate hover:border-deep-chocolate"
                      >
                        <Eye size={13} /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-soft-sand px-4 py-3 text-xs text-muted-mocha">
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex gap-2">
                <Btn
                  variant="secondary"
                  className="px-4 py-1.5"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => updateParam('page', String(page - 1))}
                >
                  Previous
                </Btn>
                <Btn
                  variant="secondary"
                  className="px-4 py-1.5"
                  disabled={!pagination.hasNextPage}
                  onClick={() => updateParam('page', String(page + 1))}
                >
                  Next
                </Btn>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-deep-chocolate/50"
            onClick={() => setSelectedOrder(null)}
          />
          <div className="relative w-full max-w-xl rounded-2xl border border-soft-sand bg-warm-ivory p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="absolute right-4 top-4 text-muted-mocha hover:text-deep-chocolate"
            >
              <X size={18} />
            </button>

            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-muted-mocha">
                Order Details
              </p>
              <h2 className="font-display text-2xl text-deep-chocolate mt-1">
                {selectedOrder.orderNumber}
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 rounded-xl border border-soft-sand bg-white p-4 text-xs">
              <div>
                <p className="uppercase tracking-widest text-muted-mocha mb-1">
                  Customer
                </p>
                <p className="font-medium text-deep-chocolate">
                  {selectedOrder.customerSnapshot?.name}
                </p>
                <p className="text-muted-mocha">
                  {selectedOrder.customerSnapshot?.email}
                </p>
                <p className="text-muted-mocha">
                  {selectedOrder.customerSnapshot?.phone}
                </p>
              </div>
              <div>
                <p className="uppercase tracking-widest text-muted-mocha mb-1">
                  Delivery Address
                </p>
                <p className="font-medium text-deep-chocolate">
                  {selectedOrder.deliveryAddressSnapshot?.recipientName}
                </p>
                <p className="text-muted-mocha">
                  {selectedOrder.deliveryAddressSnapshot?.line1}
                  {selectedOrder.deliveryAddressSnapshot?.line2
                    ? `, ${selectedOrder.deliveryAddressSnapshot.line2}`
                    : ''}
                </p>
                <p className="text-muted-mocha">
                  {selectedOrder.deliveryAddressSnapshot?.city},{' '}
                  {selectedOrder.deliveryAddressSnapshot?.state}{' '}
                  {selectedOrder.deliveryAddressSnapshot?.postalCode}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {(selectedOrder.items || []).map((item, idx) => (
                <div
                  key={item._id || idx}
                  className="flex items-center justify-between gap-3 rounded-xl border border-soft-sand bg-white p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.productName}
                      className="h-12 w-10 rounded-lg object-cover border border-soft-sand"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-deep-chocolate truncate">
                        {item.productName}
                      </p>
                      <p className="text-xs text-muted-mocha">
                        Size {item.variantDetails?.size} ·{' '}
                        {item.variantDetails?.colourName} · Qty {item.quantity}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-deep-chocolate">
                    {formatPrice(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-soft-sand bg-white p-4 flex justify-between text-sm font-semibold text-deep-chocolate">
              <span>Order Total</span>
              <span>{formatPrice(selectedOrder.totalAmount)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrdersPage;

