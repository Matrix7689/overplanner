// Adapted from ReactBits "SpringCheck", (c) 2026 David Haz, MIT + Commons
// Clause: see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Micro/SpringCheck/SpringCheck.tsx
//
// Changes: only the box is left (no label, strike-through, gap or 44px minimum
// height); always controlled; a larger touch area that takes no space; Enter
// doesn't toggle, as in a native checkbox; clicks don't reach the row behind;
// Lucide's tick; our focus ring; follows reduced motion as it changes; a larger
// touch area on phones.
import { animate, useMotionValue, useMotionValueEvent } from "motion/react";
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { useReducedMotion } from "./environment";

type Props = {
  checked: boolean;
  onChange: (checked: boolean, box: Element) => void;
  label: string;
  ringColor: string;
  fillColor: string;
  checkColor: string;
  size: number;
  radius: number;
  bounce?: number;
  className?: string;
};

const VISUAL_DURATION = 0.24;
const SWELL = 0.35;
const TICK_PATH = "M20 6 9 17l-5-5"; // Lucide's Check

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const zetaOf = (bounce: number) => (bounce <= 0 ? 1 : -Math.log(bounce) / Math.sqrt(Math.PI ** 2 + Math.log(bounce) ** 2));

const readings = (t: number) => ({
  fill: `scale(${Math.max(t, 0)})`,
  box: `scale(${1 + SWELL * Math.max(0, t - 1)})`,
  tick: 1 - clamp01((clamp01(t) - 0.26) / 0.74),
});

export function SpringCheck({ checked, onChange, label, ringColor, fillColor, checkColor, size, radius, bounce = 0.2, className = "" }: Props) {
  const reduce = useReducedMotion();
  const t = useMotionValue(checked ? 1 : 0);
  const viaPointer = useRef(false);
  const instant = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const tick = useRef<SVGPathElement>(null);

  const write = (value: number) => {
    const r = readings(value);
    if (fill.current) fill.current.style.transform = r.fill;
    if (box.current) box.current.style.transform = r.box;
    if (tick.current) {
      tick.current.style.strokeDashoffset = String(r.tick);
      // A round line cap would still show as a dot on an empty path.
      tick.current.style.opacity = r.tick < 1 ? "1" : "0";
    }
  };
  useMotionValueEvent(t, "change", write);
  useLayoutEffect(() => write(t.get()));

  useEffect(() => {
    const target = checked ? 1 : 0;
    if (reduce || instant.current) {
      instant.current = false;
      t.jump(target);
      return;
    }
    if (t.get() === target && t.getVelocity() === 0) return;
    const controls = animate(t, target, { type: "spring", visualDuration: VISUAL_DURATION, bounce: 1 - zetaOf(bounce) });
    return () => controls.stop();
  }, [checked, reduce, bounce, t]);

  const press = (e: PointerEvent) => {
    if (e.button !== 0) return;
    viaPointer.current = true;
    if (!reduce && button.current) button.current.dataset.pressed = "";
  };
  const release = () => {
    if (button.current) delete button.current.dataset.pressed;
  };
  const cancel = () => {
    viaPointer.current = false;
    release();
  };

  return (
    <button
      ref={button}
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={cancel}
      onPointerLeave={cancel}
      onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
      onClick={(e) => {
        e.stopPropagation();
        instant.current = !viaPointer.current; // from the keyboard, no animation
        viaPointer.current = false;
        onChange(!checked, e.currentTarget);
      }}
      className={`group relative size-(--sc-size) shrink-0 cursor-pointer touch-manipulation rounded-(--sc-radius) select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5 max-md:after:absolute max-md:after:-inset-3.25! ${className}`}
      style={
        {
          "--sc-ring": ringColor,
          "--sc-fill": fillColor,
          "--sc-check": checkColor,
          "--sc-size": `${size}px`,
          "--sc-radius": `${radius}px`,
        } as CSSProperties
      }
    >
      <span className="block size-full rounded-[inherit] transition-transform duration-160 ease-[cubic-bezier(0.23,1,0.32,1)] group-data-[pressed]:scale-[0.91]">
        <span ref={box} className="relative grid size-full place-items-center overflow-hidden rounded-[inherit]">
          <span className="absolute inset-0 rounded-[inherit] opacity-75 shadow-[inset_0_0_0_1.25px_var(--sc-ring)] transition-[opacity,box-shadow] duration-120 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-hover:shadow-[inset_0_0_0_1.25px_var(--sc-fill)]" aria-hidden />
          <span ref={fill} className="absolute inset-0 rounded-[inherit] bg-(--sc-fill)" aria-hidden />
          <svg
            className="relative size-[68%] overflow-visible fill-none stroke-(--sc-check) [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:3.5]"
            viewBox="0 0 24 24"
            aria-hidden
          >
            <path ref={tick} d={TICK_PATH} pathLength={1} strokeDasharray={1} />
          </svg>
        </span>
      </span>
    </button>
  );
}
