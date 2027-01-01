// Adapted from ReactBits "RubberSegment", (c) 2026 David Haz, MIT + Commons
// Clause: see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Micro/RubberSegment/RubberSegment.tsx
//
// Changes: always controlled, never disabled; one size, each choice as wide as
// its text; measured by layout instead of on screen, which is wrong while a
// dialog scales in; every choice has a spoken name, for when its text is
// hidden; the pill has a shadow; our focus ring; follows reduced motion as it
// changes; taller on phones.
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useReducedMotion } from "./environment";

export type RubberSegmentItem = { value: string; name: string; content: ReactNode };

type Props = {
  items: RubberSegmentItem[];
  value: string;
  onChange: (index: number) => void;
  label: string;
  trackColor: string;
  thumbColor: string;
  textColor: string;
  activeTextColor: string;
  className?: string;
};

type Slot = { l: number; r: number };
type Sample = [time: number, x: number];
type Drag = { id: number; x0: number; slot: number; onThumb: boolean; live: boolean; offset: number; w: number; hist: Sample[] };

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const SPRING_UI = { type: "spring", duration: 0.3, bounce: 0 } as const;
const SPRING_MOMENTUM = { type: "spring", duration: 0.4, bounce: 0.2 } as const;
const SPRING_RELAX = { type: "spring", duration: 0.16, bounce: 0 } as const;
const DILATE = 0.19;
const HANDOFF_MS = 105;
const SQUASH = 3;
const FLICK = 110;
const MAX_VELOCITY = 2000;
const DEADZONE = 4;
const SLOP = 10;
const RUBBER = 0.55;
const GLIDE = 1 - 0.1 * Math.pow(0.05, 0.75);
const INSET = 4;
const RADIUS = 12;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const rubber = (over: number, dim: number) => (over * dim * RUBBER) / (dim + RUBBER * Math.abs(over));
const project = (v: number) => ((v / 1000) * GLIDE) / (1 - GLIDE);

const velocityOf = (hist: Sample[], now: number) => {
  const recent = hist.filter(([t]) => now - t <= 100);
  if (recent.length < 2) return 0;
  const [t0, x0] = recent[0];
  const [t1, x1] = recent[recent.length - 1];
  return t1 - t0 >= 8 ? ((x1 - x0) / (t1 - t0)) * 1000 : 0;
};

const nearestSlot = (slots: Slot[], x: number) => {
  const distance = (s: Slot) => Math.abs((s.l + s.r) / 2 - x);
  return slots.reduce((best, s, i) => (distance(s) < distance(slots[best]) ? i : best), 0);
};

const CELL = "inline-flex h-6 min-w-9 max-md:h-9 max-md:min-w-11 items-center justify-center gap-1.5 rounded-lg px-2.5 max-md:px-[min(0.625rem,2.8vw)] text-xs font-medium whitespace-nowrap";

