import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff } from 'lucide-react';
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

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [accessToken, setAccessToken] = useState('');

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const params = new URLSearchParams(hash.replace('#', '?'));
    const token = params.get('access_token');
    if (token) setAccessToken(token);
  }, []);

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    if (!accessToken) return toast.error('Invalid or expired reset link.');
    if (newPassword !== confirmPassword) return toast.error('Passwords do not match.');
    if (newPassword.length < 6) return toast.error('Password must be at least 6 characters.');

    setLoading(true);
    try {
      await api.post('/api/password/reset-password', { accessToken, newPassword });
      toast.success('Password updated. You can now sign in.', { style: themedToastStyle() });
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password.', {
        style: themedToastStyle(),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell eyebrow="Reset / Ping" title="Set a new password" subtitle="Choose something you haven't used before.">
      <form onSubmit={handleUpdatePassword} className="space-y-5">
        <div>
          <label className={fieldLabelClass} htmlFor="reset-password">New password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="reset-password"
              type={showPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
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
        </div>

        <div>
          <label className={fieldLabelClass} htmlFor="reset-confirm">Confirm password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="reset-confirm"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
              required
              className={inputClass}
            />
          </div>
        </div>

        <button type="submit" disabled={loading} className={`${primaryButtonClass} mt-2`}>
          {loading ? 'Updating...' : 'Update password'}
        </button>
      </form>
    </AuthShell>
  );
}
