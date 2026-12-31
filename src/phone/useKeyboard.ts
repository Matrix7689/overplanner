import { useEffect, useState } from "react";

const typing = () => !!document.activeElement?.matches("textarea, input:not([type=checkbox], [type=radio], [type=range], [type=color], [type=date]), [contenteditable=true]");

// Whether the on-screen keyboard is open. A field can keep its focus after the
// keyboard is dismissed, so both are checked. Some browsers shrink the window
// for the keyboard and others only cover it: `--keyboard` on <html> is the
// covered height, for what must stay above it.
export function useKeyboard(): boolean {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    let width = window.innerWidth;
    let tallest = window.innerHeight;
    const update = () => {
      if (window.innerWidth !== width) {
        width = window.innerWidth;
        tallest = 0; // turned
      }
      tallest = Math.max(tallest, window.innerHeight);
      const zoomed = viewport.scale > 1.05;
      const shown = !zoomed && typing() && tallest - viewport.height > 150;
      const covered = shown ? Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop)) : 0;
      document.documentElement.style.setProperty("--keyboard", `${covered}px`);
      setOpen(shown);
    };
    const events: [EventTarget, string][] = [
      [viewport, "resize"],
      [viewport, "scroll"],
      [document, "focusin"],
      [document, "focusout"],
    ];
    for (const [target, type] of events) target.addEventListener(type, update);
    return () => {
      for (const [target, type] of events) target.removeEventListener(type, update);
      document.documentElement.style.removeProperty("--keyboard");
    };
  }, []);

  return open;
}