export function RubberSegment({ items, value, onChange, label, trackColor, thumbColor, textColor, activeTextColor, className = "" }: Props) {
  const index = Math.max(0, items.findIndex((item) => item.value === value));
  const reduce = useReducedMotion();

  const track = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const slots = useRef<Slot[]>([]);
  const left = useRef(0); // of the track on screen, while pressed
  const committed = useRef(index);
  const handoff = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const drag = useRef<Drag | null>(null);
  const generation = useRef(0);

  const edgeL = useMotionValue(0);
  const edgeR = useMotionValue(0);
  const innerW = useMotionValue(0);
  const clipPath = useTransform(
    () => `inset(0 ${Math.max(0, innerW.get() - edgeR.get())}px 0 ${Math.max(0, edgeL.get())}px round ${RADIUS - INSET}px)`,
  );

  const jumpTo = (i: number) => {
    const s = slots.current[i];
    if (!s) return;
    clearTimeout(handoff.current);
    generation.current += 1;
    edgeL.jump(s.l);
    edgeR.jump(s.r);
  };

  const measure = () => {
    if (!track.current) return;
    slots.current = items.map((_, i) => {
      const el = buttons.current[i];
      return el ? { l: el.offsetLeft - INSET, r: el.offsetLeft + el.offsetWidth - INSET } : { l: 0, r: 0 };
    });
    innerW.set(track.current.offsetWidth - INSET * 2);
    jumpTo(committed.current);
  };

  const listKey = items.map((item) => `${item.value}:${item.name}`).join("|");
  useLayoutEffect(() => {
    measure();
    // Also when labels are hidden or shown, or the font arrives.
    const observer = new ResizeObserver(measure);
    if (track.current) observer.observe(track.current);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listKey]);

  // Changed from outside.
  useEffect(() => {
    if (!drag.current && committed.current !== index) {
      committed.current = index;
      jumpTo(index);
    }
  });

  useEffect(
    () => () => {
      clearTimeout(handoff.current);
      edgeL.stop();
      edgeR.stop();
    },
    [edgeL, edgeR],
  );

  const commit = (i: number) => {
    committed.current = i;
    if (i !== index) onChange(i);
  };

  const land = (to: number, v: number | null, flick: boolean, squash: boolean) => {
    const b = slots.current[to];
    if (!b) return;
    const g = ++generation.current;
    const dir = Math.sign((b.l + b.r) / 2 - (edgeL.get() + edgeR.get()) / 2) || 1;
    const [lead, leadTo, trail, trailTo] = dir > 0 ? [edgeR, b.r, edgeL, b.l] : [edgeL, b.l, edgeR, b.r];
    const velocityFor = (mv: MotionValue<number>) => clamp(v ?? mv.getVelocity(), -MAX_VELOCITY, MAX_VELOCITY);
    animate(lead, leadTo, { ...(flick ? SPRING_MOMENTUM : SPRING_UI), velocity: velocityFor(lead) });
    const settle = { ...SPRING_UI, velocity: velocityFor(trail) };
    if (!squash) {
      animate(trail, trailTo, settle);
      return;
    }
    void animate(trail, trailTo + dir * SQUASH, settle).then(() => {
      if (generation.current === g) animate(trail, trailTo, SPRING_RELAX);
    });
  };

  const travel = (from: number, to: number) => {
    const a = slots.current[from];
    const b = slots.current[to];
    if (!a || !b) return;
    if (reduce) {
      jumpTo(to);
      return;
    }
    clearTimeout(handoff.current);
    generation.current += 1;
    const u = 1 / Math.sqrt(Math.abs(to - from) || 1);
    const tween = { duration: DILATE, ease: EASE_OUT };
    animate(edgeL, b.l + (Math.min(a.l, b.l) - b.l) * u, tween);
    animate(edgeR, b.r + (Math.max(a.r, b.r) - b.r) * u, tween);
    handoff.current = setTimeout(() => land(to, null, false, true), HANDOFF_MS);
  };

  const select = (to: number) => {
    const from = committed.current;
    commit(to);
    travel(from, to);
  };
  const settleBack = () => (reduce ? jumpTo(committed.current) : land(committed.current, null, false, false));

  const localX = (e: { clientX: number }) => e.clientX - left.current - INSET;

  const down = (e: PointerEvent<HTMLButtonElement>, i: number) => {
    if (drag.current || e.button !== 0) return;
    left.current = track.current?.getBoundingClientRect().left ?? 0;
    e.currentTarget.setPointerCapture(e.pointerId);
    const x = localX(e);
    const onThumb = x >= edgeL.get() && x <= edgeR.get();
    drag.current = { id: e.pointerId, x0: x, slot: i, onThumb, live: false, offset: 0, w: 0, hist: [[e.timeStamp, x]] };
    if (onThumb) {
      clearTimeout(handoff.current);
      generation.current += 1;
      edgeL.stop();
      edgeR.stop();
    } else if (!reduce) {
      e.currentTarget.dataset.pressed = "";
    }
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id || !d.onThumb) return;
    const x = localX(e);
    d.hist.push([e.timeStamp, x]);
    if (d.hist.length > 8) d.hist.shift();
    if (!d.live) {
      if (Math.abs(x - d.x0) < DEADZONE) return;
      d.live = true;
      d.offset = d.x0 - edgeL.get();
      d.w = edgeR.get() - edgeL.get();
      if (track.current) track.current.dataset.held = "";
    }
    const width = innerW.get();
    const l = x - d.offset;
    const maxL = width - d.w;
    if (reduce) {
      const c = clamp(l, 0, maxL);
      edgeL.set(c);
      edgeR.set(c + d.w);
    } else if (l < 0) {
      edgeL.set(0);
      edgeR.set(d.w - rubber(-l, d.w));
    } else if (l > maxL) {
      edgeR.set(width);
      edgeL.set(maxL + rubber(l - maxL, d.w));
    } else {
      edgeL.set(l);
      edgeR.set(l + d.w);
    }
  };

  const release = (d: Drag) => {
    drag.current = null;
    if (track.current) delete track.current.dataset.held;
    const el = buttons.current[d.slot];
    if (el) delete el.dataset.pressed;
  };

  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    release(d);
    const x = localX(e);
    if (!d.live) {
      if (Math.abs(x - d.x0) <= SLOP && d.slot !== committed.current) select(d.slot);
      else if (d.onThumb) settleBack();
      return;
    }
    const v = velocityOf(d.hist, e.timeStamp);
    const flick = Math.abs(v) > FLICK;
    let to = nearestSlot(slots.current, (edgeL.get() + edgeR.get()) / 2 + project(v));
    if (flick && to === committed.current) to = clamp(to + Math.sign(v), 0, items.length - 1);
    commit(to);
    buttons.current[to]?.focus({ preventScroll: true });
    if (reduce) jumpTo(to);
    else land(to, v, flick, flick);
  };

  const cancel = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    release(d);
    if (d.onThumb) settleBack();
  };

  const keyDown = (e: KeyboardEvent) => {
    const last = items.length - 1;
    const next = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const to = clamp(next, 0, last);
    if (to === index) return;
    select(to);
    buttons.current[to]?.focus();
  };

  return (
    <div
      ref={track}
      role="radiogroup"
      aria-label={label}
      className={`group relative inline-flex touch-pan-y rounded-xl bg-(--rs-track) p-1 select-none data-[held]:cursor-grabbing ${className}`}
      style={
        { "--rs-track": trackColor, "--rs-thumb": thumbColor, "--rs-ink": textColor, "--rs-ink-active": activeTextColor } as CSSProperties
      }
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
    >
      {items.map((item, i) => (
        <button
          key={item.value}
          ref={(el) => {
            buttons.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={i === index}
          aria-label={item.name}
          tabIndex={i === index ? 0 : -1}
          onPointerDown={(e) => down(e, i)}
          onKeyDown={keyDown}
          onClick={(e) => {
            // Pointer clicks were handled above; this one is from the keyboard
            // or a screen reader.
            if (e.detail === 0 && i !== index) select(i);
          }}
          className={`${CELL} relative cursor-pointer max-md:after:absolute max-md:after:inset-x-0 max-md:after:-inset-y-1 text-(--rs-ink) transition-[color,transform] duration-160 hover:text-(--rs-ink-active) focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent aria-checked:cursor-grab group-data-[held]:cursor-grabbing data-[pressed]:scale-[0.96]`}
        >
          {item.content}
        </button>
      ))}
      {/* The pill: a second copy of the row in the active colours, clipped to
          where the pill is, so text changes colour as it passes. */}
      <div className="pointer-events-none absolute inset-1 drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.18)]" aria-hidden>
        <motion.div className="flex bg-(--rs-thumb) text-(--rs-ink-active)" style={{ clipPath }}>
          {items.map((item) => (
            <span key={item.value} className={CELL}>
              {item.content}
            </span>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
