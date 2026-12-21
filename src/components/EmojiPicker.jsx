
const EMOJIS = [
  '😀','😁','😂','🤣','😊','😍','🥰','😎','🤔','😅','😭','😤',
  '👍','👎','👏','🙏','🔥','🎉','❤️','💯','✅','❌','⭐','👀',
  '💡','🚀','😴','🤝','🎯','📌','✨','💬'
];

export default function EmojiPicker({ onSelect, className = '' }) {
  return (
    <div
      className={`bg-slate-900 border border-slate-700/60 rounded-xl p-2 shadow-2xl shadow-black/40 z-30 ${className}`}
      role="dialog"
      aria-label="Emoji picker"
    >
      <div className="grid grid-cols-8 gap-1">
        {EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onSelect(emoji)}
            className="hover:bg-slate-800 p-1.5 rounded-lg text-lg transition-all hover:scale-110 cursor-pointer"
            aria-label={`Insert ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
