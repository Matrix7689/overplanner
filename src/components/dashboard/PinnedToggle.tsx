import { Pin } from "lucide-react";

// Shows only pinned tasks, and hides categories without any.
export function PinnedToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onToggle}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
        on ? "border-accent bg-accent text-white" : "border-line bg-surface text-caption hover:text-title"
      }`}
    >
      <Pin className="size-3.5" />
      Pinned Tasks
    </button>
  );
}
