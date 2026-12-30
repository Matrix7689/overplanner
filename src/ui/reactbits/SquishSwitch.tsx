// Adapted from ReactBits "SquishSwitch", (c) 2026 David Haz, MIT + Commons
// Clause: see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Micro/SquishSwitch/SquishSwitch.tsx
//
// Changes: always controlled, never disabled; no label of its own (ui/Switch
// wraps it in one); fixed feel instead of speed and stretch options; our focus
// ring; follows reduced motion as it changes.
import { animate, motion, useMotionValue, useSpring, useTransform, useVelocity } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useReducedMotion } from "./environment";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  trackColor: string;
  trackOnColor: string;
  thumbColor: string;
  thumbOnColor: string;
  width: number;
  height: number;
};

type Grip = { id: number; grab: number; moved: boolean; startX: number; onAtPress: boolean; slop: number };

const FLOW_SPRING = { stiffness: 320, damping: 40, mass: 0.6 };
const SWELL_SPRING = { stiffness: 520, damping: 34, mass: 0.6 };
const TRAVEL_SPRING = { type: "spring", stiffness: 320, damping: 29, mass: 0.9, restDelta: 0.001, restSpeed: 0.01 } as const;
const MAX_STRETCH = 0.4;
const STRETCH_SPEED = 600;
const STRETCH = 0.36;
const HOVER_SCALE = 1.035;
const TAP_SLOP = { fine: 4, coarse: 8 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function SquishSwitch({ checked, onChange, trackColor, trackOnColor, thumbColor, thumbOnColor, width, height }: Props) {
  const reduce = useReducedMotion();
  const inset = Math.max(3, Math.round(height * 0.11));
  const thumb = height - inset * 2;
  const min = inset;
  const max = width - inset - thumb;
  const mid = (min + max) / 2;

  const [dragging, setDragging] = useState(false);
  const track = useRef<HTMLSpanElement>(null);
  const grip = useRef<Grip | null>(null);
  const on = useRef(checked);
  on.current = checked;
  const skipClick = useRef(false);

  const x = useMotionValue(checked ? max : min);
  const flow = useSpring(useVelocity(x), FLOW_SPRING);
  const swell = useSpring(1, SWELL_SPRING);
  const stretchOf = (v: number) => 1 + Math.min(MAX_STRETCH, Math.abs(v) / STRETCH_SPEED) * (reduce ? 0 : STRETCH);
  const scaleX = useTransform([flow, swell], ([v, h]: number[]) => stretchOf(v) * h);
  const scaleY = useTransform([flow, swell], ([v, h]: number[]) => h / stretchOf(v));

  const commit = (next: boolean) => {
    if (next === on.current) return;
    on.current = next;
    onChange(next);
  };

  useEffect(() => {
    if (dragging) return;
    const target = checked ? max : min;
    if (reduce) {
      x.jump(target);
      return;
    }
    const controls = animate(x, target, TRAVEL_SPRING);
    return () => controls.stop();
  }, [checked, dragging, min, max, reduce, x]);

  const localX = (clientX: number) => clientX - (track.current?.getBoundingClientRect().left ?? 0);

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (grip.current || e.button !== 0) return;
    grip.current = {
      id: e.pointerId,
      grab: localX(e.clientX) - x.get(),
      moved: false,
      startX: e.clientX,
      onAtPress: on.current,
      slop: e.pointerType === "touch" ? TAP_SLOP.coarse : TAP_SLOP.fine,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!reduce) swell.set(1.09);
    setDragging(true);
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.moved && Math.abs(e.clientX - g.startX) > g.slop) g.moved = true;
    if (!g.moved) return;
    const next = clamp(localX(e.clientX) - g.grab, min, max);
    x.set(next);
    commit(next > mid);
  };
  const up = (pointerId: number, cancelled: boolean) => {
    const g = grip.current;
    if (!g || g.id !== pointerId) return;
    grip.current = null;
    if (cancelled) commit(g.onAtPress);
    else if (!g.moved) commit(!on.current);
    // The click that follows was already handled here.
    skipClick.current = true;
    setTimeout(() => {
      skipClick.current = false;
    }, 0);
    swell.set(!reduce && track.current?.matches(":hover") ? HOVER_SCALE : 1);
    setDragging(false);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-on={checked ? "" : undefined}
      data-held={dragging ? "" : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => up(e.pointerId, false)}
      onPointerCancel={(e) => up(e.pointerId, true)}
      onLostPointerCapture={(e) => up(e.pointerId, true)}
      onPointerEnter={(e) => e.pointerType === "mouse" && !reduce && swell.set(HOVER_SCALE)}
      onPointerLeave={() => swell.set(1)}
      onClick={() => {
        // From the keyboard, a screen reader or the label.
        if (skipClick.current) skipClick.current = false;
        else commit(!on.current);
      }}
      className="group relative shrink-0 cursor-pointer touch-pan-y rounded-full select-none after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent data-[held]:cursor-grabbing"
      style={
        {
          "--ss-track": trackColor,
          "--ss-track-on": trackOnColor,
          "--ss-thumb": thumbColor,
          "--ss-thumb-on": thumbOnColor,
        } as CSSProperties
      }
    >
      <span
        ref={track}
        className="relative block rounded-full bg-(--ss-track) shadow-[inset_0_1px_3px_rgb(0_0_0/0.16)] transition-[background-color] duration-320 group-data-[on]:bg-(--ss-track-on)"
        style={{ width, height }}
      >
        <motion.span
          className="absolute left-0 rounded-full bg-(--ss-thumb) shadow-[0_1px_2px_rgb(0_0_0/0.14),0_3px_6px_-2px_rgb(0_0_0/0.25)] transition-[background-color] duration-320 group-data-[on]:bg-(--ss-thumb-on)"
          aria-hidden
          style={{ x, scaleX, scaleY, top: inset, width: thumb, height: thumb }}
        />
      </span>
    </button>
  );
}
