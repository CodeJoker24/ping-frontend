import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Smile, Trash2, Edit2, FileText, MoreVertical, X, Check, CheckCheck, Loader2,
} from 'lucide-react';
import { QUICK_REACTIONS } from '../lib/emojis';

function isImageContent(content = '') {
  if (!content) return false;
  const trimmed = content.trim();
  if (trimmed.startsWith('[image] ')) return true;
  return /^https?:\/\/\S+\.(png|jpe?g|gif|webp|svg)(\?\S*)?$/i.test(trimmed);
}

function extractImageUrl(content = '') {
  const trimmed = content.trim();
  if (trimmed.startsWith('[image] ')) return trimmed.slice('[image] '.length).trim().split(/\s+/)[0];
  const m = trimmed.match(/https?:\/\/\S+\.(png|jpe?g|gif|webp|svg)(\?\S*)?/i);
  return m ? m[0] : trimmed;
}

function extractFileUrl(content = '') {
  const trimmed = content.trim();
  if (trimmed.startsWith('[file] ')) return trimmed.slice('[file] '.length).trim().split(/\s+/)[0];
  return trimmed;
}

function fileLabelFromContent(content = '') {
  const url = extractFileUrl(content);
  try {
    const name = decodeURIComponent(url.split('/').pop()?.split('?')[0] || 'Download file');
    return name.length > 48 ? name.slice(0, 45) + '...' : name;
  } catch {
    return 'Download file';
  }
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderContentWithMentions(content, currentUsername) {
  if (!content || !currentUsername) return content;
  const name = escapeRegExp(currentUsername);
  const re = new RegExp(`(@${name})(?=\\b|\\s|$)`, 'ig');
  const parts = content.split(re);
  if (parts.length === 1) return content;
  return parts.map((part, i) => {
    if (part.toLowerCase() === `@${currentUsername.toLowerCase()}`) {
      return (
        <span key={i} className="bg-amber-400/20 text-amber-200 rounded px-0.5 font-medium">
          {part}
        </span>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function dayLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const start = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = start(now) - start(date);
  if (diff === 0) return 'Today';
  if (diff === 86400000) return 'Yesterday';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });
}

function timeLabel(value) {
  if (!value) return '';
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function MessageList({
  messages,
  loadingHistory,
  activeRoomName,
  currentUser,
  typingUsers,
  editingMessageId,
  editingContent,
  setEditingMessageId,
  setEditingContent,
  handleSaveEdit,
  handleDeleteMessage,
  handleToggleReaction,
  readReceipts = {},
  activeRoom,
  focusMessageId,
  onLoadOlder,
  hasOlder = false,
  loadingOlder = false,
}) {
  const [openMenuId, setOpenMenuId] = useState(null);
  const [showReactionPicker, setShowReactionPicker] = useState(null);
  const [lightboxUrl, setLightboxUrl] = useState(null);
  const messageRefs = useRef({});
  const scrollRef = useRef(null);
  const restoreRef = useRef(null);
  const loadLockRef = useRef(false);
  const prevRoomRef = useRef(null);
  const prevCountRef = useRef(0);
  const prevLastIdRef = useRef(null);

  const EMOJI_OPTIONS = QUICK_REACTIONS;

  useEffect(() => {
    if (!loadingOlder) loadLockRef.current = false;
  }, [loadingOlder]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || loadingHistory) return;
    const lastId = messages.length ? messages[messages.length - 1].id : null;

    if (prevRoomRef.current !== activeRoom) {
      el.scrollTop = el.scrollHeight;
    } else if (restoreRef.current) {
      el.scrollTop = el.scrollHeight - restoreRef.current.height + restoreRef.current.top;
      restoreRef.current = null;
    } else if (
      messages.length > prevCountRef.current
      && lastId
      && lastId !== prevLastIdRef.current
      && !focusMessageId
    ) {
      el.scrollTop = el.scrollHeight;
    }

    prevRoomRef.current = activeRoom;
    prevCountRef.current = messages.length;
    prevLastIdRef.current = lastId;
  }, [messages, activeRoom, loadingHistory, focusMessageId]);

  useEffect(() => {
    if (!focusMessageId || loadingHistory) return undefined;
    const el = messageRefs.current[focusMessageId];
    if (!el) return undefined;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('ring-2', 'ring-indigo-400/60');
    const t = setTimeout(() => el.classList.remove('ring-2', 'ring-indigo-400/60'), 1800);
    return () => clearTimeout(t);
  }, [focusMessageId, messages, loadingHistory]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || el.scrollTop > 32) return;
    if (!hasOlder || loadingOlder || loadingHistory || loadLockRef.current) return;
    loadLockRef.current = true;
    restoreRef.current = { height: el.scrollHeight, top: el.scrollTop };
    onLoadOlder?.();
  };

  const requestOlder = () => {
    const el = scrollRef.current;
    if (!el || !hasOlder || loadingOlder || loadLockRef.current) return;
    loadLockRef.current = true;
    restoreRef.current = { height: el.scrollHeight, top: el.scrollTop };
    onLoadOlder?.();
  };

  const toggleMenu = (messageId) => {
    setOpenMenuId(openMenuId === messageId ? null : messageId);
    setShowReactionPicker(null);
  };

  const toggleReactionPicker = (messageId, e) => {
    e.stopPropagation();
    setShowReactionPicker(showReactionPicker === messageId ? null : messageId);
    setOpenMenuId(null);
  };

  const items = useMemo(() => {
    const out = [];
    let previousDay = null;
    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      const day = dayLabel(msg.created_at);
      if (day !== previousDay) {
        out.push({ type: 'divider', label: day, showNotice: previousDay === null, key: `day-${msg.id}` });
        previousDay = day;
      }
      const prev = messages[i - 1];
      const sameSender = prev && (prev.sender_id === msg.sender_id);
      const prevTime = prev?.created_at ? new Date(prev.created_at).getTime() : 0;
      const curTime = msg?.created_at ? new Date(msg.created_at).getTime() : 0;
      const withinWindow = prev && curTime && prevTime && Math.abs(curTime - prevTime) <= 5 * 60 * 1000;
      out.push({ type: 'message', msg, isGroupStart: !(sameSender && withinWindow) });
    }
    return out;
  }, [messages]);

  // "Seen by others" count for a specific message (only readers who read after it was sent).
  const seenByCountFor = (msg) => {
    const roomReceipts = readReceipts?.[activeRoom];
    if (!roomReceipts || typeof roomReceipts !== 'object') return 0;
    const createdAt = msg?.created_at ? new Date(msg.created_at).getTime() : 0;
    return Object.entries(roomReceipts).filter(([uid, ts]) => {
      if (uid === currentUser?.id || !ts) return false;
      const readAt = new Date(ts).getTime();
      return !createdAt || (Number.isFinite(readAt) && readAt >= createdAt);
    }).length;
  };

  const lastOwnMessageId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.sender_id === currentUser?.id) return m.id;
    }
    return null;
  }, [messages, currentUser?.id]);

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      className="wa-stream flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6 space-y-1"
      role="log"
      aria-live="polite"
      aria-relevant="additions"
      aria-label="Messages"
    >
      {loadingHistory ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading messages">
          {[...Array(6)].map((_, i) => (
            <div key={i} className={`flex gap-3 ${i % 3 === 0 ? 'flex-row-reverse' : ''}`}>
              <div className="w-8 h-8 rounded-full bg-slate-800/80 animate-pulse shrink-0" />
              <div className={`space-y-2 ${i % 3 === 0 ? 'items-end' : ''}`}>
                <div className="h-3 w-24 bg-slate-800/80 rounded animate-pulse" />
                <div className={`h-12 bg-slate-800/60 rounded-2xl animate-pulse ${i % 2 === 0 ? 'w-64' : 'w-44'}`} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {hasOlder && (
            <div className="flex justify-center pb-3">
              <button
                type="button"
                onClick={requestOlder}
                disabled={loadingOlder}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/50 bg-slate-800/50 px-3 py-1.5 text-[11px] font-medium text-slate-400 hover:text-indigo-400 hover:border-indigo-500/40 transition-colors disabled:opacity-60"
              >
                {loadingOlder && <Loader2 className="h-3 w-3 animate-spin" />}
                {loadingOlder ? 'Loading earlier…' : 'Load earlier messages'}
              </button>
            </div>
          )}

          {items.length === 0 ? (
            <div className="h-full min-h-64 flex flex-col items-center justify-center text-slate-500 space-y-2 py-20">
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 text-2xl">👋</div>
              <p className="text-base font-medium text-slate-300">No messages yet</p>
              <p className="text-xs text-slate-500 text-center max-w-xs">
                This is the start of {activeRoomTypeLabel(activeRoomName)}. Say hi to get the conversation going.
              </p>
            </div>
          ) : (
            items.map((item) => {
              if (item.type === 'divider') {
                return (
                  <div key={item.key} className="flex flex-col items-center gap-2 py-4">
                    <span className="rounded-full bg-slate-800/70 border border-slate-700/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {item.label}
                    </span>
                    {item.showNotice && (
                      <p className="max-w-sm px-4 text-center text-[10px] leading-relaxed text-slate-500">
                        Messages here are private to this room&apos;s members.
                      </p>
                    )}
                  </div>
                );
              }

              const { msg, isGroupStart } = item;
              const isMe = msg.sender_id === currentUser.id || msg.sender?.id === currentUser.id;
              const isTemp = msg.id.toString().startsWith('temp-');
              const senderName = isMe ? 'You' : (msg.sender?.username || 'User');
              const isMenuOpen = openMenuId === msg.id;
              const isReactionPickerOpen = showReactionPicker === msg.id;
              const avatarLetter = (senderName === 'You' ? (currentUser.username || 'U') : senderName)[0].toUpperCase();
              const messageText = msg.content || '';
              const attachmentUrl = msg.attachmentUrl || msg.attachment_url;
              const attachmentType = msg.attachmentType || msg.attachment_type || '';
              const attachmentName = msg.attachmentName || msg.attachment_name;
              const hasImage = isImageContent(messageText) || (attachmentUrl && attachmentType.startsWith('image/'));
              const imageUrl = attachmentUrl && attachmentType.startsWith('image/') ? attachmentUrl : (hasImage ? extractImageUrl(messageText) : null);
              const hasFile = !hasImage && (messageText.trim().startsWith('[file] ') || (attachmentUrl && !attachmentType.startsWith('image/')));
              const fileUrl = attachmentUrl && !attachmentType.startsWith('image/') ? attachmentUrl : (hasFile ? extractFileUrl(messageText) : null);
              const caption = hasImage
                ? messageText.replace(/^\[image\]\s*\S+\s*/, '').trim()
                : hasFile
                  ? messageText.replace(/^\[file\]\s*\S+\s*/, '').trim()
                  : '';
              const displayText = (hasImage || hasFile) ? caption : messageText;
              const seenByCount = seenByCountFor(msg);
              const showSeen = isMe && msg.id === lastOwnMessageId && !isTemp && seenByCount > 0;

              return (
                <div
                  key={msg.id}
                  ref={(el) => { if (el) messageRefs.current[msg.id] = el; }}
                  className={`flex gap-2 md:gap-3 group relative ${isGroupStart ? 'mt-3' : 'mt-0.5'} ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  {isGroupStart ? (
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                      isMe ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300 border border-slate-700'
                    }`}>
                      {msg.sender?.avatar_url ? (
                        <img src={msg.sender.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover" />
                      ) : avatarLetter}
                    </div>
                  ) : (
                    <div className="w-8 shrink-0" />
                  )}

                  <div className={`max-w-[85%] md:max-w-[70%] min-w-0 ${isMe ? 'items-end text-right' : 'items-start text-left'}`}>
                    {isGroupStart && (
                      <div className={`flex items-center gap-2 mb-1 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                        <span className="text-xs font-semibold text-slate-300">{senderName}</span>
                      </div>
                    )}

                    {editingMessageId === msg.id ? (
                      <div className={`flex items-center gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                        <input
                          type="text"
                          value={editingContent}
                          onChange={(e) => setEditingContent(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') { e.preventDefault(); handleSaveEdit(msg.id); }
                            if (e.key === 'Escape') { e.preventDefault(); setEditingMessageId(null); setEditingContent(''); }
                          }}
                          className="bg-slate-800 border border-indigo-500 rounded-lg px-3 py-1.5 text-sm text-slate-100 focus:outline-none min-w-0 w-full"
                          aria-label="Edit message"
                          autoFocus
                        />
                        <button
                          onClick={() => handleSaveEdit(msg.id)}
                          className="px-2.5 py-1 bg-indigo-600 text-white text-xs rounded-lg font-medium cursor-pointer shrink-0"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => { setEditingMessageId(null); setEditingContent(''); }}
                          className="px-2.5 py-1 bg-slate-800 text-slate-400 text-xs rounded-lg cursor-pointer shrink-0"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className={`wa-bubble ${isMe ? 'wa-bubble-out bg-indigo-600 text-white' : 'wa-bubble-in bg-slate-800/80 text-slate-200 border border-slate-700/60'} ${!isGroupStart ? 'wa-bubble-continued' : ''} p-3 rounded-2xl text-sm leading-relaxed inline-block relative text-left break-words`}>
                          {displayText && (
                            <p className="whitespace-pre-wrap break-words">{renderContentWithMentions(displayText, currentUser?.username)}</p>
                          )}

                          {hasImage && imageUrl && (
                            <div className={displayText ? 'mt-2' : ''}>
                              <button
                                type="button"
                                onClick={() => setLightboxUrl(imageUrl)}
                                className="block cursor-zoom-in"
                                aria-label="Open image"
                              >
                                <img
                                  src={imageUrl}
                                  alt="Shared attachment"
                                  className="max-w-[min(240px,60vw)] max-h-64 rounded-lg border border-slate-700/60 object-cover bg-slate-900/30"
                                  loading="lazy"
                                />
                              </button>
                            </div>
                          )}

                          {hasFile && fileUrl && (
                            <a
                              href={fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className={`flex items-center gap-2 p-2 bg-slate-900/40 rounded-lg border border-slate-700/60 text-xs ${isMe ? 'text-indigo-100' : 'text-indigo-300'} hover:underline ${displayText ? 'mt-2' : ''}`}
                            >
                              <FileText className="w-4 h-4 shrink-0" />
                              <span className="truncate">{attachmentName || fileLabelFromContent(messageText)}</span>
                            </a>
                          )}

                          <span className={`mt-1 flex items-center justify-end gap-1 text-[9px] ${isMe ? 'text-white/70' : 'text-slate-400'}`}>
                            {timeLabel(msg.created_at)}
                            {isMe && (showSeen
                              ? <CheckCheck className="h-3 w-3 text-white" aria-label="Seen" />
                              : <Check className="h-3 w-3" aria-label="Sent" />)}
                          </span>
                        </div>

                        {msg.reactions && msg.reactions.length > 0 && (
                          <div className={`flex flex-wrap gap-1 mt-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                            {(() => {
                              const counts = {};
                              msg.reactions.forEach((r) => { counts[r.emoji] = (counts[r.emoji] || 0) + 1; });
                              const mine = new Set((msg.reactions || []).filter((r) => r.user_id === currentUser?.id).map((r) => r.emoji));
                              return Object.entries(counts).map(([emoji, count]) => (
                                <button
                                  key={emoji}
                                  onClick={() => handleToggleReaction(msg.id, emoji)}
                                  className={`px-1.5 py-0.5 border rounded-md text-[11px] inline-flex items-center gap-1 transition-colors ${mine.has(emoji) ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-200' : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-700/70'}`}
                                  title="Toggle reaction"
                                  aria-label={`React with ${emoji}`}
                                >
                                  <span>{emoji}</span>
                                  {count > 1 && <span className="text-[10px] opacity-80">{count}</span>}
                                </button>
                              ));
                            })()}
                          </div>
                        )}

                        {showSeen && seenByCount > 1 && (
                          <div className={`mt-1 flex items-center gap-1 text-[10px] text-slate-500 ${isMe ? 'justify-end' : 'justify-start'}`}>
                            <CheckCheck className="w-3 h-3 text-indigo-400" />
                            <span>Seen by {seenByCount}</span>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {!isTemp && !editingMessageId && (
                    <>
                      <div className={`hidden md:flex opacity-0 group-hover:opacity-100 transition-opacity items-center gap-1 self-center ${
                        isMe ? 'flex-row-reverse' : 'flex-row'
                      }`}>
                        <div className="relative group/picker">
                          <button className="p-1 text-slate-500 hover:text-slate-300 rounded hover:bg-slate-800 cursor-pointer" aria-label="Add reaction">
                            <Smile className="w-3.5 h-3.5" />
                          </button>
                          <div className="hidden group-hover/picker:flex absolute bottom-full mb-1 bg-slate-900 border border-slate-800 p-1 rounded-lg shadow-xl gap-1 z-20">
                            {EMOJI_OPTIONS.map((emoji) => (
                              <button
                                key={emoji}
                                onClick={() => handleToggleReaction(msg.id, emoji)}
                                className="hover:bg-slate-800 p-1 rounded text-sm cursor-pointer"
                                aria-label={`React ${emoji}`}
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </div>

                        {isMe && (
                          <>
                            <button
                              onClick={() => {
                                setEditingMessageId(msg.id);
                                setEditingContent(msg.content);
                              }}
                              className="p-1 text-slate-500 hover:text-indigo-400 rounded hover:bg-slate-800 cursor-pointer"
                              aria-label="Edit message"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteMessage(msg.id)}
                              className="p-1 text-slate-500 hover:text-red-400 rounded hover:bg-slate-800 cursor-pointer"
                              aria-label="Delete message"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>

                      <div className="md:hidden flex items-start self-start relative">
                        <button
                          onClick={() => toggleMenu(msg.id)}
                          className="p-1 text-slate-500 hover:text-slate-300 rounded hover:bg-slate-800/50 transition-all"
                          aria-label="Message actions"
                          aria-expanded={isMenuOpen}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {isMenuOpen && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setOpenMenuId(null)} />
                            <div className={`absolute z-50 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl shadow-black/50 p-1 min-w-[140px] ${
                              isMe ? 'right-0 top-8' : 'left-0 top-8'
                            }`} role="menu">
                              <button
                                onClick={(e) => toggleReactionPicker(msg.id, e)}
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 rounded-lg transition-all"
                                role="menuitem"
                              >
                                <Smile className="w-3.5 h-3.5" />
                                React
                              </button>
                              {isMe && (
                                <>
                                  <button
                                    onClick={() => {
                                      setEditingMessageId(msg.id);
                                      setEditingContent(msg.content);
                                      setOpenMenuId(null);
                                    }}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 rounded-lg transition-all"
                                    role="menuitem"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => {
                                      handleDeleteMessage(msg.id);
                                      setOpenMenuId(null);
                                    }}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                                    role="menuitem"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </>
                        )}

                        {isReactionPickerOpen && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setShowReactionPicker(null)} />
                            <div className={`absolute z-50 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl shadow-black/50 p-2 ${
                              isMe ? 'right-0 top-8' : 'left-0 top-8'
                            }`}>
                              <div className="flex items-center gap-1">
                                {EMOJI_OPTIONS.map((emoji) => (
                                  <button
                                    key={emoji}
                                    onClick={() => {
                                      handleToggleReaction(msg.id, emoji);
                                      setShowReactionPicker(null);
                                    }}
                                    className="hover:bg-slate-800 p-2 rounded-lg text-lg transition-all hover:scale-110"
                                    aria-label={`React ${emoji}`}
                                  >
                                    {emoji}
                                  </button>
                                ))}
                                <button
                                  onClick={() => setShowReactionPicker(null)}
                                  className="hover:bg-slate-800 p-2 rounded-lg text-slate-400 transition-all"
                                  aria-label="Close reactions"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}

          {typingUsers.size > 0 && (
            <p className="text-xs text-slate-500 italic pl-11 pt-2">
              {Array.from(typingUsers).join(', ')} {typingUsers.size === 1 ? 'is' : 'are'} typing...
            </p>
          )}
        </>
      )}

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            className="absolute top-4 right-4 p-2 text-white/80 hover:text-white bg-black/30 rounded-lg"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close image preview"
          >
            <X className="w-5 h-5" />
          </button>
          <img src={lightboxUrl} alt="Preview" className="max-w-full max-h-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}

function activeRoomTypeLabel(name) {
  if (!name) return 'this conversation';
  if (String(name).startsWith('#')) return String(name);
  if (String(name).startsWith('@')) return `your DM with ${String(name).slice(1)}`;
  return String(name);
}
