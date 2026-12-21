import { useEffect, useRef, useState } from 'react';
import { Hash, Users, MessageCircle, Settings, Menu, LogOut, Search, Bell, X } from 'lucide-react';
import api from '../lib/api';

export default function ChatHeader({
  activeRoomName,
  activeRoomType,
  activeGroupData,
  currentChannelData,
  onOpenMobileMenu,
  onOpenGroupSettings,
  onLeaveChannel,
  activeRoom,
  onSelectSearchResult,
  notificationPermission,
  onEnableNotifications,
  dmOtherUser,
  onlineUsers = [],
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const debounceRef = useRef(null);
  const containerRef = useRef(null);

  const getRoomIcon = () => {
    switch (activeRoomType) {
      case 'channel':
        return <Hash className="w-5 h-5 text-indigo-400" />;
      case 'group':
        return <Users className="w-5 h-5 text-indigo-400" />;
      case 'dm':
        return <MessageCircle className="w-5 h-5 text-indigo-400" />;
      default:
        return null;
    }
  };

  const memberCount = activeGroupData?.group_members?.length || 0;

  useEffect(() => {
    setQuery('');
    setResults([]);
    setOpen(false);
  }, [activeRoom]);

  useEffect(() => {
    const onDoc = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const q = query.trim();
    if (!q || !activeRoom) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await api.get('/api/messages/search', { params: { q, roomId: activeRoom } });
        setResults(Array.isArray(res.data) ? res.data : (res.data?.messages || []));
        setOpen(true);
      } catch (err) {
        // Graceful degradation if endpoint not implemented yet
        console.warn('Message search unavailable:', err?.response?.status || err.message);
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => debounceRef.current && clearTimeout(debounceRef.current);
  }, [query, activeRoom]);

  const dmOnline = dmOtherUser ? onlineUsers.includes(dmOtherUser.id) : false;
  const dmStatus = activeRoomType === 'dm'
    ? (dmOnline ? 'Online' : 'Recently active')
    : null;

  return (
    <header className="relative h-14 px-4 md:px-6 border-b border-slate-800/40 flex items-center justify-between bg-slate-900/50 backdrop-blur-sm shrink-0 gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 text-slate-400 hover:text-white hover:bg-slate-800/50 rounded-lg transition-all"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 shrink-0">
            {getRoomIcon()}
          </div>
          
          <div className="min-w-0">
            <h2 className="font-semibold text-slate-100 text-sm truncate leading-tight">
              {activeRoomType === 'channel' ? `#${activeRoomName}` : activeRoomName}
            </h2>
            <p className="text-[11px] text-slate-400 truncate">
              {activeRoomType === 'channel' && 'Public channel'}
              {activeRoomType === 'group' && `${memberCount} ${memberCount === 1 ? 'member' : 'members'}`}
              {activeRoomType === 'dm' && dmStatus}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 min-w-0">
        {/* Search */}
        <div
          ref={containerRef}
          className={mobileSearchOpen ? 'absolute inset-x-3 top-1.5 z-50 sm:relative sm:inset-auto sm:top-auto' : 'relative hidden sm:block'}
        >
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => { if (results.length) setOpen(true); }}
              placeholder="Search messages"
              aria-label="Search messages"
              className="w-full sm:w-40 md:w-56 bg-slate-800/50 border border-slate-700/50 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-lg py-1.5 pl-8 pr-16 sm:pr-7 text-xs text-slate-100 placeholder-slate-500 outline-none transition-all"
            />
            {query && (
              <button
                onClick={() => { setQuery(''); setResults([]); setOpen(false); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                aria-label="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
            {mobileSearchOpen && (
              <button
                onClick={() => {
                  setMobileSearchOpen(false);
                  setQuery('');
                  setResults([]);
                  setOpen(false);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 sm:hidden text-slate-400 hover:text-slate-100"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {open && (query.trim()) && (
            <div className="absolute right-0 top-full mt-2 w-[calc(100vw-1.5rem)] sm:w-80 max-h-80 overflow-y-auto bg-slate-900 border border-slate-700/60 rounded-xl shadow-2xl shadow-black/50 z-40">
              <div className="px-3 py-2 border-b border-slate-800/60 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {searching ? 'Searching…' : `Results (${results.length})`}
              </div>
              {!searching && results.length === 0 && (
                <p className="px-3 py-4 text-xs text-slate-500 text-center">No matching messages found.</p>
              )}
              {results.map((msg) => (
                <button
                  key={msg.id}
                  onClick={() => {
                    onSelectSearchResult?.(msg);
                    setOpen(false);
                  }}
                  className="w-full text-left px-3 py-2.5 hover:bg-slate-800/70 border-b border-slate-800/30 last:border-b-0 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-[11px] font-medium text-indigo-300 truncate">{msg.sender?.username || 'User'}</span>
                    <span className="text-[10px] text-slate-500 shrink-0">
                      {msg.created_at ? new Date(msg.created_at).toLocaleDateString() : ''}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-2">{msg.content}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Mobile search toggle */}
        <button
          onClick={() => {
            setMobileSearchOpen((v) => !v);
            if (mobileSearchOpen) {
              setQuery('');
              setResults([]);
              setOpen(false);
            }
          }}
          className="sm:hidden p-2 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-all"
          title="Search messages"
          aria-label="Search messages"
          aria-expanded={mobileSearchOpen}
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Notification permission button */}
        {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
          <button
            onClick={onEnableNotifications}
            className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-all"
            title="Enable notifications"
            aria-label="Enable desktop notifications"
          >
            <Bell className="w-4 h-4" />
          </button>
        )}

        {activeRoomType === 'group' && activeGroupData && (
          <button
            onClick={onOpenGroupSettings}
            className="flex items-center gap-2 px-3.5 py-1.5 bg-slate-800/50 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-medium rounded-xl border border-slate-700/30 transition-all cursor-pointer"
            aria-label="Open group settings"
          >
            <Settings className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden md:inline">Group Settings</span>
          </button>
        )}

        {activeRoomType === 'channel' && onLeaveChannel && (
          <button
            onClick={() => onLeaveChannel(currentChannelData)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium rounded-xl border border-red-500/20 transition-all cursor-pointer"
            title={`Leave #${activeRoomName}`}
            aria-label={`Leave channel ${activeRoomName}`}
          >
            <LogOut className="w-3.5 h-3.5 text-red-400" />
            <span className="hidden md:inline">Leave Channel</span>
          </button>
        )}
      </div>
    </header>
  );
}