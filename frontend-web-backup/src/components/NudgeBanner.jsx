export default function NudgeBanner({ nudge, onDismiss }) {
  if (!nudge) return null;

  return (
    <div className="nudge-pulse bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3 flex items-center justify-between">
      <p className="text-amber-300 text-sm font-medium">💡 {nudge}</p>
      <button
        onClick={onDismiss}
        className="text-amber-500/60 hover:text-amber-300 text-xs ml-3"
      >
        ✕
      </button>
    </div>
  );
}
