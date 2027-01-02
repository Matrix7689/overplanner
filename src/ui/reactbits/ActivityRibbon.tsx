// Adapted from ReactBits "ActivityRibbon", (c) 2026 David Haz, MIT + Commons
// Clause: see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Micro/ActivityRibbon/ActivityRibbon.tsx
//
// Changes: fills its parent, which brings the card and heading; our colours and
// text sizes; whole numbers on the scale; the number is our Counter; no "% change"
// badge and no fixed-step line; follows reduced motion as it changes.
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Counter } from "./Counter";
import { useReducedMotion } from "./environment";

export type ActivityPoint = { key: string; short: string; long: string; value: number };

type Props = {
  data: ActivityPoint[]; // oldest first, at least two
  label: string;
  unit: (value: number) => string; // "task completed", "tasks completed"
};

const clamp = (i: number, n: number) => Math.max(0, Math.min(n - 1, Math.round(i)));

// The top of the scale: even, so the middle line is a whole number too.
function scaleTop(peak: number): number {
  const half = Math.max(1, Math.ceil(peak / 2));
  const step = half <= 5 ? 1 : 5 * 10 ** Math.max(0, Math.floor(Math.log10(half / 5)) - 1);
  return Math.ceil(half / step) * step * 2;
}

// A smooth line through every point that never dips below zero or overshoots.
function trace(values: number[]) {
  const top = scaleTop(Math.max(0, ...values));
  const last = values.length - 1;
  const y = values.map((v) => 100 - (v / top) * 100);
  const slope = y.map((v, i) => {
    if (i === 0) return y[1] - v;
    if (i === last) return v - y[i - 1];
    const left = v - y[i - 1];
    const right = y[i + 1] - v;
    return left * right > 0 ? (2 * left * right) / (left + right) : 0;
  });
  const step = 1000 / last;
  const line = y
    .map((v, i) =>
      i === 0 ? `M0 ${v}` : `C${(i - 2 / 3) * step} ${y[i - 1] + slope[i - 1] / 3} ${(i - 1 / 3) * step} ${v - slope[i] / 3} ${i * step} ${v}`,
    )
    .join("");
  const at = (f: number) => {
    const i = Math.min(Math.floor(f * last), last - 1);
    const u = f * last - i;
    return y[i] + (y[i + 1] - y[i]) * u * u * (3 - 2 * u) + u * (1 - u) * ((1 - u) * slope[i] - u * slope[i + 1]);
  };
  return { line, at, top };
}

export function ActivityRibbon({ data, label, unit }: Props) {
  const n = data.length;
  const still = useReducedMotion();
  const gradient = useId();
  const [cursor, setCursor] = useState(n - 1);
  const selected = clamp(cursor, n);
  const current = data[selected];
  // Text, so a refresh with the same numbers changes nothing.
  const values = data.map((p) => p.value).join();
  const graph = useMemo(() => trace(values.split(",").map(Number)), [values]);

  const plot = useRef<HTMLDivElement>(null);
  const fraction = selected / (n - 1);
  const shown = useRef(fraction);
  useEffect(() => {
    const el = plot.current;
    if (!el) return;
    const from = shown.current;
    const duration = still || from === fraction ? 0 : Math.min(260, 80 + Math.abs(from - fraction) * 350);
    const start = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const t = duration ? Math.min(1, Math.max(0, (now - start) / duration)) : 1;
      const f = t === 1 ? fraction : fraction + (from - fraction) * (1 - t) ** 3;
      shown.current = f;
      el.style.setProperty("--x", `${f * 100}%`);
      el.style.setProperty("--y", `${graph.at(f)}%`);
      if (t < 1) frame = requestAnimationFrame(draw);
    };
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [fraction, graph, still]);

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width) setCursor(clamp(((n - 1) * (e.clientX - box.left)) / box.width, n));
  };
  const keys: Record<string, number> = {
    ArrowLeft: selected - 1,
    ArrowDown: selected - 1,
    ArrowRight: selected + 1,
    ArrowUp: selected + 1,
    PageDown: selected - 7,
    PageUp: selected + 7,
    Home: 0,
    End: n - 1,
  };
  const stroke = { vectorEffect: "non-scaling-stroke", strokeWidth: 2.25, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const ends = [0, Math.floor(n / 2), n - 1];

  return (
    <div className="select-none">
      <p aria-hidden className="mb-5 flex flex-wrap items-baseline gap-x-2 text-sm text-caption">
        <span className="text-3xl font-bold tracking-tight text-title">
          <Counter value={current.value} duration={0.35} />
        </span>
        {unit(current.value)}, {current.long}
      </p>
      <div className="flex gap-5">
        <div
          ref={plot}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={n - 1}
          aria-valuenow={selected}
          aria-valuetext={`${current.long}: ${current.value} ${unit(current.value)}`}
          className="relative mb-8 h-32 min-w-0 flex-1 cursor-crosshair touch-pan-y rounded outline-offset-6 [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-accent"
          style={{ "--x": `${shown.current * 100}%`, "--y": `${graph.at(shown.current)}%` } as CSSProperties}
          onKeyDown={(e) => {
            if (!(e.key in keys) || e.ctrlKey || e.metaKey || e.altKey) return;
            e.preventDefault();
            setCursor(clamp(keys[e.key], n));
          }}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            point(e);
          }}
          onPointerMove={(e) => {
            if (e.pointerType === "mouse" || e.currentTarget.hasPointerCapture(e.pointerId)) point(e);
          }}
        >
          {[0, 50, 100].map((top) => (
            <span key={top} aria-hidden className="absolute inset-x-0 border-t border-dashed border-line" style={{ top: `${top}%` }} />
          ))}
          <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible" viewBox="0 0 1000 100" preserveAspectRatio="none" fill="none">
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="100" gradientUnits="userSpaceOnUse">
              <stop stopColor="var(--accent-color)" stopOpacity=".4" />
              <stop offset="1" stopColor="var(--accent-color)" stopOpacity=".02" />
            </linearGradient>
            <path d={graph.line} {...stroke} className="stroke-caption opacity-40" />
            <g style={{ clipPath: "inset(-10% calc(100% - var(--x)) -10% -1%)" }}>
              <path d={`${graph.line}L1000 100H0Z`} fill={`url(#${gradient})`} />
              <path d={graph.line} {...stroke} className="stroke-accent" />
            </g>
          </svg>
          <span aria-hidden className="pointer-events-none absolute -inset-y-1 left-(--x) w-px -translate-x-1/2 bg-accent/50" />
          <span
            aria-hidden
            className="pointer-events-none absolute top-(--y) left-(--x) size-3 -translate-1/2 rounded-full bg-accent shadow-[0_0_0_2px_var(--ui-bg),0_0_0_6px_color-mix(in_srgb,var(--accent-color)_20%,transparent)]"
          />
          {ends.map((i) => (
            <span
              key={i}
              aria-hidden
              className="pointer-events-none absolute top-[calc(100%+0.75rem)] text-xs whitespace-nowrap text-caption max-md:text-[0.8125rem]"
              style={{ left: `${(i / (n - 1)) * 100}%`, transform: `translateX(-${(i / (n - 1)) * 100}%)` }}
            >
              {data[i].short}
            </span>
          ))}
        </div>
        <div aria-hidden className="-my-2 flex h-36 flex-col justify-between text-right text-xs text-caption tabular-nums max-md:text-[0.8125rem]">
          <span>{graph.top}</span>
          <span>{graph.top / 2}</span>
          <span>0</span>
        </div>
      </div>
    </div>
  );
}
