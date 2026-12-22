import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { Btn, ErrorMessage } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { BRAND_NAME } from '../utils/constants';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(form.email, form.password);
      navigate(location.state?.from || '/account');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-warm-ivory flex items-center justify-center px-4 py-20">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Link to="/" className="inline-block" aria-label="LAAVIYA Home">
            <BrandLogo variant="dark" className="h-14 w-auto mx-auto" />
          </Link>
          <h1 className="font-display text-2xl text-deep-chocolate mt-4">Welcome Back</h1>
          <p className="text-sm text-muted-mocha mt-1">Sign in to your account</p>
        </div>

        {error && <div className="mb-4"><ErrorMessage message={error} /></div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              className="w-full border border-soft-sand rounded-xl px-4 py-3 text-sm text-deep-chocolate bg-white outline-none focus:border-champagne-beige transition-colors"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">Password</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              className="w-full border border-soft-sand rounded-xl px-4 py-3 text-sm text-deep-chocolate bg-white outline-none focus:border-champagne-beige transition-colors"
              placeholder="••••••••"
            />
          </div>
          <Btn type="submit" disabled={loading} className="w-full mt-2">
            {loading ? 'Signing in…' : 'Sign In'}
          </Btn>
        </form>

        <p className="text-center text-sm text-muted-mocha mt-6">
          New to {BRAND_NAME}?{' '}
          <Link to="/register" className="text-deep-chocolate underline hover:text-muted-mocha">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
