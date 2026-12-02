import { Lock } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Btn, ErrorMessage } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { BRAND_NAME } from '../../utils/constants';

const AdminLoginPage = () => {
  const { user, isAdmin, login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (user && isAdmin) {
    const destination = location.state?.from?.pathname || '/admin';
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const signedInUser = await login(form.email, form.password);
      if (signedInUser?.role !== 'admin') {
        await logout();
        setError('Access denied: only administrator accounts can sign in here.');
        return;
      }
      const destination = location.state?.from?.pathname || '/admin';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-deep-chocolate flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-champagne-beige/30 bg-warm-ivory p-8 shadow-2xl">
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-soft-sand text-deep-chocolate">
            <Lock size={20} />
          </div>
          <Link
            to="/"
            className="font-display text-2xl tracking-[0.22em] text-deep-chocolate"
          >
            {BRAND_NAME}
          </Link>
          <p className="mt-1 text-[10px] uppercase tracking-[0.3em] text-muted-mocha">
            Atelier Management Portal
          </p>
          <h1 className="font-display text-2xl text-deep-chocolate mt-4">
            Admin Sign In
          </h1>
          <p className="text-sm text-muted-mocha mt-1">
            Manage products, stock, categories, and orders
          </p>
        </div>

        {error && (
          <div className="mb-5">
            <ErrorMessage message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full border border-soft-sand rounded-xl px-4 py-3 text-sm text-deep-chocolate bg-white outline-none focus:border-champagne-beige transition-colors"
              placeholder="admin@laaviya.com"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
              Password
            </label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) =>
                setForm((f) => ({ ...f, password: e.target.value }))
              }
              className="w-full border border-soft-sand rounded-xl px-4 py-3 text-sm text-deep-chocolate bg-white outline-none focus:border-champagne-beige transition-colors"
              placeholder="••••••••"
            />
          </div>

          <Btn type="submit" disabled={loading} className="w-full mt-2">
            {loading ? 'Signing in…' : 'Enter Dashboard'}
          </Btn>
        </form>

        <div className="mt-6 pt-5 border-t border-soft-sand text-center">
          <Link
            to="/"
            className="text-xs uppercase tracking-[0.2em] text-muted-mocha hover:text-deep-chocolate transition-colors"
          >
            ← Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;

