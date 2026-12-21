import { useEffect, useRef, useState } from 'react';
import {
  Hash, Users, MessageCircle, Settings, ArrowLeft, LogOut, Search, Bell, X, MoreVertical,
} from 'lucide-react';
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
  const [scope, setScope] = useState('room'); // 'room' | 'all'
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const debounceRef = useRef(null);
  const containerRef = useRef(null);
  const moreRef = useRef(null);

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
    setMobileSearchOpen(false);
    setMobileMoreOpen(false);
  }, [activeRoom]);

  useEffect(() => {
    const onDoc = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
      if (moreRef.current && !moreRef.current.contains(e.target)) setMobileMoreOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const q = query.trim();
    if (!q || (scope === 'room' && !activeRoom)) {
      setResults([]);
      setSearching(false);
      return undefined;
    }
    setSearching(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const params = scope === 'all' ? { q } : { q, roomId: activeRoom };
        const res = await api.get('/api/messages/search', { params });
        setResults(Array.isArray(res.data) ? res.data : (res.data?.messages || []));
        setOpen(true);
      } catch (err) {
        console.warn('Message search unavailable:', err?.response?.status || err.message);
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => debounceRef.current && clearTimeout(debounceRef.current);
  }, [query, activeRoom, scope]);

  const dmOnline = dmOtherUser ? onlineUsers.includes(dmOtherUser.id) : false;
  const dmStatus = activeRoomType === 'dm'
    ? (dmOnline ? 'online' : 'last seen recently')
    : null;

  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  const closeMobileSearch = () => {
    clearSearch();
    setMobileSearchOpen(false);
  };

  return (
    <header className="relative h-14 md:h-16 px-3 md:px-6 border-b border-slate-800/40 flex items-center justify-between bg-slate-900/50 backdrop-blur-sm shrink-0 gap-2">
      <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 -ml-1 text-indigo-400 hover:bg-indigo-500/10 rounded-full transition-all"
          aria-label="Back to chats"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
          {getRoomIcon()}
        </div>

        <div className="min-w-0">
          <h2 className="font-semibold text-slate-100 text-sm truncate leading-tight">
            {activeRoomType === 'channel' ? `#${activeRoomName}` : activeRoomName}
          </h2>
          <p className="text-[11px] text-slate-400 truncate">
            {activeRoomType === 'channel' && (mobileSearchOpen ? 'Search in chat' : 'Public channel')}
            {activeRoomType === 'group' && `${memberCount} ${memberCount === 1 ? 'member' : 'members'}`}
            {activeRoomType === 'dm' && dmStatus}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 md:gap-2 shrink-0">
        {/* Search */}
        <div
          ref={containerRef}
          className={
            mobileSearchOpen
              ? 'absolute inset-x-3 top-2 z-50 sm:relative sm:inset-auto sm:top-auto'
              : 'relative hidden sm:block'
          }
        >
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => { if (results.length) setOpen(true); }}
              placeholder={scope === 'all' ? 'Search all rooms' : 'Search messages'}
              aria-label="Search messages"
              className="w-full sm:w-40 md:w-56 bg-slate-800/50 border border-slate-700/50 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 rounded-lg py-1.5 pl-8 pr-14 sm:pr-7 text-xs text-slate-100 placeholder-slate-500 outline-none transition-all"
            />
            {query && (
              <button
                onClick={clearSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                aria-label="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
            {mobileSearchOpen && (
              <button
                onClick={closeMobileSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 sm:hidden text-slate-400 hover:text-slate-100"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {open && (query.trim()) && (
            <div className="absolute right-0 top-full mt-2 w-[calc(100vw-1.5rem)] sm:w-80 max-h-[min(24rem,60vh)] overflow-y-auto bg-slate-900 border border-slate-700/60 rounded-xl shadow-2xl shadow-black/50 z-50">
              <div className="sticky top-0 z-10 bg-slate-900 px-3 py-2 border-b border-slate-800/60 flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 shrink-0">
                  {searching ? 'Searching…' : `${results.length} found`}
                </span>
                <div className="flex items-center rounded-lg bg-slate-800/70 p-0.5" role="group" aria-label="Search scope">
                  <button
                    onClick={() => setScope('room')}
                    className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors ${
                      scope === 'room' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                    aria-pressed={scope === 'room'}
                  >
                    This room
                  </button>
                  <button
                    onClick={() => setScope('all')}
                    className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors ${
                      scope === 'all' ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                    aria-pressed={scope === 'all'}
                  >
                    All rooms
                  </button>
                </div>
              </div>
              {!searching && results.length === 0 && (
                <p className="px-3 py-5 text-xs text-slate-500 text-center">No matching messages found.</p>
              )}
              {results.map((msg) => (
                <button
                  key={`${msg.room_id}-${msg.id}`}
                  onClick={() => {
                    onSelectSearchResult?.(msg);
                    setOpen(false);
                    setMobileSearchOpen(false);
                  }}
                  className="w-full text-left px-3 py-2.5 hover:bg-slate-800/70 border-b border-slate-800/30 last:border-b-0 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-[11px] font-medium text-indigo-300 truncate">
                      {msg.sender?.username || 'User'}
                    </span>
                    <span className="text-[10px] text-slate-500 shrink-0">
                      {msg.created_at ? new Date(msg.created_at).toLocaleDateString() : ''}
                    </span>
                  </div>
                  {scope === 'all' && (
                    <span className="inline-block mb-1 text-[10px] font-medium text-slate-400 truncate max-w-full">
                      in {msg.roomName || msg.room_id}
                    </span>
                  )}
                  <p className="text-xs text-slate-300 line-clamp-2">{msg.content}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={() => {
            setMobileSearchOpen((v) => !v);
            if (mobileSearchOpen) clearSearch();
          }}
          className="sm:hidden p-2 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-full transition-all"
          title="Search messages"
          aria-label="Search messages"
          aria-expanded={mobileSearchOpen}
        >
          <Search className="w-4 h-4" />
        </button>

        {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
          <button
            onClick={onEnableNotifications}
            className="hidden sm:block p-2 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-all"
            title="Enable notifications"
            aria-label="Enable desktop notifications"
          >
            <Bell className="w-4 h-4" />
          </button>
        )}

        {activeRoomType === 'group' && activeGroupData && (
          <button
            onClick={onOpenGroupSettings}
            className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 bg-slate-800/50 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-medium rounded-xl border border-slate-700/30 transition-all cursor-pointer"
            aria-label="Open group settings"
          >
            <Settings className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden md:inline">Group Settings</span>
          </button>
        )}

        {activeRoomType === 'channel' && onLeaveChannel && (
          <button
            onClick={() => onLeaveChannel(currentChannelData)}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium rounded-xl border border-red-500/20 transition-all cursor-pointer"
            title={`Leave #${activeRoomName}`}
            aria-label={`Leave channel ${activeRoomName}`}
          >
            <LogOut className="w-3.5 h-3.5 text-red-400" />
            <span className="hidden md:inline">Leave Channel</span>
          </button>
        )}

        {/* Mobile actions */}
        <div className="relative sm:hidden" ref={moreRef}>
          <button
            onClick={() => setMobileMoreOpen((v) => !v)}
            className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-full transition-all"
            aria-label="More chat options"
            aria-expanded={mobileMoreOpen}
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {mobileMoreOpen && (
            <div className="absolute right-0 top-full mt-2 w-52 bg-slate-900 border border-slate-700/60 rounded-xl shadow-2xl shadow-black/50 p-1 z-50">
              {notificationPermission === 'default' && (
                <button
                  onClick={() => { onEnableNotifications?.(); setMobileMoreOpen(false); }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 rounded-lg"
                >
                  <Bell className="w-3.5 h-3.5" /> Enable notifications
                </button>
              )}
              {activeRoomType === 'group' && activeGroupData && (
                <button
                  onClick={() => { onOpenGroupSettings?.(); setMobileMoreOpen(false); }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 rounded-lg"
                >
                  <Settings className="w-3.5 h-3.5" /> Group settings
                </button>
              )}
              {activeRoomType === 'channel' && onLeaveChannel && (
                <button
                  onClick={() => { onLeaveChannel(currentChannelData); setMobileMoreOpen(false); }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 rounded-lg"
                >
                  <LogOut className="w-3.5 h-3.5" /> Leave channel
                </button>
              )}
              {notificationPermission === 'granted' && activeRoomType !== 'group' && activeRoomType !== 'channel' && (
                <p className="px-3 py-2 text-xs text-slate-500">Notifications enabled</p>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
