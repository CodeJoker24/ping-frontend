import { useState, useRef, useEffect, useMemo } from 'react';
import { Send, Smile, Paperclip, X, Image as ImageIcon, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import EmojiPicker from './EmojiPicker';

export default function MessageInput({ 
  messageInput, 
  handleInputChange, 
  handleSendMessage, 
  activeRoomName,
  onCancelEdit,
  onEditLast,
  members = [],
  isEditing = false,
  onSendAttachment,
}) {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [mentionQuery, setMentionQuery] = useState(null); // string or null
  const [mentionIndex, setMentionIndex] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [pendingFile, setPendingFile] = useState(null); // { file, previewUrl, isImage }
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const pickerRef = useRef(null);

  // Autofocus when room changes
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [activeRoomName]);

  // Close emoji picker on outside click
  useEffect(() => {
    if (!showEmojiPicker) return;
    const onDoc = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) setShowEmojiPicker(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [showEmojiPicker]);

  const mentionSuggestions = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    const seen = new Set();
    return (members || [])
      .filter((m) => m && m.username)
      .filter((m) => {
        const name = m.username.toLowerCase();
        if (seen.has(name)) return false;
        if (q && !name.includes(q)) return false;
        seen.add(name);
        return true;
      })
      .slice(0, 6);
  }, [members, mentionQuery]);

  useEffect(() => { setMentionIndex(0); }, [mentionQuery]);

  const handleEmojiClick = (emoji) => {
    const next = (messageInput || '') + emoji;
    handleInputChange({ target: { value: next } });
    setShowEmojiPicker(false);
    inputRef.current?.focus();
  };

  const detectMention = (value, caretPos) => {
    // Find "@query" token immediately before caret
    const before = value.slice(0, caretPos);
    const match = before.match(/(^|\s)@([a-zA-Z0-9_.-]{0,32})$/);
    if (match) {
      setMentionQuery(match[2]);
    } else {
      setMentionQuery(null);
    }
  };

  const applyMention = (username) => {
    const el = inputRef.current;
    const value = messageInput || '';
    const caret = el ? el.selectionStart : value.length;
    const before = value.slice(0, caret);
    const after = value.slice(caret);
    const replaced = before.replace(/(^|\s)@([a-zA-Z0-9_.-]{0,32})$/, (m, p1) => `${p1}@${username} `);
    const next = replaced + after;
    handleInputChange({ target: { value: next } });
    setMentionQuery(null);
    requestAnimationFrame(() => {
      if (el) {
        const pos = replaced.length;
        el.focus();
        el.setSelectionRange(pos, pos);
      }
    });
  };

  const handleChange = (e) => {
    handleInputChange(e);
    detectMention(e.target.value, e.target.selectionStart);
  };

  const handleKeyDown = (e) => {
    if (mentionQuery !== null && mentionSuggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionIndex((i) => (i + 1) % mentionSuggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionIndex((i) => (i - 1 + mentionSuggestions.length) % mentionSuggestions.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        applyMention(mentionSuggestions[mentionIndex].username);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setMentionQuery(null);
        return;
      }
    }

    if (e.key === 'Escape') {
      if (showEmojiPicker) { setShowEmojiPicker(false); return; }
      if (isEditing && onCancelEdit) { e.preventDefault(); onCancelEdit(); return; }
    }

    if (e.key === 'ArrowUp' && !messageInput.trim() && !isEditing && onEditLast) {
      e.preventDefault();
      onEditLast();
      return;
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage(e);
    }
  };

  const uploadAttachment = async (file) => {
    // Uploads go through the authenticated backend so anon clients cannot write
    // directly to Supabase Storage.
    const form = new FormData();
    form.append('file', file);
    const { data } = await api.post('/api/attachments', form);
    return data; // { url, type, name, size }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File is too large (max 10MB).');
      return;
    }
    const isImage = file.type.startsWith('image/');
    const previewUrl = isImage ? URL.createObjectURL(file) : null;
    setPendingFile({ file, previewUrl, isImage });
  };

  const clearPendingFile = () => {
    if (pendingFile?.previewUrl) URL.revokeObjectURL(pendingFile.previewUrl);
    setPendingFile(null);
  };

  const submitMessage = async (e) => {
    e?.preventDefault?.();
    if (uploading) return;

    // Attachment flow
    if (pendingFile) {
      setUploading(true);
      try {
        const uploaded = await uploadAttachment(pendingFile.file);
        if (!uploaded?.url) throw new Error('No public URL returned');
        const prefix = pendingFile.isImage ? '[image] ' : '[file] ';
        const caption = (messageInput || '').trim();
        const content = caption ? `${prefix}${uploaded.url}\n${caption}` : `${prefix}${uploaded.url}`;
        // Include attachment metadata for backends that accept it; content remains backwards-compatible.
        await onSendAttachment({
          content,
          attachment: uploaded,
        });
        clearPendingFile();
        handleInputChange({ target: { value: '' } });
      } catch (err) {
        console.error('Attachment upload failed:', err);
        toast.error('Upload failed. Please try again.');
      } finally {
        setUploading(false);
      }
      return;
    }

    // Normal message flow (delegates to ChatPage which handles edit/send)
    handleSendMessage(e);
  };

  return (
    <div className="p-3 md:p-4 bg-slate-900/30 border-t border-slate-800/50 backdrop-blur-sm relative safe-bottom">
      {/* Mention suggestions */}
      {mentionQuery !== null && mentionSuggestions.length > 0 && (
        <div className="absolute bottom-full mb-2 left-4 w-[min(16rem,calc(100vw-2rem))] bg-slate-900 border border-slate-700/60 rounded-xl shadow-2xl shadow-black/50 z-30 overflow-hidden">
          <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-800/60">Mention</div>
          {mentionSuggestions.map((m, i) => (
            <button
              key={m.id || m.username}
              type="button"
              onMouseDown={(ev) => { ev.preventDefault(); applyMention(m.username); }}
              className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 ${i === mentionIndex ? 'bg-indigo-500/15 text-indigo-300' : 'text-slate-200 hover:bg-slate-800/70'}`}
            >
              <span className="w-6 h-6 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-300">
                {m.username[0].toUpperCase()}
              </span>
              <span className="truncate">@{m.username}</span>
            </button>
          ))}
        </div>
      )}

      {/* Emoji picker */}
      {showEmojiPicker && (
        <div ref={pickerRef} className="absolute bottom-full mb-2 left-4 z-30 max-w-[calc(100vw-2rem)]">
          <EmojiPicker onSelect={handleEmojiClick} />
        </div>
      )}

      {/* Pending attachment preview */}
      {pendingFile && (
        <div className="mb-2 flex items-center gap-3 p-2 bg-slate-800/60 border border-slate-700/50 rounded-xl">
          {pendingFile.isImage && pendingFile.previewUrl ? (
            <img src={pendingFile.previewUrl} alt="Preview" className="w-14 h-14 object-cover rounded-lg border border-slate-700" />
          ) : (
            <div className="w-14 h-14 rounded-lg bg-slate-700/50 border border-slate-700 flex items-center justify-center">
              <FileText className="w-6 h-6 text-slate-300" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs text-slate-200 truncate">{pendingFile.file.name}</p>
            <p className="text-[10px] text-slate-500">{pendingFile.isImage ? 'Image' : 'File'} ready to send. Add a caption if you like.</p>
          </div>
          <button type="button" onClick={clearPendingFile} className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg" aria-label="Remove attachment">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {isEditing && (
        <div className="mb-2 flex items-center justify-between gap-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-200">
          <span>Editing message — Enter to save, Esc to cancel</span>
          <button type="button" onClick={onCancelEdit} className="text-amber-300 hover:text-white underline">Cancel</button>
        </div>
      )}

      <form 
        onSubmit={submitMessage} 
        className="relative flex items-end gap-1.5 sm:gap-2 min-w-0"
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFileSelect}
          accept="image/*,.pdf,.txt,.doc,.docx,.zip"
          aria-label="Attach file"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-2 shrink-0 rounded-lg transition-all cursor-pointer text-slate-500 hover:text-slate-300 hover:bg-slate-800/50"
          title="Attach file"
          aria-label="Attach file"
          disabled={uploading}
        >
          <Paperclip className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => setShowEmojiPicker((prev) => !prev)}
          className={`p-2 shrink-0 rounded-lg transition-all cursor-pointer ${
            showEmojiPicker 
              ? 'bg-indigo-500/20 text-indigo-400' 
              : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/50'
          }`}
          title="Add Emoji"
          aria-label="Open emoji picker"
          aria-expanded={showEmojiPicker}
        >
          <Smile className="w-5 h-5" />
        </button>

        <div className="relative flex-1">
          <textarea
            ref={inputRef}
            value={messageInput}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={`Message ${activeRoomName || ''}...`}
            className="w-full min-w-0 bg-slate-800/50 border border-slate-700/50 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none rounded-xl py-2.5 pl-4 pr-12 text-sm text-slate-100 placeholder-slate-500 transition-all resize-none min-h-[42px] max-h-36"
            rows={1}
            aria-label="Message input"
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={uploading || (!messageInput.trim() && !pendingFile)}
            className="absolute right-1.5 bottom-1.5 p-2 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-lg transition-all shadow-lg shadow-indigo-600/20"
            aria-label={isEditing ? 'Save edit' : 'Send message'}
            title={isEditing ? 'Save edit' : 'Send'}
          >
            {uploading ? <ImageIcon className="w-4 h-4 animate-pulse" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </form>
      <p className="mt-1.5 text-[10px] text-slate-600 hidden sm:block">Enter to send, Shift+Enter for newline, @ to mention, Esc to cancel edit.</p>
    </div>
  );
}