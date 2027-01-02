import type { LucideIcon } from "lucide-react";
import type { Point } from "../lib/celebrate";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

// `at` is where the row's checkbox is.
export type SwipeAction = { label: string; icon: LucideIcon; run: (at: Point) => unknown; danger?: boolean };

// 72px, and more with larger text.
const actionWidth = () => 4.5 * parseFloat(getComputedStyle(document.documentElement).fontSize);
const EDGE = 24; // the phone's own Back starts here
const SLOP = 10;
const COMPLETE_AT = 0.4; // of the row's width

let closeOpen: (() => void) | null = null; // one row is open at a time

type Props = { right: SwipeAction | null; left: SwipeAction[]; className?: string; children: ReactNode };

// Touch only: a full swipe right runs `right`, and one to the left shows the
// `left` actions, which need a tap. The panels fill just the space the row has
// left, so it needs no background. Everything here is also in the editor.
export function SwipeRow({ right, left, className = "", children }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; from: number; active: boolean } | null>(null);
  const swiped = useRef(false); // the last touch was a swipe, not a tap
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const open = !dragging && x < 0;
  const place = (): Point => {
    const r = root.current!.getBoundingClientRect();
    return { x: r.left + 24, y: r.top + r.height / 2 };
  };
  const full = () => root.current?.offsetWidth || window.innerWidth;
  const width = Math.min(left.length * actionWidth(), full() * 0.75);
  const willRun = right !== null && x >= full() * COMPLETE_AT;

  // Scrolling, or touching anything else, closes it.
  useEffect(() => {
    if (!open) return;
    const close = () => setX(0);
    const outside = (e: Event) => !root.current?.contains(e.target as Node) && close();
    closeOpen = close;
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("scroll", close, true);
    return () => {
      if (closeOpen === close) closeOpen = null;
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("scroll", close, true);
    };
  }, [open]);

  const onDown = (e: PointerEvent) => {
    swiped.current = false;
    if (e.pointerType !== "touch" || !e.isPrimary || busy) return;
    if (e.clientX < EDGE || e.clientX > window.innerWidth - EDGE) return;
    drag.current = { x: e.clientX, y: e.clientY, from: x, active: false };
  };

  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.active) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.5) {
        drag.current = null; // it's a scroll
        return;
      }
      d.active = true;
      d.x = e.clientX; // starts from here, without a jump
      swiped.current = true;
      setDragging(true);
      if (d.from === 0) closeOpen?.();
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    const min = -width - 24;
    const max = d.from < 0 || !right ? 0 : full();
    setX(Math.min(max, Math.max(min, d.from + dx)));
  };

  const onEnd = async (cancelled: boolean) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.active) return;
    setDragging(false);
    if (cancelled) return setX(d.from);
    if (willRun && right) {
      setBusy(true);
      setX(full());
      await right.run(place());
      // Still here when it failed, or in a list that keeps finished items.
      setBusy(false);
      return setX(0);
    }
    // A short way is enough, in either direction.
    const moved = x - d.from;
    setX(x < 0 && (d.from < 0 ? moved < width / 4 : -moved > width / 4) ? -width : 0);
  };

  const run = (action: SwipeAction) => {
    setX(0);
    void action.run(place());
  };

  const panel = "absolute inset-y-0 flex overflow-hidden rounded-xl";
  const glide = dragging ? "" : "transition-[width,translate] duration-200 ease-out";
  const Right = right?.icon;
  return (
    <div
      ref={root}
      className={`relative ${x !== 0 || dragging ? "overflow-hidden" : ""} ${className}`}
      onClickCapture={(e) => {
        const surface = !(e.target as Element).closest("[data-swipe-action]");
        if (!surface || (!swiped.current && !open)) return;
        e.preventDefault();
        e.stopPropagation();
        swiped.current = false;
        if (open) setX(0);
      }}
    >
      {x > 0 && right && Right && (
        <div className={`${panel} left-0 items-center ${glide} ${willRun ? "bg-ok text-surface" : "bg-ok-soft text-ok"}`} style={{ width: x }} aria-hidden>
          <span className="flex items-center gap-2 px-4 text-sm font-semibold whitespace-nowrap">
            <Right className="size-5 shrink-0" />
            {right.label}
          </span>
        </div>
      )}
      {x < 0 && (
        <div className={`${panel} right-0 ${glide}`} style={{ width: -x }} aria-hidden>
          {left.map((action) => (
            <button
              key={action.label}
              type="button"
              tabIndex={-1}
              data-swipe-action
              onClick={() => run(action)}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[0.8125rem] leading-4 font-medium ${action.danger ? "bg-danger-soft text-danger" : "bg-warn-soft text-warn"}`}
            >
              <action.icon className="size-5" />
              {action.label}
            </button>
          ))}
        </div>
      )}
      <div
        className={`touch-pan-y ${glide}`}
        style={{ translate: x === 0 ? undefined : `${x}px` }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={() => void onEnd(false)}
        onPointerCancel={() => void onEnd(true)}
      >
        {children}
      </div>
    </div>
  );
}
