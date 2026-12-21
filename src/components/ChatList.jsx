import { useMemo, useState } from 'react';
import {
  Search, Plus, Star, MessageCircle, Hash, Users, MessageSquare, Pencil, LogOut, Sun, Moon, X,
} from 'lucide-react';

const TABS = [
  { id: 'chats', label: 'Chats', icon: MessageCircle },
  { id: 'channels', label: 'Channels', icon: Hash },
  { id: 'groups', label: 'Groups', icon: Users },
];

function shortTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = day(now) - day(date);
  if (diff === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (diff === 86400000) return 'Yesterday';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function previewForRow(row) {
  const preview = row.preview;
  if (!preview) return 'No messages yet';
  const raw = String(preview.content || '');
  const cleaned = raw.replace(/^\[(image|file)\]\s*\S+\s*/i, '').trim()
    || (raw.startsWith('[image]') ? 'Photo' : raw.startsWith('[file]') ? 'File' : 'Message');
  return `${preview.sender ? `${preview.sender}: ` : ''}${cleaned}`;
}

export default function ChatList({
  channels = [],
  groups = [],
  friends = [],
  currentUser,
  activeRoom,
  unreadCounts = {},
  onlineUsers = [],
  roomPreviews = {},
  favorites = [],
  workspaceReady = true,
  onToggleFavorite,
  onSelectRoom,
  theme,
  onToggleTheme,
  onOpenEditProfile,
  onLogout,
  onNewChat,
  onNewChannel,
  onNewGroup,
}) {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('chats');
  const [activeFilter, setActiveFilter] = useState('all');
  const [profileOpen, setProfileOpen] = useState(false);
  const [fabOpen, setFabOpen] = useState(false);

  const rows = useMemo(() => {
    const dmRows = friends.map((friend) => {
      const id = [currentUser?.id, friend.id].sort().join('_');
      return {
        id,
        name: friend.username || 'User',
        type: 'dm',
        icon: MessageCircle,
        online: onlineUsers.includes(friend.id),
      };
    });
    const channelRows = channels.map((channel) => ({
      id: channel.name,
      name: channel.name,
      type: 'channel',
      icon: Hash,
    }));
    const groupRows = groups.map((group) => ({
      id: group.id,
      name: group.name,
      type: 'group',
      icon: Users,
    }));

    return [...dmRows, ...channelRows, ...groupRows]
      .map((row) => ({
        ...row,
        unread: unreadCounts[row.id] || 0,
        favorite: favorites.includes(row.id),
        preview: roomPreviews[row.id],
      }))
      .sort((a, b) => {
        const at = a.preview?.created_at ? new Date(a.preview.created_at).getTime() : 0;
        const bt = b.preview?.created_at ? new Date(b.preview.created_at).getTime() : 0;
        return bt - at;
      });
  }, [friends, channels, groups, currentUser?.id, unreadCounts, onlineUsers, roomPreviews, favorites]);

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    let result = rows;

    if (activeFilter === 'groups') {
      result = result.filter((row) => row.type === 'group');
    } else {
      // "Chats" is the main list and includes DMs, channels and groups —
      // the other tabs narrow it down.
      if (activeTab === 'channels') result = result.filter((row) => row.type === 'channel');
      if (activeTab === 'groups') result = result.filter((row) => row.type === 'group');
      if (activeFilter === 'unread') result = result.filter((row) => row.unread > 0);
      if (activeFilter === 'favorites') result = result.filter((row) => row.favorite);
    }

    if (q) {
      result = result.filter((row) => (
        row.name.toLowerCase().includes(q)
        || previewForRow(row).toLowerCase().includes(q)
      ));
    }
    return result;
  }, [rows, search, activeTab, activeFilter]);

  const selectTab = (tab) => {
    setActiveTab(tab);
    setActiveFilter('all');
  };

  const selectFilter = (filter) => {
    setActiveFilter((prev) => (prev === filter && filter !== 'groups' ? 'all' : filter));
  };

  const runFabAction = (action) => {
    setFabOpen(false);
    action?.();
  };

  return (
    <section className="relative flex h-full w-full flex-col bg-slate-950 md:w-[360px] lg:w-[380px] shrink-0 border-r border-slate-800/60" aria-label="Chat list">
      {/* Header: own logo + account controls */}
      <header className="flex items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 bg-slate-950">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-8 w-8 items-center justify-center rounded-md bg-indigo-500 shadow-lg shadow-indigo-600/20">
            <MessageSquare className="h-4 w-4 text-white" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-slate-950 bg-white" />
          </span>
          <div>
            <p className="text-base font-semibold leading-none tracking-[-0.04em] text-slate-100">ping</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">Your chats</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={onToggleTheme}
            className="p-2 rounded-full text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            onClick={() => setProfileOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-500/15 border border-indigo-500/30 text-xs font-bold text-indigo-300"
            aria-label="Account menu"
          >
            {(currentUser?.username || 'U')[0].toUpperCase()}
          </button>
        </div>
      </header>

      {/* Search */}
      <div className="px-4 pb-3 bg-slate-950">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chats or messages"
            aria-label="Search chats"
            className="w-full rounded-full border border-slate-800 bg-slate-900/70 py-2.5 pl-10 pr-9 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto px-4 pb-3 bg-slate-950 scrollbar-none" role="group" aria-label="Chat filters">
        {[
          { id: 'all', label: 'All' },
          { id: 'unread', label: 'Unread' },
          { id: 'favorites', label: 'Favourites' },
          { id: 'groups', label: 'Groups' },
        ].map((filter) => {
          const active = activeFilter === filter.id
            || (filter.id === 'groups' && activeTab === 'groups' && activeFilter === 'all');
          return (
            <button
              key={filter.id}
              onClick={() => (filter.id === 'groups' ? selectTab('groups') : selectFilter(filter.id))}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-600/20'
                  : 'bg-slate-800/60 text-slate-400 hover:text-slate-100 hover:bg-slate-800'
              }`}
              aria-pressed={active}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {/* Stacked chat rows */}
      <div className="flex-1 overflow-y-auto px-2 pb-4" aria-label="Conversations">
        {visibleRows.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-8 text-center text-slate-500">
            <MessageSquare className="h-8 w-8 text-slate-700" />
            {!workspaceReady ? (
              <>
                <p className="text-sm font-medium text-slate-300">Setting up your workspace</p>
                <p className="text-xs leading-relaxed">
                  Your account is active, but no rooms were found. Add the backend service key or
                  log out and back in to finish setup.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-slate-400">Nothing here yet</p>
                <p className="text-xs">Try a different filter, or start a new chat with the + button.</p>
              </>
            )}
          </div>
        ) : (
          visibleRows.map((row) => {
            const Icon = row.icon;
            const isActive = activeRoom === row.id;
            const preview = previewForRow(row);
            return (
              <div
                key={`${row.type}-${row.id}`}
                role="button"
                tabIndex={0}
                onClick={() => onSelectRoom(row)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectRoom(row);
                  }
                }}
                className={`group flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${
                  isActive ? 'bg-indigo-500/10' : 'hover:bg-slate-800/50'
                }`}
                aria-current={isActive ? 'true' : undefined}
              >
                <span className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
                  isActive ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-indigo-300 border border-slate-700/60'
                }`}>
                  <Icon className="h-5 w-5" />
                  {row.type === 'dm' && (
                    <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-slate-950 ${
                      row.online ? 'bg-emerald-400' : 'bg-slate-600'
                    }`} />
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className={`truncate text-sm ${row.unread > 0 ? 'font-semibold text-slate-100' : 'font-medium text-slate-200'}`}>
                      {row.type === 'channel' ? `# ${row.name}` : row.name}
                    </span>
                    <span className="shrink-0 text-[10px] text-slate-500">{shortTime(row.preview?.created_at)}</span>
                  </span>
                  <span className="mt-1 flex items-center justify-between gap-2">
                    <span className={`truncate text-xs ${row.unread > 0 ? 'text-slate-300' : 'text-slate-500'}`}>
                      {preview}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {row.unread > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-500 px-1.5 text-[10px] font-bold text-white">
                          {row.unread > 9 ? '9+' : row.unread}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onToggleFavorite(row.id); }}
                        className={`p-1 rounded-full transition-colors ${
                          row.favorite ? 'text-amber-400' : 'text-slate-600 hover:text-amber-400'
                        }`}
                        aria-label={row.favorite ? `Remove ${row.name} from favourites` : `Add ${row.name} to favourites`}
                      >
                        <Star className={`h-3.5 w-3.5 ${row.favorite ? 'fill-current' : ''}`} />
                      </button>
                    </span>
                  </span>
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom navigation */}
      <nav className="safe-bottom flex items-center justify-around border-t border-slate-800/60 bg-slate-900/70 px-2 pt-2" aria-label="Chat sections">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id && activeFilter !== 'groups';
          return (
            <button
              key={tab.id}
              onClick={() => selectTab(tab.id)}
              className={`flex min-w-16 flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-[10px] font-medium transition-colors ${
                active ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-200'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className="h-5 w-5" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Floating add-chat button + action sheet */}
      <div className="absolute bottom-24 right-4 z-30">
        {fabOpen && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setFabOpen(false)} />
            <div className="absolute bottom-14 right-0 z-40 w-48 rounded-xl border border-slate-700/60 bg-slate-900 p-1 shadow-2xl shadow-black/50">
              <button
                onClick={() => runFabAction(onNewChat)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
              >
                <MessageCircle className="h-4 w-4 text-indigo-400" /> New chat
              </button>
              <button
                onClick={() => runFabAction(onNewChannel)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
              >
                <Hash className="h-4 w-4 text-indigo-400" /> New channel
              </button>
              <button
                onClick={() => runFabAction(onNewGroup)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
              >
                <Users className="h-4 w-4 text-indigo-400" /> New group
              </button>
            </div>
          </>
        )}
        <button
          onClick={() => setFabOpen((v) => !v)}
          className="relative z-40 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 active:scale-95 transition-transform"
          aria-label="Add a chat"
          aria-expanded={fabOpen}
        >
          {fabOpen ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
        </button>
      </div>

      {/* Account menu */}
      {profileOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
          <div className="absolute left-4 right-4 top-16 z-50 rounded-xl border border-slate-700/60 bg-slate-900 p-1 shadow-2xl shadow-black/50">
            <button
              onClick={() => { setProfileOpen(false); onOpenEditProfile?.(); }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-200 hover:bg-slate-800"
            >
              <Pencil className="h-4 w-4 text-indigo-400" /> Edit profile
            </button>
            <button
              onClick={() => { setProfileOpen(false); onToggleTheme?.(); }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-200 hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-indigo-400" /> : <Moon className="h-4 w-4 text-indigo-400" />}
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>
            <button
              onClick={() => { setProfileOpen(false); onLogout?.(); }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-red-400 hover:bg-red-500/10"
            >
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </div>
        </>
      )}
    </section>
  );
}
