// Adapted from ReactBits "SpotlightCard", (c) 2026 David Haz, MIT + Commons
// Clause: see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Components/SpotlightCard/SpotlightCard.tsx
//
// Changes: only the circle of light is left (no beam, grain, drifting light,
// press flare or light/dark presets); no padding, corners, shadow or surface of
// its own; listens on the card instead of the whole window, so a mouse move
// wakes one card and not all of them; mouse only; can be disabled, for dragging;
// follows reduced motion as it changes.
import { useEffect, useRef, type HTMLAttributes } from "react";
import { useReducedMotion } from "./environment";

type Props = HTMLAttributes<HTMLDivElement> & {
  color: string;
  disabled?: boolean;
};

const SIZE = 260;
const FILL = 0.16; // opacity of the light on the card
const RIM = 0.7; // and along its edge

// A soft falloff: a plain two-stop gradient shows a visible edge.
const STOPS = [1, 0.86, 0.6, 0.35, 0.17, 0.06, 0];
const falloff = (color: string) => STOPS.map((a, i) => `color-mix(in srgb, ${color} ${a * 100}%, transparent) ${(i / (STOPS.length - 1)) * 100}%`).join(", ");

export function SpotlightCard({ color, disabled = false, className = "", children, ...rest }: Props) {
  const still = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLSpanElement>(null);
  const rim = useRef<HTMLSpanElement>(null);
  const check = useRef(() => {});

  useEffect(() => {
    const card = root.current;
    if (!card || !light.current || !rim.current || disabled) return;
    const layers = [light.current, rim.current];
    const at = { x: 0, y: 0, shown: 0 };
    let pointer: { x: number; y: number } | null = null; // on screen
    let focus: Element | null = null;
    let raf = 0;
    let last = 0;

    const draw = () => {
      for (const el of layers) {
        el.style.setProperty("--x", `${at.x.toFixed(1)}px`);
        el.style.setProperty("--y", `${at.y.toFixed(1)}px`);
      }
      light.current!.style.opacity = String(at.shown * FILL);
      rim.current!.style.opacity = String(at.shown * RIM);
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      let { x, y } = at;
      const box = card.getBoundingClientRect();
      if (focus && !card.contains(focus)) focus = null;
      if (pointer) {
        x = pointer.x - box.left;
        y = pointer.y - box.top;
      } else if (focus) {
        const f = focus.getBoundingClientRect();
        x = f.left + f.width / 2 - box.left;
        y = f.top + f.height / 2 - box.top;
      }
      const target = pointer || focus ? 1 : 0;
      // Appears where the mouse is, rather than gliding in from its last place.
      const follow = still || at.shown < 0.02 ? 1 : 1 - Math.exp(-dt / 0.08);
      const fade = still ? 1 : 1 - Math.exp(-dt / (target ? 0.1 : 0.25));
      at.x += (x - at.x) * follow;
      at.y += (y - at.y) * follow;
      at.shown += (target - at.shown) * fade;
      const settled = Math.abs(target - at.shown) < 0.004 && Math.abs(x - at.x) < 0.2 && Math.abs(y - at.y) < 0.2;
      if (settled) Object.assign(at, { x, y, shown: target });
      draw();
      if (!settled) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    check.current = () => {
      if (focus && !card.contains(focus)) wake();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer = { x: e.clientX, y: e.clientY };
      wake();
    };
    const onLeave = () => {
      pointer = null;
      wake();
    };
    const onFocusIn = (e: FocusEvent) => {
      focus = e.target instanceof Element && e.target.matches(":focus-visible") ? e.target : null;
      wake();
    };
    const onFocusOut = () => {
      focus = null;
      wake();
    };
    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerleave", onLeave);
    card.addEventListener("focusin", onFocusIn);
    card.addEventListener("focusout", onFocusOut);
    return () => {
      cancelAnimationFrame(raf);
      check.current = () => {};
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerleave", onLeave);
      card.removeEventListener("focusin", onFocusIn);
      card.removeEventListener("focusout", onFocusOut);
      for (const el of layers) el.style.opacity = "0";
    };
  }, [disabled, still]);

  // A focused row can disappear, such as a task you complete, without an event.
  useEffect(() => check.current());

  const gradient = (size: number) => `radial-gradient(circle ${size}px at var(--x, 0) var(--y, 0), ${falloff(color)})`;
  return (
    <div ref={root} className={`relative isolate ${className}`} {...rest}>
      <span ref={light} data-glow aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-0" style={{ background: gradient(SIZE) }} />
      {children}
      <span
        ref={rim}
        aria-hidden
        className="pointer-events-none absolute inset-0 z-1 rounded-[inherit] p-px opacity-0 [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]"
        style={{ background: gradient(SIZE * 0.6) }}
      />
    </div>
  );
}
