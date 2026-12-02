import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Btn } from '../ui';

export const AdminRoute = () => {
  const { user, loading, isAdmin, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-warm-ivory flex items-center justify-center">
        <div className="text-center">
          <p className="font-display text-2xl tracking-[0.22em] text-deep-chocolate">
            LAAVIYA
          </p>
          <p className="mt-2 text-xs uppercase tracking-[0.26em] text-muted-mocha">
            Verifying admin session…
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-warm-ivory flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl border border-soft-sand bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-soft-sand text-deep-chocolate">
            <ShieldAlert size={22} />
          </div>
          <h1 className="font-display text-2xl text-deep-chocolate">
            Admin Access Required
          </h1>
          <p className="mt-2 text-sm text-muted-mocha">
            Signed in as <span className="font-medium text-deep-chocolate">{user.email}</span> ({user.role}). Only administrators can access the LAAVIYA dashboard.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/">
              <Btn variant="secondary">Return to Store</Btn>
            </Link>
            <Btn
              onClick={async () => {
                await logout();
              }}
            >
              Switch Account
            </Btn>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
};

