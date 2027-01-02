// Adapted from ReactBits "SloshGauge", (c) 2026 David Haz, MIT + Commons
// Clause: see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Micro/SloshGauge/SloshGauge.tsx
//
// Changes: read-only, without the number, scale and dragging; always the
// original's flat fill instead of its WebGL water, so our colours work as they
// are; the water moves only while the level changes, never while resting or when
// it first appears; follows reduced motion as it changes.
import { useEffect, useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "./environment";

type Props = { level: number; width: number; height: number; radius: number }; // level: 0 to 1

const STEP = 1 / 120;
const FREQUENCY = 18.5;
const STIFFNESS = FREQUENCY ** 2;
const DAMPING = 2 * 0.68 * FREQUENCY;
const TILT = 0.3;
const SPLASH = 0.2;
const PULL = 0.84;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function SloshGauge({ level, width: w, height: h, radius }: Props) {
  const target = clamp(level, 0, 1) * 100;
  const still = useReducedMotion();
  const fill = useRef<HTMLDivElement>(null);
  const water = useRef({ x: target, v: 0, slope: 0, rate: 0, curl: 0, curlRate: 0 });

  const paint = () => {
    const s = water.current;
    const y = h * (1 - s.x / 100);
    const edge = clamp(Math.min(y, h - y) / (0.22 * w), 0, 1);
    const lean = edge * clamp(s.slope * 0.15, -0.22, 0.22);
    const kick = edge * clamp(s.curl * 0.24, -0.1, 0.1);
    const left = y - w * (lean + kick);
    const right = y + w * (lean - kick);
    const bend = 2.67 * w * kick;
    if (fill.current) fill.current.style.clipPath = `path("M0 ${left}C${w * 0.33} ${left + bend} ${w * 0.67} ${right + bend} ${w} ${right}V${h}H0Z")`;
  };
  useLayoutEffect(paint);

  useEffect(() => {
    const s = water.current;
    const settle = () => {
      water.current = { x: target, v: 0, slope: 0, rate: 0, curl: 0, curlRate: 0 };
      paint();
    };
    if (still) return settle();
    if (s.x === target && s.v === 0) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : STEP;
      last = now;
      for (let n = Math.ceil(dt / STEP), d = dt / n; n > 0; n--) {
        s.v += (STIFFNESS * (target - s.x) - DAMPING * s.v) * d;
        const force = Math.tanh(s.v / 190) * TILT;
        s.curlRate += (390 * (force * (2 * PULL * PULL - 1) * (0.9 + SPLASH) - s.curl) - 12.8 * s.curlRate) * d;
        s.curl += s.curlRate * d;
        s.rate += (192 * (force * 3.2 * PULL - s.slope) - 8.8 * s.rate) * d;
        s.slope += s.rate * d;
        s.x += s.v * d;
        if (s.x < 0 || s.x > 100) {
          s.x = clamp(s.x, 0, 100);
          s.v *= -SPLASH * 0.55;
        }
      }
      const resting =
        Math.abs(target - s.x) < 0.05 && Math.abs(s.v) < 2 && Math.abs(s.curl) < 0.004 && Math.abs(s.curlRate) < 0.05 && Math.abs(s.slope) < 0.005 && Math.abs(s.rate) < 0.05;
      if (resting) return settle();
      paint();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, still, w, h]);

  return (
    <div className="relative shrink-0 overflow-hidden bg-soft shadow-[inset_0_0_0_1px_var(--ui-border-color)]" style={{ width: w, height: h, borderRadius: radius }} aria-hidden>
      <div ref={fill} className="absolute inset-0 bg-linear-to-t from-accent to-[color-mix(in_srgb,var(--accent-color)_72%,var(--ui-bg))]" />
    </div>
  );
}
