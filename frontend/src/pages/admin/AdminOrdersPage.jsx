import {
  CheckSquare,
  Eye,
  Package,
  Printer,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useSearchParams } from 'react-router-dom';
import { Btn, EmptyState, ErrorMessage, SafeImage } from '../../components/ui';
import {
  getAdminOrderDetails,
  getAdminOrders,
  updateAdminOrderPacking,
  updateAdminOrderStatus,
} from '../../services/adminApi';

const ORDER_STATUSES = [
  'placed',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
];

const PAYMENT_BADGE_STYLES = {
  paid: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  captured: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  failed: 'bg-red-100 text-red-800 border-red-200',
  refunded: 'bg-slate-100 text-slate-700 border-slate-200',
  partially_refunded: 'bg-slate-100 text-slate-700 border-slate-200',
};

const formatPrice = (n = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '—';

const getTotalItemCount = (items = []) =>
  items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

const AdminOrdersPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState(
    searchParams.get('search') || ''
  );

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [savingPacking, setSavingPacking] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [checklist, setChecklist] = useState({});
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');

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

  const hydrateModalState = (order) => {
    setSelectedOrder(order);
    const map = {};
    for (const item of order.items || []) {
      map[String(item._id)] = Boolean(item.packed);
    }
    setChecklist(map);
    setCourierName(order.dispatchDetails?.courierName || '');
    setTrackingNumber(order.dispatchDetails?.trackingNumber || '');
  };

  const handleOpenOrder = async (orderId) => {
    setDetailLoading(true);
    try {
      const res = await getAdminOrderDetails(orderId);
      hydrateModalState(res.data.order);
    } catch (err) {
      toast.error(err.message || 'Failed to load order details');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusChange = async (orderId, orderStatus) => {
    setUpdatingStatus(true);
    try {
      const res = await updateAdminOrderStatus(orderId, { orderStatus });
      const updated = res.data.order;
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? { ...o, ...updated } : o))
      );
      if (selectedOrder?._id === orderId) {
        hydrateModalState(updated);
      }
      toast.success(`Order marked as ${orderStatus}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSavePacking = async () => {
    if (!selectedOrder) return;
    setSavingPacking(true);
    try {
      const itemsChecklist = (selectedOrder.items || []).map((item) => ({
        itemId: item._id,
        packed: Boolean(checklist[String(item._id)]),
      }));
      const res = await updateAdminOrderPacking(selectedOrder._id, {
        itemsChecklist,
        courierName,
        trackingNumber,
      });
      hydrateModalState(res.data.order);
      setOrders((prev) =>
        prev.map((o) =>
          o._id === selectedOrder._id ? { ...o, ...res.data.order } : o
        )
      );
      toast.success('Packing & dispatch details saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPacking(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (searchInput.trim()) next.set('search', searchInput.trim());
    else next.delete('search');
    next.set('page', '1');
    setSearchParams(next);
  };

  const setStatusFilter = (status) => {
    const next = new URLSearchParams(searchParams);
    if (status) next.set('status', status);
    else next.delete('status');
    next.set('page', '1');
    setSearchParams(next);
  };

  const canDispatch = (order) =>
    order?.paymentStatus === 'paid' && order?.orderStatus !== 'cancelled';

  const allItemsPacked =
    selectedOrder?.items?.length > 0 &&
    selectedOrder.items.every((item) => Boolean(checklist[String(item._id)]));

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <p className="text-xs uppercase tracking-[0.26em] text-muted-mocha">
          Fulfillment & Dispatch
        </p>
        <h1 className="font-display text-3xl text-deep-chocolate mt-1">
          Orders
        </h1>
      </div>

      {/* Filters */}
      <div className="print:hidden flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-soft-sand bg-white p-4">
        <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-mocha"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search order #, customer name, or email…"
            className="w-full rounded-xl border border-soft-sand pl-10 pr-4 py-2 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
          />
        </form>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setStatusFilter('')}
            className={`rounded-full px-3.5 py-1.5 text-xs uppercase tracking-wider border ${
              !statusFilter
                ? 'bg-deep-chocolate text-warm-ivory border-deep-chocolate'
                : 'border-soft-sand text-muted-mocha'
            }`}
          >
            All
          </button>
          {ORDER_STATUSES.map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`rounded-full px-3.5 py-1.5 text-xs uppercase tracking-wider border capitalize ${
                statusFilter === status
                  ? 'bg-deep-chocolate text-warm-ivory border-deep-chocolate'
                  : 'border-soft-sand text-muted-mocha'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <ErrorMessage message={error} />
      ) : loading ? (
        <div className="h-64 rounded-2xl shimmer" />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders found"
          description="Customer orders will appear here once placed."
        />
      ) : (
        <div className="print:hidden rounded-2xl border border-soft-sand bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-soft-sand/40 text-xs uppercase tracking-wider text-muted-mocha">
                <tr>
                  <th className="py-3.5 px-4 text-left">Order</th>
                  <th className="py-3.5 px-4 text-left">Customer</th>
                  <th className="py-3.5 px-4 text-left">Products</th>
                  <th className="py-3.5 px-4 text-left">Total</th>
                  <th className="py-3.5 px-4 text-left">Payment</th>
                  <th className="py-3.5 px-4 text-left">Order Status</th>
                  <th className="py-3.5 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soft-sand/70">
                {orders.map((order) => {
                  const totalQty = getTotalItemCount(order.items);
                  const firstItem = order.items?.[0];
                  const extraCount = (order.items?.length || 0) - 1;
                  const dispatchAllowed = canDispatch(order);

                  return (
                    <tr
                      key={order._id}
                      className="hover:bg-warm-ivory/60 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-deep-chocolate">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-muted-mocha">
                          {new Date(order.createdAt).toLocaleDateString('en-IN')}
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
                      <td className="py-3.5 px-4">
                        <p className="text-deep-chocolate font-medium line-clamp-1 max-w-[200px]">
                          {firstItem?.productName || '—'}
                          {extraCount > 0 ? ` +${extraCount} more` : ''}
                        </p>
                        <p className="text-xs text-muted-mocha">
                          {totalQty} {totalQty === 1 ? 'item' : 'items'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-deep-chocolate">
                        {formatPrice(order.totalAmount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                            PAYMENT_BADGE_STYLES[order.paymentStatus] ||
                            'bg-soft-sand/40 text-deep-chocolate border-soft-sand'
                          }`}
                        >
                          {order.paymentStatus?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={order.orderStatus}
                          onChange={(e) =>
                            handleStatusChange(order._id, e.target.value)
                          }
                          className="rounded-lg border border-soft-sand bg-warm-ivory/60 px-2.5 py-1 text-xs capitalize text-deep-chocolate outline-none"
                        >
                          {ORDER_STATUSES.map((s) => {
                            const requiresPaid = [
                              'packed',
                              'shipped',
                              'delivered',
                            ].includes(s);
                            return (
                              <option
                                key={s}
                                value={s}
                                disabled={requiresPaid && !dispatchAllowed}
                              >
                                {s}
                              </option>
                            );
                          })}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleOpenOrder(order._id)}
                          disabled={detailLoading}
                          className="inline-flex items-center gap-1 rounded-full border border-soft-sand px-3 py-1 text-xs text-deep-chocolate hover:bg-soft-sand/50"
                        >
                          <Eye size={13} /> View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="print:hidden flex items-center justify-center gap-3">
          <Btn
            variant="secondary"
            disabled={!pagination.hasPrevPage}
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.set('page', String(page - 1));
              setSearchParams(next);
            }}
          >
            Previous
          </Btn>
          <span className="text-xs text-muted-mocha">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <Btn
            variant="secondary"
            disabled={!pagination.hasNextPage}
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.set('page', String(page + 1));
              setSearchParams(next);
            }}
          >
            Next
          </Btn>
        </div>
      )}

      {/* Comprehensive Order Details & Packing Slip Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-deep-chocolate/50 p-3 sm:p-6 print:static print:bg-white print:p-0">
          <div className="w-full max-w-4xl rounded-2xl bg-warm-ivory shadow-2xl max-h-[92vh] overflow-y-auto print:max-h-none print:shadow-none print:rounded-none print:bg-white">
            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-soft-sand bg-warm-ivory px-6 py-4 print:static print:bg-white">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-muted-mocha">
                  LAAVIYA Packing Slip & Order Details
                </p>
                <div className="flex flex-wrap items-center gap-2.5 mt-1">
                  <h2 className="font-display text-2xl text-deep-chocolate">
                    {selectedOrder.orderNumber}
                  </h2>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                      PAYMENT_BADGE_STYLES[selectedOrder.paymentStatus] ||
                      'bg-soft-sand/40 text-deep-chocolate border-soft-sand'
                    }`}
                  >
                    Payment: {selectedOrder.paymentStatus}
                  </span>
                  <span className="rounded-full border border-soft-sand bg-white px-2.5 py-0.5 text-[11px] font-medium capitalize text-deep-chocolate">
                    Status: {selectedOrder.orderStatus}
                  </span>
                </div>
                <p className="text-xs text-muted-mocha mt-1">
                  Placed on {formatDateTime(selectedOrder.createdAt)}
                </p>
              </div>

              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-soft-sand bg-white px-4 py-2 text-xs font-medium text-deep-chocolate hover:border-deep-chocolate"
                >
                  <Printer size={14} /> Print Packing Slip
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-full p-2 text-muted-mocha hover:bg-soft-sand/50"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Customer & Delivery + Payment Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Customer & Shipping */}
                <div className="rounded-xl border border-soft-sand bg-white p-5 space-y-2 text-sm">
                  <p className="text-xs uppercase tracking-[0.2em] font-medium text-muted-mocha">
                    Customer & Delivery Address
                  </p>
                  <p className="font-medium text-deep-chocolate">
                    {selectedOrder.customerSnapshot?.name}
                  </p>
                  <p className="text-xs text-muted-mocha">
                    {selectedOrder.customerSnapshot?.email} ·{' '}
                    {selectedOrder.customerSnapshot?.phone ||
                      selectedOrder.deliveryAddressSnapshot?.phone}
                  </p>
                  <div className="pt-2 border-t border-soft-sand/70 text-xs text-warm-charcoal/85 space-y-0.5">
                    <p className="font-medium text-deep-chocolate">
                      {selectedOrder.deliveryAddressSnapshot?.recipientName}
                    </p>
                    <p>
                      {selectedOrder.deliveryAddressSnapshot?.line1}
                      {selectedOrder.deliveryAddressSnapshot?.line2
                        ? `, ${selectedOrder.deliveryAddressSnapshot.line2}`
                        : ''}
                    </p>
                    <p>
                      {selectedOrder.deliveryAddressSnapshot?.city},{' '}
                      {selectedOrder.deliveryAddressSnapshot?.state} –{' '}
                      {selectedOrder.deliveryAddressSnapshot?.postalCode}
                    </p>
                    <p>{selectedOrder.deliveryAddressSnapshot?.country || 'India'}</p>
                    {selectedOrder.deliveryInstructions && (
                      <p className="pt-1 italic text-muted-mocha">
                        Delivery Note: "{selectedOrder.deliveryInstructions}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Read-Only Payment Information */}
                <div className="rounded-xl border border-soft-sand bg-white p-5 space-y-2 text-xs">
                  <p className="text-xs uppercase tracking-[0.2em] font-medium text-muted-mocha">
                    Payment Details (Read-Only)
                  </p>
                  <div className="space-y-1.5 text-warm-charcoal/85">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{formatPrice(selectedOrder.subtotal)}</span>
                    </div>
                    {selectedOrder.discount?.amount > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>
                          Discount ({selectedOrder.discount.code || 'COUPON'})
                        </span>
                        <span>-{formatPrice(selectedOrder.discount.amount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span>
                        {selectedOrder.shippingAmount === 0
                          ? 'Free'
                          : formatPrice(selectedOrder.shippingAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-soft-sand pt-1.5 text-sm font-semibold text-deep-chocolate">
                      <span>Final Paid Amount</span>
                      <span>{formatPrice(selectedOrder.totalAmount)}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-soft-sand/70 space-y-1 text-muted-mocha">
                    <p>
                      Method:{' '}
                      <span className="text-deep-chocolate capitalize font-medium">
                        {selectedOrder.paymentInfo?.gateway || 'Razorpay'}
                      </span>
                    </p>
                    <p>
                      Razorpay Order ID:{' '}
                      <span className="font-mono text-deep-chocolate">
                        {selectedOrder.paymentInfo?.razorpayOrderId || '—'}
                      </span>
                    </p>
                    <p>
                      Razorpay Payment ID:{' '}
                      <span className="font-mono text-deep-chocolate">
                        {selectedOrder.paymentInfo?.razorpayPaymentId || '—'}
                      </span>
                    </p>
                    <p>
                      Verified At:{' '}
                      <span className="text-deep-chocolate">
                        {formatDateTime(selectedOrder.paymentInfo?.verifiedAt)}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Ordered Products & Packing Checklist */}
              <div className="rounded-xl border border-soft-sand bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] font-medium text-muted-mocha flex items-center gap-1.5">
                      <CheckSquare size={14} /> Packing Checklist
                    </p>
                    <p className="text-xs text-muted-mocha mt-0.5">
                      Total items to pack:{' '}
                      <strong className="text-deep-chocolate">
                        {getTotalItemCount(selectedOrder.items)}
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {(selectedOrder.items || []).map((item) => {
                    const itemId = String(item._id);
                    const isChecked = Boolean(checklist[itemId]);

                    return (
                      <label
                        key={itemId}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                          isChecked
                            ? 'border-emerald-300 bg-emerald-50/40'
                            : 'border-soft-sand hover:border-champagne-beige'
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) =>
                              setChecklist((prev) => ({
                                ...prev,
                                [itemId]: e.target.checked,
                              }))
                            }
                            className="mt-1 h-4 w-4 accent-deep-chocolate print:hidden"
                          />
                          <SafeImage
                            src={item.imageUrl}
                            alt={item.productName}
                            className="h-16 w-12 rounded-lg object-cover border border-soft-sand flex-shrink-0"
                          />
                          <div className="space-y-0.5 text-xs">
                            <p className="text-sm font-medium text-deep-chocolate">
                              {item.productName}
                            </p>
                            <p className="text-muted-mocha">
                              Product SKU: {item.productSku || '—'} · Variant SKU:{' '}
                              <span className="font-mono text-deep-chocolate">
                                {item.variantSku}
                              </span>
                            </p>
                            <p className="text-muted-mocha">
                              Size: <strong>{item.variantDetails?.size}</strong> ·
                              Colour:{' '}
                              <strong>{item.variantDetails?.colourName}</strong> ·
                              Qty: <strong>{item.quantity}</strong>
                            </p>
                          </div>
                        </div>

                        <div className="text-right text-xs">
                          <p className="text-muted-mocha">
                            {formatPrice(item.priceAtPurchase)} × {item.quantity}
                          </p>
                          <p className="text-sm font-semibold text-deep-chocolate">
                            {formatPrice(item.lineTotal)}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Dispatch & Status Controls */}
              <div className="print:hidden rounded-xl border border-soft-sand bg-white p-5 space-y-4">
                <p className="text-xs uppercase tracking-[0.2em] font-medium text-muted-mocha flex items-center gap-1.5">
                  <Truck size={14} /> Dispatch & Tracking
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-muted-mocha mb-1">
                      Courier Name
                    </label>
                    <input
                      type="text"
                      value={courierName}
                      onChange={(e) => setCourierName(e.target.value)}
                      placeholder="e.g., Delhivery, Blue Dart"
                      className="w-full rounded-xl border border-soft-sand px-3.5 py-2 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-mocha mb-1">
                      Tracking Number / AWB
                    </label>
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="e.g., DEL123456789"
                      className="w-full rounded-xl border border-soft-sand px-3.5 py-2 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
                    />
                  </div>
                </div>

                {!canDispatch(selectedOrder) && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
                    Dispatch actions are disabled because this order is{' '}
                    <strong>{selectedOrder.paymentStatus}</strong> /{' '}
                    <strong>{selectedOrder.orderStatus}</strong>.
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-soft-sand">
                  <Btn
                    type="button"
                    variant="secondary"
                    onClick={handleSavePacking}
                    disabled={savingPacking}
                  >
                    {savingPacking ? 'Saving…' : 'Save Packing Progress'}
                  </Btn>

                  <div className="flex flex-wrap gap-2">
                    <Btn
                      type="button"
                      variant="champagne"
                      disabled={
                        !canDispatch(selectedOrder) ||
                        updatingStatus ||
                        !allItemsPacked
                      }
                      onClick={() =>
                        handleStatusChange(selectedOrder._id, 'packed')
                      }
                    >
                      <Package size={14} /> Mark as Packed
                    </Btn>
                    <Btn
                      type="button"
                      disabled={!canDispatch(selectedOrder) || updatingStatus}
                      onClick={() =>
                        handleStatusChange(selectedOrder._id, 'shipped')
                      }
                    >
                      <Truck size={14} /> Mark as Shipped
                    </Btn>
                    <Btn
                      type="button"
                      variant="secondary"
                      disabled={!canDispatch(selectedOrder) || updatingStatus}
                      onClick={() =>
                        handleStatusChange(selectedOrder._id, 'delivered')
                      }
                    >
                      Mark Delivered
                    </Btn>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrdersPage;
