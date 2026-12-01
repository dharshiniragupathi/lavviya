import { Link, Navigate } from 'react-router-dom';
import { Btn } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const AccountPage = () => {
  const { user, logout, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-warm-ivory">
      <div className="border-b border-soft-sand">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-mocha mb-2">Welcome back</p>
          <h1 className="font-display text-3xl sm:text-4xl text-deep-chocolate">
            {user.name}
          </h1>
          <p className="mt-1 text-sm text-muted-mocha">{user.email}</p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-soft-sand">
            <h2 className="font-display text-lg text-deep-chocolate mb-1">Account Details</h2>
            <div className="mt-4 space-y-2 text-sm text-muted-mocha">
              <p><span className="text-deep-chocolate font-medium">Name: </span>{user.name}</p>
              <p><span className="text-deep-chocolate font-medium">Email: </span>{user.email}</p>
              {user.phone && <p><span className="text-deep-chocolate font-medium">Phone: </span>{user.phone}</p>}
              <p><span className="text-deep-chocolate font-medium">Role: </span><span className="capitalize">{user.role}</span></p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-soft-sand">
            <h2 className="font-display text-lg text-deep-chocolate mb-1">My Orders</h2>
            <p className="text-sm text-muted-mocha mt-3">
              Order history will appear here once you place your first order.
            </p>
            <Link to="/shop" className="inline-block mt-4 text-xs text-muted-mocha underline hover:text-deep-chocolate">
              Start Shopping →
            </Link>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-soft-sand">
            <h2 className="font-display text-lg text-deep-chocolate mb-1">Saved Addresses</h2>
            <p className="text-sm text-muted-mocha mt-3">
              {user.addresses?.length > 0
                ? `You have ${user.addresses.length} saved address${user.addresses.length > 1 ? 'es' : ''}.`
                : 'No addresses saved yet.'}
            </p>
          </div>
        </div>

        <div className="mt-10">
          <Btn variant="secondary" onClick={logout}>Sign Out</Btn>
        </div>
      </div>
    </div>
  );
};

export default AccountPage;
