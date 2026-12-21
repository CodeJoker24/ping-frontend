import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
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

export default function RegisterPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ username: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/api/auth/register', formData);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      toast.success('Account created. Welcome to Ping!', { style: themedToastStyle() });
      navigate('/chat');
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to create account.';
      setError(message);
      toast.error(message, { style: themedToastStyle() });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell eyebrow="Create account / Ping" title="Create your account" subtitle="Join Ping and start chatting in real time.">
      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className={fieldLabelClass} htmlFor="register-username">Username</label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="register-username"
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="johndoe"
              autoComplete="username"
              required
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className={fieldLabelClass} htmlFor="register-email">Email address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="register-email"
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
          <label className={fieldLabelClass} htmlFor="register-password">Password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              autoComplete="new-password"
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
          <p className="mt-1.5 text-xs text-slate-500">Must be at least 6 characters.</p>
        </div>

        <button type="submit" disabled={loading} className={`${primaryButtonClass} mt-2 group`}>
          {loading ? (
            'Creating account...'
          ) : (
            <>
              Create account
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </>
          )}
        </button>
      </form>

      <div className="mt-7 border-t border-softslate pt-5 text-center dark:border-white/10">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-signal hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
