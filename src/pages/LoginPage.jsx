import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import api from '../lib/api';
import AuthShell, { fieldLabelClass, inputClass, primaryButtonClass } from '../components/AuthShell';

function themedToastStyle() {
  const dark = document.documentElement.classList.contains('dark');
  return {
    background: dark ? '#0B1120' : '#FFFFFF',
    color: dark ? '#F8F7F4' : '#0F172A',
    border: `1px solid ${dark ? 'rgba(255,255,255,0.12)' : '#E2E8F0'}`,
  };
}

export default function LoginPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/api/auth/login', formData);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      toast.success(`Welcome back, ${res.data.user?.username || 'User'}!`, {
        style: themedToastStyle(),
      });
      navigate('/chat');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const dark = document.documentElement.classList.contains('dark');
    const { value: email } = await Swal.fire({
      title: 'Reset password',
      text: 'Enter your account email and we will send you a reset link.',
      input: 'email',
      inputPlaceholder: 'you@example.com',
      showCancelButton: true,
      confirmButtonText: 'Send reset link',
      confirmButtonColor: '#0057FF',
      cancelButtonColor: dark ? '#475569' : '#64748B',
      background: dark ? '#0B1120' : '#FFFFFF',
      color: dark ? '#F8F7F4' : '#0F172A',
      inputValidator: (value) => (!value ? 'Email is required.' : undefined),
    });

    if (!email) return;

    const toastId = toast.loading('Sending reset link...');
    try {
      const res = await api.post('/api/password/forgot-password', {
        email,
        clientUrl: window.location.origin,
      });
      toast.success(res.data.message || 'Reset link sent!', { id: toastId, style: themedToastStyle() });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send reset link.', {
        id: toastId,
        style: themedToastStyle(),
      });
    }
  };

  return (
    <AuthShell eyebrow="Sign in / Ping" title="Welcome back" subtitle="Sign in to continue to your workspace.">
      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center text-xs font-medium text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className={fieldLabelClass} htmlFor="login-email">Email address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="login-email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
              autoComplete="email"
              required
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400" htmlFor="login-password">
              Password
            </label>
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-xs font-medium text-signal hover:underline"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-signal"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className={`${primaryButtonClass} mt-2 group`}>
          {loading ? (
            'Signing in...'
          ) : (
            <>
              Sign in
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </>
          )}
        </button>
      </form>

      <div className="mt-7 border-t border-softslate pt-5 text-center dark:border-white/10">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-signal hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
