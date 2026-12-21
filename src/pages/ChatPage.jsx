import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import socket from '../lib/socket';
import api from '../lib/api';
import { applyTheme } from '../lib/theme';

import ChatList from '../components/ChatList';
import ChatHeader from '../components/ChatHeader';
import MessageList from '../components/MessageList';
import MessageInput from '../components/MessageInput';
import AddFriendModal from '../components/AddFriendModal';
import CreateChannelModal from '../components/CreateChannelModal';
import CreateGroupModal from '../components/CreateGroupModal';
import GroupSettingsModal from '../components/GroupSettingsModal';
import EditProfileModal from '../components/EditProfileModal';

function getDmId(roomId) {
  if (!roomId || !roomId.includes('_')) return null;
  return roomId.split('_');
}

function loadUnreadCounts(userId) {
  if (!userId) return {};
  try {
    const raw = localStorage.getItem(`ping_unread_${userId}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveUnreadCounts(userId, counts) {
  if (!userId) return;
  try {
    localStorage.setItem(`ping_unread_${userId}`, JSON.stringify(counts));
  } catch {
    // ignore
  }
}

function loadFavorites(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(`ping_favorites_${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveFavorites(userId, ids) {
  if (!userId) return;
  try {
    localStorage.setItem(`ping_favorites_${userId}`, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

function messagePreview(msg) {
  const content = String(msg?.content || '');
  const cleaned = content.replace(/^\[(image|file)\]\s*\S+\s*/i, '').trim()
    || (content.startsWith('[image]') ? 'Photo' : content.startsWith('[file]') ? 'File' : 'Message');
  return {
    content: cleaned,
    sender: msg?.sender?.username || '',
    created_at: msg?.created_at || new Date().toISOString(),
  };
}

export default function ChatPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const typingTimeoutRef = useRef(null);
  const activeRoomRef = useRef('');
  const currentUserRef = useRef(null);
  const messagesRef = useRef([]);
  const loadingOlderRef = useRef(false);
  const pendingFocusRef = useRef(null);
  const focusTimerRef = useRef(null);
  const showChatListRef = useRef(true);

  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : { id: '', username: 'User', email: '' };
  });

  const [channels, setChannels] = useState([]);
  const [groups, setGroups] = useState([]);
  const [friends, setFriends] = useState([]);
  const [activeRoom, setActiveRoom] = useState('');
  const [activeRoomName, setActiveRoomName] = useState('');
  const [activeRoomType, setActiveRoomType] = useState('channel');
  const [messageInput, setMessageInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasOlder, setHasOlder] = useState(true);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [unreadCounts, setUnreadCounts] = useState(() => loadUnreadCounts(currentUser?.id));
  const [favorites, setFavorites] = useState(() => loadFavorites(currentUser?.id));
  const [roomPreviews, setRoomPreviews] = useState({});
  const [showChatList, setShowChatList] = useState(true);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editingContent, setEditingContent] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showChannelModal, setShowChannelModal] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showGroupSettingsModal, setShowGroupSettingsModal] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [readReceipts, setReadReceipts] = useState({}); // { [roomId]: { [userId]: lastReadAt } }
  const [focusMessageId, setFocusMessageId] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [notificationPermission, setNotificationPermission] = useState(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const activeGroupData = groups.find((g) => g.id === activeRoom);
  const currentChannelData = channels.find((ch) => ch.name === activeRoom);

  // Keep refs for socket handlers
  useEffect(() => { activeRoomRef.current = activeRoom; }, [activeRoom]);
  useEffect(() => { currentUserRef.current = currentUser; }, [currentUser]);
  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { showChatListRef.current = showChatList; }, [showChatList]);
  useEffect(() => () => {
    if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
  }, []);

  // Persist unread counts per user
  useEffect(() => {
    saveUnreadCounts(currentUser?.id, unreadCounts);
  }, [unreadCounts, currentUser?.id]);

  // Restore unread counts when user changes (safety)
  useEffect(() => {
    setUnreadCounts(loadUnreadCounts(currentUser?.id));
  }, [currentUser?.id]);

  useEffect(() => {
    saveFavorites(currentUser?.id, favorites);
  }, [favorites, currentUser?.id]);

  useEffect(() => {
    setFavorites(loadFavorites(currentUser?.id));
  }, [currentUser?.id]);

  // Best-effort last-message previews so the chat list looks alive on first load.
  useEffect(() => {
    if (!currentUser?.id) return;
    const roomIds = [
      ...friends.map((f) => [currentUser.id, f.id].sort().join('_')),
      ...channels.map((ch) => ch.name),
      ...groups.map((grp) => grp.id),
    ];
    roomIds.forEach((roomId) => {
      api.get(`/api/messages/${encodeURIComponent(roomId)}`, { params: { limit: 1 } })
        .then((res) => {
          const last = Array.isArray(res.data) ? res.data[0] : null;
          if (last) {
            setRoomPreviews((prev) => (prev[roomId] ? prev : { ...prev, [roomId]: messagePreview(last) }));
          }
        })
        .catch(() => {});
    });
  }, [currentUser?.id, friends, channels, groups]);

  // Route changes always return to the chat list.
  useEffect(() => {
    showChatListRef.current = true;
    setShowChatList(true);
  }, [location.pathname]);

  const applyAndPersistTheme = useCallback((next) => {
    setTheme(next);
    localStorage.setItem('theme', next);
    applyTheme(next);
  }, []);

  const toggleTheme = useCallback(() => {
    applyAndPersistTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, applyAndPersistTheme]);

  const fetchWorkspaceData = async () => {
    if (!currentUser?.id) return;
    try {
      const [chRes, groupRes, friendRes] = await Promise.all([
        api.get(`/api/channels?userId=${currentUser.id}`), 
        api.get(`/api/groups/${currentUser.id}`),
        api.get(`/api/friends/${currentUser.id}`)
      ]);

      const channelList = chRes.data || [];
      setChannels(channelList);
      setGroups(groupRes.data || []);
      setFriends(friendRes.data || []);

      if (channelList.length > 0 && !activeRoomRef.current) {
        setActiveRoom(channelList[0].name);
        setActiveRoomName(channelList[0].name);
        setActiveRoomType('channel');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // A room only counts as "open" when its conversation is actually on screen.
  // On phones the chat list replaces the conversation; on desktop both are visible.
  const isConversationVisible = useCallback((roomId) => {
    if (!roomId || typeof document === 'undefined' || document.hidden) return false;
    if (roomId !== activeRoomRef.current) return false;
    if (window.innerWidth < 768 && showChatListRef.current) return false;
    return true;
  }, []);

  // Emit mark_read when active room/messages change (graceful if backend doesn't support)
  const emitMarkRead = useCallback((roomId) => {
    if (!roomId || !socket.connected || !isConversationVisible(roomId)) return;
    socket.emit('mark_read', { roomId });
  }, [isConversationVisible]);

  const focusMessage = useCallback((id) => {
    if (!id) return;
    if (focusTimerRef.current) clearTimeout(focusTimerRef.current);
    setFocusMessageId(id);
    focusTimerRef.current = setTimeout(() => setFocusMessageId(null), 2500);
  }, []);

  const toggleFavorite = useCallback((roomId) => {
    if (!roomId) return;
    setFavorites((prev) => (
      prev.includes(roomId) ? prev.filter((id) => id !== roomId) : [...prev, roomId]
    ));
  }, []);

  useEffect(() => {
    if (!socket.connected) {
      socket.connect();
      // Pass token in setup for socket auth compatibility (backend may also read handshake.auth)
      socket.emit('setup', { ...currentUser, token: localStorage.getItem('token') || '' });
    }

    fetchWorkspaceData();

    const handleOnlineUsers = (users) => setOnlineUsers(users || []);
    const handleChannelCreated = (newCh) => setChannels((p) => [...p, newCh]);

    const handleAddedToGroup = (newGrp) => {
      setGroups((prev) => {
        if (prev.some((g) => g.id === newGrp.id)) return prev;
        return [...prev, newGrp];
      });
      toast.success(`You were added to group "${newGrp.name}"`);
    };

    const handleGroupUpdated = (updatedGrp) => {
      setGroups((prev) => prev.map((g) => (g.id === updatedGrp.id ? updatedGrp : g)));
    };

    const handleRemovedFromGroup = ({ groupId }) => {
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      toast.error('You were removed from a group.');

      if (activeRoomRef.current === groupId) {
        setMessages([]);
        // fall back handled by effect below or manual fallback
        setActiveRoom((prev) => (prev === groupId ? '' : prev));
      }
    };

    const handleGroupDeleted = ({ groupId }) => {
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      toast.error('Group was deleted by admin.');

      if (activeRoomRef.current === groupId) {
        setMessages([]);
        setActiveRoom((prev) => (prev === groupId ? '' : prev));
      }
    };

    const handleMessageEdited = (upd) => setMessages((prev) => prev.map((m) => (m.id === upd.id ? { ...m, ...upd } : m)));
    const handleMessageDeleted = ({ messageId }) => setMessages((prev) => prev.filter((m) => m.id !== messageId));
    const handleReactionUpdated = ({ messageId, reactions }) => {
      setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, reactions } : m)));
    };

    const handleUserTyping = ({ username, roomId }) => {
      if (roomId && roomId !== activeRoomRef.current) return;
      if (!username || username === currentUserRef.current?.username) return;
      setTypingUsers((prev) => new Set(prev).add(username));
    };
    const handleUserStopTyping = ({ username, roomId }) => {
      if (roomId && roomId !== activeRoomRef.current) return;
      setTypingUsers((prev) => {
        const next = new Set(prev);
        next.delete(username);
        return next;
      });
    };

    // Read receipts (graceful if never emitted)
    const handleReadUpdated = ({ roomId, userId, lastReadAt }) => {
      if (!roomId || !userId) return;
      setReadReceipts((prev) => ({
        ...prev,
        [roomId]: {
          ...(prev[roomId] || {}),
          [userId]: lastReadAt || new Date().toISOString(),
        },
      }));
    };
    const handleReadState = ({ roomId, receipts }) => {
      if (!roomId || !receipts || typeof receipts !== 'object') return;
      setReadReceipts((prev) => ({ ...prev, [roomId]: { ...(prev[roomId] || {}), ...receipts } }));
    };
    const handleMessageError = ({ message } = {}) => {
      if (message) toast.error(message);
    };
    const handleAuthError = ({ message } = {}) => {
      toast.error(message || 'Session expired. Please log in again.');
    };

    socket.on('online_users', handleOnlineUsers);
    socket.on('channel_created', handleChannelCreated);
    socket.on('added_to_group', handleAddedToGroup);
    socket.on('group_updated', handleGroupUpdated);
    socket.on('removed_from_group', handleRemovedFromGroup);
    socket.on('group_deleted', handleGroupDeleted);
    socket.on('message_edited', handleMessageEdited);
    socket.on('message_deleted', handleMessageDeleted);
    socket.on('reaction_updated', handleReactionUpdated);
    socket.on('user_typing', handleUserTyping);
    socket.on('user_stop_typing', handleUserStopTyping);
    socket.on('read_updated', handleReadUpdated);
    socket.on('read_state', handleReadState);
    socket.on('message_error', handleMessageError);
    socket.on('auth_error', handleAuthError);

    return () => {
      socket.off('online_users', handleOnlineUsers);
      socket.off('channel_created', handleChannelCreated);
      socket.off('added_to_group', handleAddedToGroup);
      socket.off('group_updated', handleGroupUpdated);
      socket.off('removed_from_group', handleRemovedFromGroup);
      socket.off('group_deleted', handleGroupDeleted);
      socket.off('message_edited', handleMessageEdited);
      socket.off('message_deleted', handleMessageDeleted);
      socket.off('reaction_updated', handleReactionUpdated);
      socket.off('user_typing', handleUserTyping);
      socket.off('user_stop_typing', handleUserStopTyping);
      socket.off('read_updated', handleReadUpdated);
      socket.off('read_state', handleReadState);
      socket.off('message_error', handleMessageError);
      socket.off('auth_error', handleAuthError);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When active room becomes empty (e.g. removed from group / left last channel), pick a fallback
  useEffect(() => {
    if (activeRoom) return;
    if (channels.length > 0) {
      setActiveRoom(channels[0].name);
      setActiveRoomName(channels[0].name);
      setActiveRoomType('channel');
    } else if (groups.length > 0) {
      setActiveRoom(groups[0].id);
      setActiveRoomName(groups[0].name);
      setActiveRoomType('group');
    } else if (friends.length > 0) {
      const f = friends[0];
      const roomId = [currentUser.id, f.id].sort().join('_');
      if (socket.connected) socket.emit('join_dm', { otherUserId: f.id });
      setActiveRoom(roomId);
      setActiveRoomName(`@${f.username}`);
      setActiveRoomType('dm');
    } else {
      setActiveRoomName('');
      setActiveRoomType('');
    }
  }, [activeRoom, channels, groups, friends, currentUser.id]);

  const showDesktopNotification = useCallback((title, body) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    try {
      const n = new Notification(title, { body: (body || '').slice(0, 120) });
      setTimeout(() => n.close?.(), 4000);
    } catch {
      // ignore
    }
  }, []);

  const maybeNotifyMentionOrMessage = useCallback((msg) => {
    const senderName = msg?.sender?.username || 'Someone';
    const content = msg?.content || '';
    const myName = currentUserRef.current?.username;
    const isMention = myName && new RegExp(`@${myName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\b|\\s|$)`, 'i').test(content);
    const preview = content.replace(/^\[(image|file)\]\s*\S+\s*/i, '').trim() || (content.startsWith('[image]') ? 'Sent an image' : 'New message');

    // Toast for inactive-room message
    if (isMention) {
      toast(`Mentioned by ${senderName}: ${preview.slice(0, 80)}`, { icon: '@' });
      showDesktopNotification(`${senderName} mentioned you`, preview);
    } else {
      toast(`${senderName}: ${preview.slice(0, 80)}`, { icon: '💬' });
      showDesktopNotification(`New message from ${senderName}`, preview);
    }
  }, [showDesktopNotification]);

  useEffect(() => {
    const handleReceiveMessage = (newMsg) => {
      const roomId = newMsg.room_id || newMsg.roomId;
      const fromSelf = newMsg.sender_id === currentUserRef.current?.id;
      if (roomId) {
        setRoomPreviews((prev) => ({ ...prev, [roomId]: messagePreview(newMsg) }));
      }

      // Only treat a message as read when that conversation is genuinely on screen.
      // On mobile, being on the chat list must still leave an unread badge.
      if (isConversationVisible(roomId)) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === newMsg.id)) return prev;

          const filtered = prev.filter(
            (m) => !(m.id.toString().startsWith('temp-') && m.sender_id === newMsg.sender_id && m.content === newMsg.content)
          );

          return [...filtered, newMsg];
        });
        emitMarkRead(roomId);
      } else {
        if (!fromSelf && roomId) {
          setUnreadCounts((prev) => ({ ...prev, [roomId]: (prev[roomId] || 0) + 1 }));
          maybeNotifyMentionOrMessage(newMsg);
        }
      }
    };

    socket.on('receive_message', handleReceiveMessage);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
    };
  }, [emitMarkRead, isConversationVisible, maybeNotifyMentionOrMessage]);

  useEffect(() => {
    if (!activeRoom) {
      setMessages([]);
      return;
    }

    socket.emit('join_room', activeRoom);
    if (activeRoomType === 'dm') {
      const ids = getDmId(activeRoom);
      const otherUserId = ids?.find((id) => id !== currentUser.id);
      if (otherUserId) socket.emit('join_dm', { otherUserId });
    }
    setTypingUsers(new Set());
    setUnreadCounts((prev) => {
      const copy = { ...prev };
      delete copy[activeRoom];
      return copy;
    });

    setLoadingHistory(true);
    setHasOlder(true);
    setFocusMessageId(null);
    api.get(`/api/messages/${encodeURIComponent(activeRoom)}`, { params: { limit: 50 } })
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        setMessages(list);
        const last = list[list.length - 1];
        if (last) {
          setRoomPreviews((prev) => ({ ...prev, [activeRoom]: messagePreview(last) }));
        }
        // A full batch implies there may be older messages to page in.
        setHasOlder(list.length >= 50);
        const pendingFocus = pendingFocusRef.current;
        if (pendingFocus) {
          pendingFocusRef.current = null;
          focusMessage(pendingFocus);
        }
        // mark read after history loads
        emitMarkRead(activeRoom);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoadingHistory(false));
  }, [activeRoom, activeRoomType, emitMarkRead, currentUser.id, focusMessage]);

  const loadOlderMessages = useCallback(async () => {
    if (!activeRoom || loadingOlderRef.current || !hasOlder) return;
    const oldest = messagesRef.current.find((m) => m?.created_at)?.created_at;
    if (!oldest) {
      setHasOlder(false);
      return;
    }

    loadingOlderRef.current = true;
    setLoadingOlder(true);
    try {
      const res = await api.get(`/api/messages/${encodeURIComponent(activeRoom)}`, {
        params: { before: oldest, limit: 40 },
      });
      const older = Array.isArray(res.data) ? res.data : [];
      if (older.length < 40) setHasOlder(false);
      if (older.length) {
        setMessages((prev) => {
          const seen = new Set(prev.map((m) => String(m.id)));
          const fresh = older.filter((m) => !seen.has(String(m.id)));
          return fresh.length ? [...fresh, ...prev] : prev;
        });
      }
    } catch (err) {
      console.error(err);
      toast.error('Could not load older messages.');
    } finally {
      loadingOlderRef.current = false;
      setLoadingOlder(false);
    }
  }, [activeRoom, hasOlder]);

  // When messages change in the visible room, emit mark_read.
  useEffect(() => {
    if (activeRoom && messages.length > 0 && isConversationVisible(activeRoom)) {
      emitMarkRead(activeRoom);
    }
  }, [messages.length, activeRoom, emitMarkRead, isConversationVisible]);

  // Returning to the app with a conversation open clears its badge.
  useEffect(() => {
    const handleVisible = () => {
      const roomId = activeRoomRef.current;
      if (!document.hidden && isConversationVisible(roomId)) {
        emitMarkRead(roomId);
        setUnreadCounts((prev) => {
          if (!prev[roomId]) return prev;
          const copy = { ...prev };
          delete copy[roomId];
          return copy;
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisible);
    return () => document.removeEventListener('visibilitychange', handleVisible);
  }, [emitMarkRead, isConversationVisible]);

  const handleLeaveChannel = async (channel) => {
    const target = channel || currentChannelData;
    if (!target || !currentUser?.id) return;

    const doLocalLeave = () => {
      socket.emit('leave_room', target.name);
      setMessages([]);
      const remainingChannels = channels.filter((c) => c.id !== target.id && c.name !== target.name);
      setChannels(remainingChannels);
      if (remainingChannels.length > 0) {
        setActiveRoom(remainingChannels[0].name);
        setActiveRoomName(remainingChannels[0].name);
        setActiveRoomType('channel');
      } else if (groups.length > 0) {
        setActiveRoom(groups[0].id);
        setActiveRoomName(groups[0].name);
        setActiveRoomType('group');
      } else {
        setActiveRoom('');
        setActiveRoomName('');
        setActiveRoomType('');
      }
    };

    try {
      // Prefer backend API (auth handled by api.js)
      await api.post('/api/channels/leave', { channelId: target.id });
      toast.success(`You left #${target.name}`);
      doLocalLeave();
    } catch (err) {
      console.warn('Leave channel API failed, attempting fallback:', err?.response?.status || err.message);
      // Fallback to direct Supabase delete (legacy) if API not available
      try {
        const { supabase } = await import('../lib/db');
        const { error } = await supabase
          .from('channel_members')
          .delete()
          .eq('user_id', currentUser.id)
          .eq('channel_id', target.id);
        if (error) throw error;
        toast.success(`You left #${target.name}`);
        doLocalLeave();
      } catch (fallbackErr) {
        console.error('Error leaving channel:', fallbackErr);
        toast.error('Failed to leave channel');
      }
    }
  };

  const actuallySendMessage = useCallback((content, extra = {}) => {
    if (!content || !activeRoom) return;

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    socket.emit('stop_typing', { roomId: activeRoom, username: currentUser.username });

    const tempMessage = {
      id: 'temp-' + Date.now(),
      room_id: activeRoom,
      sender_id: currentUser.id,
      content,
      created_at: new Date().toISOString(),
      sender: { username: currentUser.username, avatar_url: currentUser.avatar_url },
      reactions: [],
      ...extra,
    };

    setMessages((prev) => [...prev, tempMessage]);
    setRoomPreviews((prev) => ({ ...prev, [activeRoom]: { ...messagePreview(tempMessage), sender: 'You' } }));

    socket.emit('send_message', {
      roomId: activeRoom,
      senderId: currentUser.id,
      content,
      // attachment metadata for backends that accept it (backwards compatible)
      ...(extra.attachment ? { attachment: extra.attachment, attachmentUrl: extra.attachment.url, attachmentType: extra.attachment.type, attachmentName: extra.attachment.name } : {}),
    });
  }, [activeRoom, currentUser]);

  const handleSendMessage = (e) => {
    e?.preventDefault?.();
    if (!messageInput.trim() || !activeRoom) return;

    // If editing, save instead
    if (editingMessageId) {
      handleSaveEdit(editingMessageId);
      return;
    }

    const content = messageInput.trim();
    setMessageInput('');
    actuallySendMessage(content);
  };

  const handleSendAttachment = async ({ content, attachment }) => {
    // Used by MessageInput after upload
    if (!content || !activeRoom) return;
    actuallySendMessage(content, { attachment, attachmentUrl: attachment?.url, attachmentType: attachment?.type, attachmentName: attachment?.name });
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setMessageInput(value);
    if (!activeRoom) return;
    socket.emit('typing', { roomId: activeRoom, username: currentUser.username });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', { roomId: activeRoom, username: currentUser.username });
    }, 2000);
  };

  const handleCancelEdit = useCallback(() => {
    setEditingMessageId(null);
    setEditingContent('');
    setMessageInput('');
  }, []);

  const handleSaveEdit = (messageId) => {
    const contentToSave = (editingMessageId ? editingContent : messageInput).trim();
    if (!contentToSave || !messageId || messageId.toString().startsWith('temp-')) return;
    socket.emit('edit_message', { messageId, content: contentToSave, roomId: activeRoom });
    // Optimistic local update
    setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, content: contentToSave, edited: true } : m)));
    setEditingMessageId(null);
    setEditingContent('');
    setMessageInput('');
  };

  const handleDeleteMessage = (messageId) => {
    if (messageId.toString().startsWith('temp-')) return;
    socket.emit('delete_message', { messageId, roomId: activeRoom });
    // Optimistic
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
  };

  const handleToggleReaction = (messageId, emoji) => {
    if (messageId.toString().startsWith('temp-')) return;
    socket.emit('toggle_reaction', { messageId, userId: currentUser.id, emoji, roomId: activeRoom });
  };

  const handleEditLast = useCallback(() => {
    // Find last own message (non-temp)
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.sender_id === currentUser.id && !m.id.toString().startsWith('temp-')) {
        setEditingMessageId(m.id);
        setEditingContent(m.content || '');
        setMessageInput(m.content || '');
        return;
      }
    }
  }, [messages, currentUser.id]);

  const handleLogout = () => {
    socket.disconnect();
    localStorage.clear();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const handleEnableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      toast.error('Notifications are not supported in this browser.');
      setNotificationPermission('unsupported');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      if (perm === 'granted') toast.success('Notifications enabled');
      else toast('Notifications not enabled', { icon: '🔕' });
    } catch {
      toast.error('Could not enable notifications');
    }
  };

  const openRoomById = useCallback((roomId) => {
    if (!roomId) return;
    const channel = channels.find((c) => c.name === roomId);
    if (channel) {
      setActiveRoom(channel.name);
      setActiveRoomName(channel.name);
      setActiveRoomType('channel');
      return;
    }
    const group = groups.find((g) => g.id === roomId);
    if (group) {
      setActiveRoom(group.id);
      setActiveRoomName(group.name);
      setActiveRoomType('group');
      return;
    }
    const ids = getDmId(roomId);
    if (ids) {
      const otherId = ids.find((id) => id !== currentUser.id);
      const friend = friends.find((f) => f.id === otherId);
      if (socket.connected && otherId) socket.emit('join_dm', { otherUserId: otherId });
      setActiveRoom(roomId);
      setActiveRoomName(`@${friend?.username || otherId || 'Direct message'}`);
      setActiveRoomType('dm');
      return;
    }
    setActiveRoom(roomId);
    setActiveRoomName(roomId);
    setActiveRoomType('');
  }, [channels, groups, friends, currentUser.id]);

  const selectRoom = useCallback((row) => {
    if (!row?.id) return;
    showChatListRef.current = false;
    openRoomById(row.id);
    setShowChatList(false);
    setUnreadCounts((prev) => {
      const copy = { ...prev };
      delete copy[row.id];
      return copy;
    });
  }, [openRoomById]);

  const handleSelectSearchResult = (msg) => {
    const roomId = msg.room_id || msg.roomId;
    showChatListRef.current = false;
    setShowChatList(false);
    if (roomId && roomId !== activeRoom) {
      // Focus after the target room's history has loaded.
      pendingFocusRef.current = msg.id;
      openRoomById(roomId);
      return;
    }
    focusMessage(msg.id);
  };

  // Members for mention suggestions (best-effort; derived from available data)
  const mentionMembers = useMemo(() => {
    const list = [];
    const seen = new Set();
    const push = (u) => {
      if (!u) return;
      const id = u.id || u.user_id || u.username;
      const username = u.username || u.name;
      if (!username) return;
      const key = (u.id || username).toString();
      if (seen.has(key)) return;
      seen.add(key);
      list.push({ id: u.id || id, username });
    };

    // friends
    friends.forEach(push);
    // group members (active group)
    if (activeGroupData?.group_members) {
      activeGroupData.group_members.forEach((m) => push(m.profiles || m.users || m));
    }
    // online users may be IDs only; include current user for completeness
    push(currentUser);

    // Include any message senders from current room as a fallback source
    messages.forEach((m) => { if (m.sender) push(m.sender); });

    return list.filter((m) => m.username && m.username !== currentUser?.username);
  }, [friends, activeGroupData, currentUser, messages]);

  // DM other user for header status
  const dmOtherUser = useMemo(() => {
    if (activeRoomType !== 'dm') return null;
    const ids = getDmId(activeRoom);
    if (!ids || !currentUser?.id) return null;
    const otherId = ids.find((id) => id !== currentUser.id);
    return friends.find((f) => f.id === otherId) || { id: otherId, username: activeRoomName?.replace(/^@/, '') };
  }, [activeRoomType, activeRoom, currentUser?.id, friends, activeRoomName]);

  // Sync editingContent when editingMessageId changes (for MessageList inline edit)
  useEffect(() => {
    if (editingMessageId) {
      const msg = messages.find((m) => m.id === editingMessageId);
      if (msg) {
        setEditingContent(msg.content || '');
        setMessageInput(msg.content || '');
      }
    }
    // Intentionally not depending on messages to avoid overwriting in-progress typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingMessageId]);

  // Keep MessageList's inline edit in sync with input
  const handleSetEditingContent = (val) => {
    setEditingContent(val);
    // also mirror to input when editing via inline editor
    setMessageInput(val);
  };

  return (
    <div className="ping-chat flex h-[100dvh] bg-slate-950 text-slate-100 overflow-hidden font-sans selection:bg-indigo-500 selection:text-white relative">
      <div className={`${showChatList ? 'flex' : 'hidden'} h-full w-full md:flex md:w-[360px] lg:w-[380px] shrink-0`}>
        <ChatList
          currentUser={currentUser}
          channels={channels}
          groups={groups}
          friends={friends}
          activeRoom={activeRoom}
          unreadCounts={unreadCounts}
          onlineUsers={onlineUsers}
          roomPreviews={roomPreviews}
          favorites={favorites}
          workspaceReady={channels.length > 0 || groups.length > 0 || friends.length > 0}
          onToggleFavorite={toggleFavorite}
          onSelectRoom={selectRoom}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenEditProfile={() => setShowEditProfile(true)}
          onLogout={handleLogout}
          onNewChat={() => setShowAddModal(true)}
          onNewChannel={() => setShowChannelModal(true)}
          onNewGroup={() => setShowGroupModal(true)}
        />
      </div>

      <main className={`${showChatList ? 'hidden md:flex' : 'flex'} min-w-0 flex-1 flex-col bg-slate-950 relative overflow-hidden`}>
  <ChatHeader 
    activeRoomName={activeRoomName} 
    activeRoomType={activeRoomType}
    activeGroupData={activeGroupData}
    currentChannelData={currentChannelData}
    onBack={() => { showChatListRef.current = true; setShowChatList(true); }}
    onOpenGroupSettings={() => setShowGroupSettingsModal(true)}
    onLeaveChannel={handleLeaveChannel}
    activeRoom={activeRoom}
    onSelectSearchResult={handleSelectSearchResult}
    notificationPermission={notificationPermission}
    onEnableNotifications={handleEnableNotifications}
    dmOtherUser={dmOtherUser}
    onlineUsers={onlineUsers}
  />
  
  {activeRoom ? (
    <>
      <MessageList
        messages={messages}
        loadingHistory={loadingHistory}
        activeRoomName={activeRoomName}
        currentUser={currentUser}
        typingUsers={typingUsers}
        editingMessageId={editingMessageId}
        editingContent={editingContent}
        setEditingMessageId={setEditingMessageId}
        setEditingContent={handleSetEditingContent}
        handleSaveEdit={handleSaveEdit}
        handleDeleteMessage={handleDeleteMessage}
        handleToggleReaction={handleToggleReaction}
        readReceipts={readReceipts}
        activeRoom={activeRoom}
        focusMessageId={focusMessageId}
        onLoadOlder={loadOlderMessages}
        hasOlder={hasOlder}
        loadingOlder={loadingOlder}
      />

      <MessageInput
        messageInput={messageInput}
        handleInputChange={handleInputChange}
        handleSendMessage={handleSendMessage}
        activeRoomName={activeRoomName}
        onCancelEdit={handleCancelEdit}
        onEditLast={handleEditLast}
        members={mentionMembers}
        isEditing={!!editingMessageId}
        onSendAttachment={handleSendAttachment}
      />
    </>
  ) : (
    
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-950">
      <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4 text-indigo-400">
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
        </svg>
      </div>

      <h3 className="text-lg font-semibold text-slate-100 mb-1">
        No active channels
      </h3>
      
      <p className="text-sm text-slate-400 max-w-sm mb-6">
        You are not currently in any conversations. Pick a chat below or create a new channel to start messaging.
      </p>

      <button
        onClick={() => setShowChannelModal(true)}
        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-xl shadow-lg shadow-indigo-600/20 transition-all cursor-pointer"
      >
        + Create Channel
      </button>
    </div>
  )}
</main>

      {showChannelModal && (
        <CreateChannelModal
          currentUser={currentUser}
          onClose={() => setShowChannelModal(false)}
          onChannelCreated={(ch) => {
            setChannels((p) => [...p, ch]);
            setActiveRoom(ch.name);
            setActiveRoomName(ch.name);
            setActiveRoomType('channel');
            showChatListRef.current = false;
            setShowChatList(false);
          }}
        />
      )}

      {showGroupModal && (
        <CreateGroupModal
          currentUser={currentUser}
          friends={friends}
          onClose={() => setShowGroupModal(false)}
          onGroupCreated={async () => {
            const res = await api.get(`/api/groups/${currentUser.id}`);
            setGroups(res.data || []);
          }}
        />
      )}

      {showGroupSettingsModal && activeGroupData && (
        <GroupSettingsModal
          currentUser={currentUser}
          group={activeGroupData}
          friends={friends}
          onClose={() => setShowGroupSettingsModal(false)}
          onGroupUpdated={async () => {
            const res = await api.get(`/api/groups/${currentUser.id}`);
            setGroups(res.data || []);
          }}
        />
      )}

      {showAddModal && (
        <AddFriendModal
          currentUser={currentUser}
          onClose={() => setShowAddModal(false)}
          onFriendAdded={() => api.get(`/api/friends/${currentUser.id}`).then((res) => setFriends(res.data || []))}
        />
      )}

      {showEditProfile && (
        <EditProfileModal
          currentUser={currentUser}
          onClose={() => setShowEditProfile(false)}
          onSaved={(updated) => {
            setCurrentUser(updated);
            // Refresh socket identity with the new token/username.
            if (socket.connected) {
              socket.emit('setup', { ...updated, token: localStorage.getItem('token') || '' });
            }
          }}
        />
      )}
    </div>
  );
}