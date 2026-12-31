import { WifiOff } from "lucide-react";
import { Button } from "../ui/Button";

// Shown on phones instead of the app when nothing could be loaded. Capture has
// its own copy on the phone, so its link works without the PC.
export function Unreachable({ title = "Can't reach your PC", detail, onRetry }: { title?: string; detail?: string | null; onRetry: () => void }) {
  return (
    <div role="alert" className="flex min-h-full flex-col items-center justify-center px-6 py-16 text-center">
      <WifiOff className="size-8 text-caption" aria-hidden />
      <h1 className="mt-4 text-xl font-bold text-title">{title}</h1>
      <p className="mt-2 max-w-xs text-sm text-body">{detail ?? "Check that it's on, and that Tailscale is connected on this phone."}</p>
      <Button onClick={onRetry} className="mt-6 w-full max-w-xs">
        Retry
      </Button>
      <a
        href="/capture/"
        className="mt-3 inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-link underline focus-visible:outline-2 focus-visible:outline-accent"
      >
        Open Capture
      </a>
      <p className="max-w-xs text-sm text-caption">It saves items until the PC is back.</p>
    </div>
  );
}
