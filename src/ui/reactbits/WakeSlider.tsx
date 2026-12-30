// Adapted from ReactBits "WakeSlider", (c) 2026 David Haz, MIT + Commons
// Clause: see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Micro/WakeSlider/WakeSlider.tsx
//
// Changes: always controlled, never disabled; no value text or crest colour;
// fixed feel instead of options; Page Up and Page Down, or Shift with an arrow
// key, move a fifth of the range instead of ten steps, which can be most of it;
// our focus ring; follows reduced motion as it changes.
import { frame, useMotionValue, useMotionValueEvent, useSpring, useVelocity } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useReducedMotion } from "./environment";

type Props = {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  label: string;
  bars: number;
  height: number;
  restHeight: number;
  fillColor: string;
  trackColor: string;
  className?: string;
};

const FULL_SPEED = 320;
const MIN_REACH = 1.5;
const REACH = 4;
const SKEW = 0.6;
const FLAT = 0.002;
const HEAD = 9.23 / 0.3; // settles in 0.3s
const HEAD_SPRING = { stiffness: HEAD * HEAD, damping: 2 * HEAD, mass: 1 };
const SPEED_SPRING = { stiffness: 400, damping: 50, mass: 1 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smoothstep = (s: number) => s * s * (3 - 2 * s);
const toPct = (v: number, min: number, max: number) => (max > min ? ((v - min) / (max - min)) * 100 : 0);
const snap = (v: number, min: number, max: number, step: number) => {
  if (!(max > min)) return min;
  const lastWhole = min + Math.floor(+((max - min) / step).toFixed(6)) * step;
  const grid = clamp(Math.round((v - min) / step) * step + min, min, lastWhole);
  return +(lastWhole < max && Math.abs(v - max) <= Math.abs(v - grid) ? max : grid).toFixed(6);
};

export function WakeSlider({ value: given, onChange, min, max, step, label, bars, height, restHeight, fillColor, trackColor, className = "" }: Props) {
  const value = clamp(given, min, max);
  const pct = toPct(value, min, max);
  const reduce = useReducedMotion();

  const root = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const barEls = useRef<(HTMLSpanElement | null)[]>([]);
  const pointerId = useRef<number | null>(null);
  const lastAmp = useRef(0);
  const latest = useRef(value);
  latest.current = value;

  const target = useMotionValue(pct);
  const head = useSpring(target, HEAD_SPRING);
  const speed = useSpring(useVelocity(head), SPEED_SPRING);

  useEffect(() => {
    target.set(pct);
  }, [pct, target]);

  // Bars up to the value are filled; the ones near it rise with its speed.
  const paint = (force = false) => {
    const h = ((reduce ? pct : head.get()) / 100) * bars - 0.5;
    const v = reduce ? 0 : speed.get();
    const amp = smoothstep(clamp(Math.abs(v) / FULL_SPEED, 0, 1));
    const dir = Math.sign(v) || 1;
    const r = MIN_REACH + (REACH - MIN_REACH) * amp;
    const lit = Math.round(h + 0.5) - 1;
    const flat = !force && amp < FLAT && lastAmp.current < FLAT;
    barEls.current.forEach((el, i) => {
      if (!el) return;
      const on = String(i <= lit);
      if (el.dataset.on !== on) el.dataset.on = on;
      if (flat) return;
      const d = i - h;
      const R = r * (d * dir < 0 ? 1 + SKEW : 1 - 0.5 * SKEW);
      const lift = Math.abs(d) < R ? amp * Math.cos((Math.PI * d) / (2 * R)) ** 2 : 0;
      el.style.height = `${restHeight + lift * (height - restHeight)}px`;
    });
    lastAmp.current = amp;
  };
  const paintRef = useRef(paint);
  paintRef.current = paint;
  const run = useCallback(() => paintRef.current(), []);
  const schedule = useCallback(() => frame.render(run, false, true), [run]);
  useMotionValueEvent(head, "change", schedule);
  useMotionValueEvent(speed, "change", schedule);
  useLayoutEffect(() => paintRef.current(true));

  const commit = (next: number) => {
    const clean = snap(next, min, max, step);
    if (clean === latest.current) return;
    latest.current = clean;
    onChange(clean);
  };
  const commitFromX = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width) commit(min + clamp((e.clientX - rect.left) / rect.width, 0, 1) * (max - min));
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || pointerId.current !== null) return;
    pointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    root.current?.removeAttribute("data-instant");
    handle.current?.focus({ preventScroll: true });
    commitFromX(e);
  };
  const end = (e: PointerEvent) => {
    if (e.pointerId === pointerId.current) pointerId.current = null;
  };

  const keyDown = (e: KeyboardEvent) => {
    const page = Math.max(step, (max - min) / 5);
    const by = e.shiftKey ? page : step;
    const next = {
      ArrowRight: value + by,
      ArrowUp: value + by,
      ArrowLeft: value - by,
      ArrowDown: value - by,
      PageUp: value + page,
      PageDown: value - page,
      Home: min,
      End: max,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const clean = snap(next, min, max, step);
    const p = toPct(clean, min, max);
    root.current?.setAttribute("data-instant", "true");
    head.jump(p);
    speed.jump(0);
    target.jump(p);
    commit(clean);
  };

  const barNodes = useMemo(() => {
    barEls.current.length = bars;
    return Array.from({ length: bars }, (_, i) => (
      <span
        key={i}
        ref={(el) => {
          barEls.current[i] = el;
        }}
        className="min-w-0 flex-1 rounded-full bg-(--ws-track) transition-[background-color] duration-120 group-data-[instant=true]:duration-0 data-[on=true]:bg-(--ws-fill)"
      />
    ));
  }, [bars]);

  return (
    <div
      ref={root}
      className={`group relative flex min-h-11 min-w-0 flex-1 cursor-grab touch-none items-center gap-[min(4px,3%)] select-none active:cursor-grabbing ${className}`}
      style={{ height, "--ws-fill": fillColor, "--ws-track": trackColor } as CSSProperties}
      onPointerDown={down}
      onPointerMove={(e) => e.pointerId === pointerId.current && commitFromX(e)}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      {barNodes}
      <button
        ref={handle}
        type="button"
        role="slider"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onKeyDown={keyDown}
        className="absolute inset-0 cursor-[inherit] touch-none rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      />
    </div>
  );
}
