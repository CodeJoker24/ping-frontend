import { useEffect, useRef, useState } from 'react';
import { X, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';

export default function EditProfileModal({ currentUser, onClose, onSaved }) {
  const [username, setUsername] = useState(currentUser?.username || '');
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatar_url || '');
  const [saving, setSaving] = useState(false);
  const nameRef = useRef(null);

  useEffect(() => {
    nameRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) {
      toast.error('Username is required');
      return;
    }
    setSaving(true);
    try {
      // Authoritative update through the backend; direct client writes are
      // blocked by RLS and Identity is derived from the JWT.
      const { data } = await api.patch('/api/users/me', {
        username: trimmed,
        avatarUrl: avatarUrl.trim() || null,
      });
      const { token: refreshedToken, ...profile } = data || {};
      const updatedUser = { ...currentUser, ...profile };
      if (refreshedToken) localStorage.setItem('token', refreshedToken);
      localStorage.setItem('user', JSON.stringify(updatedUser));
      onSaved(updatedUser);
      toast.success('Profile updated');
      onClose();
    } catch (err) {
      console.error('Failed to update profile:', err);
      toast.error(err?.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Edit profile">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/60 rounded-2xl shadow-2xl shadow-black/50">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/60">
          <h3 className="text-base font-semibold text-slate-100">Edit profile</h3>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSave} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Username</label>
            <input
              ref={nameRef}
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-slate-800/60 border border-slate-700/60 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-xl px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 outline-none"
              placeholder="Your username"
              maxLength={40}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Avatar URL (optional)</label>
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              className="w-full bg-slate-800/60 border border-slate-700/60 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-xl px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 outline-none"
              placeholder="https://..."
            />
            <p className="mt-1.5 text-[11px] text-slate-500">Used for your profile display. Leave empty to use initials.</p>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-all">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-medium rounded-xl transition-all"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}