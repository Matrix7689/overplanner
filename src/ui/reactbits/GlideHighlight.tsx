// Adapted from ReactBits "GlideSelect", (c) 2026 David Haz, MIT + Commons
// Clause: see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Micro/GlideSelect/GlideSelect.tsx
//
// Changes: only the highlight that glides between options is left, made to sit
// inside a Radix Select list. Their menu can't scroll or open outside its
// parent; Radix's does both, and brings type-to-find.
import { useEffect, useRef, type FocusEvent, type ReactNode } from "react";

const LEAVE_MS = 100;
const SCROLL_MS = 120;

const optionOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>("[role=option]") : null;

// Radix moves focus to the option under the pointer or the arrow keys, so the
// highlight follows focus.
export function GlideHighlight({ children }: { children: ReactNode }) {
  const pill = useRef<HTMLSpanElement>(null);
  const leaving = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const shown = useRef(false);
  const scrolledAt = useRef(-Infinity);

  useEffect(() => {
    // Radix's viewport does the scrolling; scroll events don't bubble.
    const onScroll = () => {
      scrolledAt.current = performance.now();
    };
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll, { capture: true });
      clearTimeout(leaving.current);
    };
  }, []);

  const onFocus = (e: FocusEvent) => {
    const option = optionOf(e.target);
    const el = pill.current;
    if (!option || !el) return;
    clearTimeout(leaving.current);
    const jump = !shown.current || performance.now() - scrolledAt.current < SCROLL_MS;
    shown.current = true;
    el.style.transitionDuration = jump ? "0ms, 150ms" : "";
    el.style.height = `${option.offsetHeight}px`;
    el.style.transform = `translateY(${option.offsetTop}px)`;
    el.style.opacity = "1";
  };
  const onBlur = (e: FocusEvent) => {
    if (optionOf(e.relatedTarget)) return;
    clearTimeout(leaving.current);
    leaving.current = setTimeout(() => {
      shown.current = false;
      if (pill.current) pill.current.style.opacity = "0";
    }, LEAVE_MS);
  };

  return (
    <div className="relative" onFocus={onFocus} onBlur={onBlur}>
      <span
        ref={pill}
        className="pointer-events-none absolute inset-x-0 top-0 rounded-lg bg-soft opacity-0 transition-[transform,opacity] duration-[200ms,150ms] ease-[cubic-bezier(0.23,1,0.32,1)]"
        aria-hidden
      />
      {children}
    </div>
  );
}
