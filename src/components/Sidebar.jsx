import { useState, useEffect } from 'react';
import { MessageSquare, Hash, Plus, MessageCircle, LogOut, Users, X, ChevronDown, ChevronRight, Pencil, Sun, Moon } from 'lucide-react';
import api from '../lib/api';
import socket from '../lib/socket';

function SectionHeader({ title, count, isCollapsed, onToggle, onAdd }) {
  return (
    <div className="flex items-center justify-between px-3 py-1.5 group">
      <button
        onClick={onToggle}
        className="flex items-center gap-1.5 hover:text-slate-200 transition-colors flex-1"
        aria-expanded={!isCollapsed}
        aria-label={`${isCollapsed ? 'Expand' : 'Collapse'} ${title}`}
      >
        {isCollapsed ? (
          <ChevronRight className="w-3 h-3 text-slate-500" />
        ) : (
          <ChevronDown className="w-3 h-3 text-slate-500" />
        )}
        <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
          {title} {count > 0 && `(${count})`}
        </p>
      </button>
      {onAdd && !isCollapsed && (
        <button
          onClick={onAdd}
          className="p-1 rounded-lg text-slate-400 hover:text-indigo-400 transition-all hover:bg-slate-700/50 opacity-100"
          aria-label={`Add ${title}`}
          title={`Add ${title}`}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

function RoomItem({ name, icon: Icon, isActive, unread, onClick, showOnline, isOnline }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-all group ${
        isActive
          ? 'bg-indigo-500/10 text-indigo-400'
          : 'text-slate-400 hover:bg-slate-700/30 hover:text-slate-200'
      }`}
      aria-current={isActive ? 'true' : undefined}
      aria-label={name}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-indigo-400' : 'text-slate-500'}`} />
        <span className="truncate">{name}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {unread > 0 && (
          <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-500 text-white rounded-full min-w-[20px] text-center" aria-label={`${unread} unread`}>
            {unread > 9 ? '9+' : unread}
          </span>
        )}
        {showOnline && (
          <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-slate-600'}`} aria-label={isOnline ? 'Online' : 'Offline'} />
        )}
      </div>
    </button>
  );
}

export default function Sidebar({
  currentUser,
  channels = [],
  groups = [],
  friends: initialFriends = [],
  activeRoom,
  mobileMenuOpen,
  setMobileMenuOpen,
  selectChannel,
  selectGroup,
  startDirectMessage,
  unreadCounts = {},
  onlineUsers = [],
  setShowChannelModal,
  setShowGroupModal,
  setShowAddModal,
  handleLogout,
  onOpenEditProfile,
  theme = 'dark',
  onToggleTheme,
}) {
  const [collapsedSections, setCollapsedSections] = useState({
    channels: false,
    groups: false,
    dms: false
  });

  const [friendsList, setFriendsList] = useState(initialFriends);

  useEffect(() => {
    setFriendsList(initialFriends);
  }, [initialFriends]);

  const fetchFriends = async () => {
    if (!currentUser?.id) return;
    try {
      const res = await api.get(`/api/friends/${currentUser.id}`);
      setFriendsList(res.data || []);
    } catch (err) {
      console.error("Failed to load friends list:", err);
    }
  };

  useEffect(() => {
    if (!currentUser?.id) return;

    socket.on("friend_added", fetchFriends);

    return () => {
      socket.off("friend_added", fetchFriends);
    };
    // fetchFriends is recreated only when the user id changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  // Close drawer on Escape (responsive polish)
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen, setMobileMenuOpen]);

  const uniqueFriends = Array.from(new Map(friendsList.map((f) => [f.id, f])).values());
  const uniqueGroups = Array.from(new Map(groups.map((g) => [g.id, g])).values());

  const toggleSection = (section) => {
    setCollapsedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  return (
    <>
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 w-full bg-slate-900 border-r border-slate-800/60 flex flex-col transform transition-all duration-300 ease-in-out md:translate-x-0 md:static md:w-72 shrink-0 ${
        mobileMenuOpen ? 'translate-x-0 shadow-2xl shadow-black/50' : '-translate-x-full'
      }`}>
        <div className="p-4 border-b border-slate-800/60 flex items-center justify-between bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-500/20">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-white">Ping</span>
              <p className="text-[10px] text-slate-400 -mt-0.5">
                <span className="md:hidden">Chats</span>
                <span className="hidden md:inline">Workspace</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onToggleTheme}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg transition-all"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button 
              onClick={() => setMobileMenuOpen(false)} 
              className="md:hidden p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg transition-all"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-track-slate-800 scrollbar-thumb-slate-700">
          <div id="wa-channels" className="p-2">
            <SectionHeader
              title="Channels"
              count={channels.length}
              isCollapsed={collapsedSections.channels}
              onToggle={() => toggleSection('channels')}
              onAdd={() => setShowChannelModal(true)}
            />
            {!collapsedSections.channels && (
              <nav className="space-y-0.5 mt-1" aria-label="Channels">
                {channels.map((room) => {
                  const isActive = activeRoom === room.name;
                  const unread = unreadCounts[room.name] || 0;
                  return (
                    <RoomItem
                      key={room.id}
                      name={room.name}
                      icon={Hash}
                      isActive={isActive}
                      unread={unread}
                      onClick={() => selectChannel(room)}
                    />
                  );
                })}
              </nav>
            )}
          </div>

          <div id="wa-groups" className="p-2">
            <SectionHeader
              title="Groups"
              count={uniqueGroups.length}
              isCollapsed={collapsedSections.groups}
              onToggle={() => toggleSection('groups')}
              onAdd={() => setShowGroupModal(true)}
            />
            {!collapsedSections.groups && (
              <nav className="space-y-0.5 mt-1" aria-label="Groups">
                {uniqueGroups.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-slate-500 italic">No groups joined</p>
                ) : (
                  uniqueGroups.map((group) => {
                    const isActive = activeRoom === group.id;
                    const unread = unreadCounts[group.id] || 0;
                    return (
                      <RoomItem
                        key={group.id}
                        name={group.name}
                        icon={Users}
                        isActive={isActive}
                        unread={unread}
                        onClick={() => selectGroup && selectGroup(group)}
                      />
                    );
                  })
                )}
              </nav>
            )}
          </div>

          <div id="wa-dms" className="p-2 pb-4">
            <SectionHeader
              title="Direct Messages"
              count={uniqueFriends.length}
              isCollapsed={collapsedSections.dms}
              onToggle={() => toggleSection('dms')}
              onAdd={() => setShowAddModal(true)}
            />
            {!collapsedSections.dms && (
              <nav className="space-y-0.5 mt-1" aria-label="Direct messages">
                {uniqueFriends.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-slate-500 italic">No contacts yet</p>
                ) : (
                  uniqueFriends.map((friend) => {
                    const dmRoomId = [currentUser?.id, friend.id].sort().join('_');
                    const isActive = activeRoom === dmRoomId;
                    const isOnline = onlineUsers.includes(friend.id);
                    const unread = unreadCounts[dmRoomId] || 0;

                    return (
                      <RoomItem
                        key={friend.id}
                        name={friend.username}
                        icon={MessageCircle}
                        isActive={isActive}
                        unread={unread}
                        onClick={() => startDirectMessage(friend)}
                        showOnline={true}
                        isOnline={isOnline}
                      />
                    );
                  })
                )}
              </nav>
            )}
          </div>
        </div>

        {/* Mobile: quick chat tabs + new-chat action, like a WhatsApp-style list screen. */}
        <nav className="md:hidden flex items-center justify-around border-t border-slate-800/60 bg-slate-900/80 px-2 py-1.5" aria-label="Chat sections">
          {[
            { id: 'wa-channels', label: 'Chats' },
            { id: 'wa-groups', label: 'Groups' },
            { id: 'wa-dms', label: 'Contacts' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => document.getElementById(tab.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors"
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <button
          onClick={() => setShowAddModal(true)}
          className="md:hidden fixed bottom-28 right-5 z-10 h-12 w-12 rounded-full bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 flex items-center justify-center active:scale-95 transition-transform"
          aria-label="Start a new chat"
          title="New chat"
        >
          <Pencil className="h-5 w-5" />
        </button>

        <div className="safe-bottom p-3 border-t border-slate-800/60 bg-slate-800/20 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-800/30 border border-slate-700/30 hover:border-slate-700/50 transition-all">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                {currentUser?.avatar_url ? (
                  <img src={currentUser.avatar_url} alt="" className="w-9 h-9 rounded-xl object-cover border border-indigo-500/30" />
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500/20 to-indigo-600/20 border border-indigo-500/30 flex items-center justify-center font-bold text-indigo-300 text-sm">
                    {(currentUser?.username || 'U')[0].toUpperCase()}
                  </div>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-slate-900 shadow-sm shadow-emerald-500/30" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-100 truncate">{currentUser?.username || 'User'}</p>
                <p className="text-[10px] text-slate-400">
                  {onlineUsers.length} {onlineUsers.length === 1 ? 'member' : 'members'} online
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={onOpenEditProfile}
                className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-all"
                title="Edit profile"
                aria-label="Edit profile"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={handleLogout}
                className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                title="Log Out"
                aria-label="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}