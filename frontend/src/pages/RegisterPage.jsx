import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { Btn, ErrorMessage } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setLoading(true);
    setError('');
    try {
      await register(form);
      navigate('/account');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const field = (key, label, type = 'text', placeholder = '') => (
    <div>
      <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        required={key !== 'phone'}
        className="w-full border border-soft-sand rounded-xl px-4 py-3 text-sm text-deep-chocolate bg-white outline-none focus:border-champagne-beige transition-colors"
        placeholder={placeholder}
      />
    </div>
  );

  return (
    <div className="min-h-screen bg-warm-ivory flex items-center justify-center px-4 py-20">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Link to="/" className="inline-block" aria-label="LAAVIYA Home">
            <BrandLogo variant="dark" className="h-14 w-auto mx-auto" />
          </Link>
          <h1 className="font-display text-2xl text-deep-chocolate mt-4">Create Account</h1>
          <p className="text-sm text-muted-mocha mt-1">Join the LAAVIYA community</p>
        </div>

        {error && <div className="mb-4"><ErrorMessage message={error} /></div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {field('name', 'Full Name', 'text', 'Your full name')}
          {field('email', 'Email', 'email', 'you@example.com')}
          {field('phone', 'Phone (optional)', 'tel', '+91 98765 43210')}
          {field('password', 'Password', 'password', 'At least 8 characters')}
          <Btn type="submit" disabled={loading} className="w-full mt-2">
            {loading ? 'Creating account…' : 'Create Account'}
          </Btn>
        </form>

        <p className="text-center text-sm text-muted-mocha mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-deep-chocolate underline hover:text-muted-mocha">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
