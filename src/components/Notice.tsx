import { X } from "lucide-react";
import { useStore } from "../store/useStore";

// Why the last save failed. On phones it's shown wherever you are looking: above
// the bottom bar, and inside a sheet or the editor, which cover the page.
export function Notice({ phone, className = "" }: { phone?: boolean; className?: string }) {
  const notice = useStore((s) => s.notice);
  const dismiss = useStore((s) => s.dismissNotice);
  if (!notice) return null;

  return (
    <div
      role={phone ? "alert" : undefined}
      className={`flex items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger ${className}`}
    >
      <p className="min-w-0 flex-1 break-words">{notice}</p>
      <button
        type="button"
        onClick={dismiss}
        className={phone ? "-my-3 -mr-4 flex size-11 shrink-0 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-danger" : "rounded p-0.5 hover:brightness-95"}
        aria-label="Dismiss"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
