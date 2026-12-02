import {
  Check,
  Edit3,
  MapPin,
  Package,
  Plus,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, Navigate } from 'react-router-dom';
import { Btn, EmptyState, SafeImage } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import {
  addAddress,
  deleteAddress,
  getMyOrders,
  updateAddress,
  updateProfile,
} from '../services/api';

const formatPrice = (n = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);

const EMPTY_ADDRESS = {
  label: 'Home',
  recipientName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  isDefault: false,
};

const AccountPage = () => {
  const { user, logout, loading, setUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');

  // Profile editing
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  // Addresses
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [savingAddress, setSavingAddress] = useState(false);

  // Orders
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const res = await getMyOrders();
      setOrders(res.data?.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (user && activeTab === 'orders') {
      loadOrders();
    }
  }, [user, activeTab, loadOrders]);

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await updateProfile(profileForm);
      setUser(res.data.user);
      setEditingProfile(false);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const openAddAddress = () => {
    setEditingAddressId(null);
    setAddressForm({
      ...EMPTY_ADDRESS,
      recipientName: user.name || '',
      phone: user.phone || '',
      isDefault: (user.addresses || []).length === 0,
    });
    setAddressModalOpen(true);
  };

  const openEditAddress = (addr) => {
    setEditingAddressId(addr._id);
    setAddressForm({
      label: addr.label || 'Home',
      recipientName: addr.recipientName || '',
      phone: addr.phone || '',
      line1: addr.line1 || '',
      line2: addr.line2 || '',
      city: addr.city || '',
      state: addr.state || '',
      postalCode: addr.postalCode || '',
      country: addr.country || 'India',
      isDefault: Boolean(addr.isDefault),
    });
    setAddressModalOpen(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setSavingAddress(true);
    try {
      const res = editingAddressId
        ? await updateAddress(editingAddressId, addressForm)
        : await addAddress(addressForm);
      setUser(res.data.user);
      setAddressModalOpen(false);
      toast.success(editingAddressId ? 'Address updated' : 'Address saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (addressId) => {
    try {
      const res = await deleteAddress(addressId);
      setUser(res.data.user);
      toast.success('Address removed');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSetDefaultAddress = async (addr) => {
    try {
      const res = await updateAddress(addr._id, { ...addr, isDefault: true });
      setUser(res.data.user);
      toast.success('Default address updated');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const addresses = user.addresses || [];

  return (
    <div className="min-h-screen bg-warm-ivory">
      <div className="border-b border-soft-sand bg-soft-sand/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-muted-mocha mb-2">
              Welcome back
            </p>
            <h1 className="font-display text-3xl sm:text-4xl text-deep-chocolate">
              {user.name}
            </h1>
            <p className="mt-1 text-sm text-muted-mocha">{user.email}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            {user.role === 'admin' && (
              <Link to="/admin">
                <Btn>Open Admin Dashboard →</Btn>
              </Link>
            )}
            <Btn variant="secondary" onClick={logout}>
              Sign Out
            </Btn>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-soft-sand pb-4 mb-8">
          {[
            { id: 'profile', label: 'Account Details', icon: UserIcon },
            { id: 'addresses', label: `Saved Addresses (${addresses.length})`, icon: MapPin },
            { id: 'orders', label: 'Order History', icon: Package },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs uppercase tracking-[0.18em] font-medium transition-colors ${
                activeTab === id
                  ? 'bg-deep-chocolate text-warm-ivory'
                  : 'bg-white border border-soft-sand text-muted-mocha hover:text-deep-chocolate'
              }`}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="max-w-xl bg-white rounded-2xl p-6 sm:p-8 border border-soft-sand">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl text-deep-chocolate">
                Profile Information
              </h2>
              {!editingProfile && (
                <button
                  type="button"
                  onClick={() => setEditingProfile(true)}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-muted-mocha hover:text-deep-chocolate"
                >
                  <Edit3 size={13} /> Edit
                </button>
              )}
            </div>

            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) =>
                      setProfileForm((f) => ({ ...f, name: e.target.value }))
                    }
                    className="w-full rounded-xl border border-soft-sand px-4 py-2.5 text-sm outline-none focus:border-champagne-beige"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) =>
                      setProfileForm((f) => ({ ...f, phone: e.target.value }))
                    }
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-soft-sand px-4 py-2.5 text-sm outline-none focus:border-champagne-beige"
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <Btn type="submit" disabled={savingProfile}>
                    {savingProfile ? 'Saving…' : 'Save Profile'}
                  </Btn>
                  <Btn
                    type="button"
                    variant="secondary"
                    onClick={() => setEditingProfile(false)}
                  >
                    Cancel
                  </Btn>
                </div>
              </form>
            ) : (
              <div className="space-y-3 text-sm text-muted-mocha">
                <p>
                  <span className="text-deep-chocolate font-medium">Name: </span>
                  {user.name}
                </p>
                <p>
                  <span className="text-deep-chocolate font-medium">Email: </span>
                  {user.email}
                </p>
                <p>
                  <span className="text-deep-chocolate font-medium">Phone: </span>
                  {user.phone || 'Not added yet'}
                </p>
                <p>
                  <span className="text-deep-chocolate font-medium">Role: </span>
                  <span className="capitalize">{user.role}</span>
                </p>
              </div>
            )}
          </div>
        )}

        {/* Saved Addresses Tab */}
        {activeTab === 'addresses' && (
          <div className="space-y-5">
            <div className="flex justify-between items-center">
              <h2 className="font-display text-2xl text-deep-chocolate">
                Saved Addresses
              </h2>
              <Btn onClick={openAddAddress}>
                <Plus size={14} /> Add Address
              </Btn>
            </div>

            {addresses.length === 0 ? (
              <div className="rounded-2xl border border-soft-sand bg-white p-6">
                <EmptyState
                  title="No addresses saved yet"
                  description="Save your delivery address for faster checkout."
                  action={<Btn onClick={openAddAddress}>Add Delivery Address</Btn>}
                />
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {addresses.map((addr) => (
                  <div
                    key={addr._id}
                    className={`rounded-2xl border p-5 bg-white flex flex-col justify-between gap-4 ${
                      addr.isDefault ? 'border-deep-chocolate' : 'border-soft-sand'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs uppercase tracking-[0.2em] font-medium text-deep-chocolate">
                          {addr.label || 'Home'}
                        </span>
                        {addr.isDefault && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-champagne-beige/40 px-2.5 py-0.5 text-[10px] font-medium text-deep-chocolate">
                            <Check size={10} /> Default
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-deep-chocolate">
                        {addr.recipientName}
                      </p>
                      <p className="text-xs text-muted-mocha mt-1 leading-relaxed">
                        {addr.line1}
                        {addr.line2 ? `, ${addr.line2}` : ''}
                        <br />
                        {addr.city}, {addr.state} – {addr.postalCode}
                      </p>
                      <p className="text-xs text-muted-mocha mt-1">
                        Phone: {addr.phone}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-soft-sand pt-3 text-xs">
                      {!addr.isDefault ? (
                        <button
                          type="button"
                          onClick={() => handleSetDefaultAddress(addr)}
                          className="text-muted-mocha hover:text-deep-chocolate underline"
                        >
                          Set Default
                        </button>
                      ) : (
                        <span />
                      )}
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openEditAddress(addr)}
                          className="text-deep-chocolate hover:text-muted-mocha"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr._id)}
                          className="text-red-600 hover:text-red-800"
                          aria-label="Delete address"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl text-deep-chocolate">
              My Orders
            </h2>

            {loadingOrders ? (
              <div className="space-y-3">
                <div className="h-32 rounded-2xl shimmer" />
                <div className="h-32 rounded-2xl shimmer" />
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl border border-soft-sand bg-white p-6">
                <EmptyState
                  title="No orders placed yet"
                  description="Your completed and pending orders will appear here."
                  action={
                    <Link to="/shop">
                      <Btn>Start Shopping</Btn>
                    </Link>
                  }
                />
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order._id}
                  className="rounded-2xl border border-soft-sand bg-white p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-soft-sand pb-3">
                    <div>
                      <p className="font-medium text-deep-chocolate">
                        Order #{order.orderNumber}
                      </p>
                      <p className="text-xs text-muted-mocha">
                        Placed on{' '}
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-soft-sand px-3 py-1 capitalize font-medium text-deep-chocolate">
                        {order.orderStatus}
                      </span>
                      <span className="rounded-full border border-soft-sand px-3 py-1 capitalize text-muted-mocha">
                        Payment: {order.paymentStatus}
                      </span>
                      <span className="font-semibold text-deep-chocolate text-sm ml-2">
                        {formatPrice(order.totalAmount)}
                      </span>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    {(order.items || []).map((item, idx) => (
                      <div key={idx} className="flex items-center gap-3">
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.productName}
                          className="h-14 w-11 rounded-lg object-cover border border-soft-sand"
                        />
                        <div className="text-xs">
                          <p className="font-medium text-deep-chocolate">
                            {item.productName}
                          </p>
                          <p className="text-muted-mocha">
                            {item.variantDetails?.size} ·{' '}
                            {item.variantDetails?.colourName} · Qty{' '}
                            {item.quantity}
                          </p>
                          <p className="font-medium text-deep-chocolate mt-0.5">
                            {formatPrice(item.lineTotal)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Address Modal */}
      {addressModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-deep-chocolate/50"
            onClick={() => !savingAddress && setAddressModalOpen(false)}
          />
          <form
            onSubmit={handleSaveAddress}
            className="relative w-full max-w-lg rounded-2xl border border-soft-sand bg-warm-ivory p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4"
          >
            <h3 className="font-display text-2xl text-deep-chocolate">
              {editingAddressId ? 'Edit Address' : 'Add Delivery Address'}
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1">
                  Label
                </label>
                <input
                  type="text"
                  value={addressForm.label}
                  onChange={(e) =>
                    setAddressForm((f) => ({ ...f, label: e.target.value }))
                  }
                  placeholder="Home / Work"
                  className="w-full rounded-xl border border-soft-sand bg-white px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1">
                  Recipient Name *
                </label>
                <input
                  type="text"
                  required
                  value={addressForm.recipientName}
                  onChange={(e) =>
                    setAddressForm((f) => ({
                      ...f,
                      recipientName: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-soft-sand bg-white px-3 py-2 text-sm outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1">
                  Phone *
                </label>
                <input
                  type="tel"
                  required
                  value={addressForm.phone}
                  onChange={(e) =>
                    setAddressForm((f) => ({ ...f, phone: e.target.value }))
                  }
                  className="w-full rounded-xl border border-soft-sand bg-white px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1">
                  Pincode *
                </label>
                <input
                  type="text"
                  required
                  value={addressForm.postalCode}
                  onChange={(e) =>
                    setAddressForm((f) => ({ ...f, postalCode: e.target.value }))
                  }
                  placeholder="560001"
                  className="w-full rounded-xl border border-soft-sand bg-white px-3 py-2 text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1">
                Street Address *
              </label>
              <input
                type="text"
                required
                value={addressForm.line1}
                onChange={(e) =>
                  setAddressForm((f) => ({ ...f, line1: e.target.value }))
                }
                placeholder="House no., street, area"
                className="w-full rounded-xl border border-soft-sand bg-white px-3 py-2 text-sm outline-none"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1">
                Landmark / Apartment (Optional)
              </label>
              <input
                type="text"
                value={addressForm.line2}
                onChange={(e) =>
                  setAddressForm((f) => ({ ...f, line2: e.target.value }))
                }
                className="w-full rounded-xl border border-soft-sand bg-white px-3 py-2 text-sm outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={addressForm.city}
                  onChange={(e) =>
                    setAddressForm((f) => ({ ...f, city: e.target.value }))
                  }
                  className="w-full rounded-xl border border-soft-sand bg-white px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1">
                  State *
                </label>
                <input
                  type="text"
                  required
                  value={addressForm.state}
                  onChange={(e) =>
                    setAddressForm((f) => ({ ...f, state: e.target.value }))
                  }
                  className="w-full rounded-xl border border-soft-sand bg-white px-3 py-2 text-sm outline-none"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-deep-chocolate">
              <input
                type="checkbox"
                checked={addressForm.isDefault}
                onChange={(e) =>
                  setAddressForm((f) => ({ ...f, isDefault: e.target.checked }))
                }
                className="accent-deep-chocolate"
              />
              Set as default address
            </label>

            <div className="pt-2 flex justify-end gap-3">
              <Btn
                type="button"
                variant="secondary"
                onClick={() => setAddressModalOpen(false)}
                disabled={savingAddress}
              >
                Cancel
              </Btn>
              <Btn type="submit" disabled={savingAddress}>
                {savingAddress ? 'Saving…' : 'Save Address'}
              </Btn>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AccountPage;
