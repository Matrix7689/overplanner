import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { dismissToast, shownToasts, useToasts, type Toast } from "../lib/toasts";

const MESSAGE_MS = 4000;

// Bottom right, or above the bottom bar or keyboard on phones. It works while a
// dialog is open: aria-live keeps the dialog from hiding it from screen readers,
// and stopping the pointer event keeps a click here from counting as one outside.
export function Toasts() {
  const toasts = useToasts((s) => s.toasts);
  return (
    <div
      aria-live="polite"
      onPointerDown={(e) => e.stopPropagation()}
      className="pointer-events-none fixed right-4 bottom-4 z-[95] flex w-88 flex-col gap-2 max-md:right-3 max-md:bottom-[calc(max(var(--keyboard,0px),4rem+env(safe-area-inset-bottom))+0.75rem)] max-md:left-3 max-md:w-auto"
    >
      {shownToasts(toasts).map((t) => (
        <ToastCard key={t.id} toast={t} />
      ))}
    </div>
  );
}

function ToastCard({ toast: { id, kind, text } }: { toast: Toast }) {
  const error = kind === "error";
  // The time left; it stands still under a finger or the mouse, or with focus.
  const left = useRef(MESSAGE_MS);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (error || paused) return;
    const started = Date.now();
    const timer = setTimeout(() => dismissToast(id), left.current);
    return () => {
      clearTimeout(timer);
      left.current = Math.max(500, left.current - (Date.now() - started));
    };
  }, [id, error, paused]);

  return (
    <div
      role={error ? "alert" : "status"}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`pop-shadow animate-pop pointer-events-auto flex items-start rounded-xl border pl-4 text-sm ${
        error ? "border-danger/30 bg-danger-soft text-danger" : "border-line bg-surface text-title"
      }`}
    >
      <p className="min-w-0 flex-1 py-3 break-words">{text}</p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => dismissToast(id)}
        className="flex size-11 shrink-0 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
