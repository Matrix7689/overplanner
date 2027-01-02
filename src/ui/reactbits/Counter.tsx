// Adapted from ReactBits "Counter", (c) 2026 David Haz, MIT + Commons Clause:
// see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Components/Counter/Counter.tsx
//
// Changes: whole numbers of 0 or more only, so no formats, signs, separators,
// prefixes or blur; never spins on arrival, only when the value changes; digits
// are equally wide, so nothing is measured; follows reduced motion as it
// changes.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "./environment";

type Roll = { pos: number; vel: number; target: number; shown: number; shownVel: number; shownTarget: number; wait: number; el: HTMLElement | null };
type Place = { place: number; digit: number }; // place 0 is the ones

const TAU = Math.PI * 2;
const BOUNCE = 0.2;
const STAGGER = 0.04;
const FADE = "0.3em";
const MASK = `linear-gradient(transparent, #000 ${FADE}, #000 calc(100% - ${FADE}), transparent)`;
const DIGITS = Array.from({ length: 10 }, (_, n) => n);

const mod = (n: number) => ((n % 10) + 10) % 10;
const wrap = (offset: number) => mod(offset + 5) - 5;
const placesOf = (value: number): Place[] =>
  [...String(Math.max(0, Math.round(value)))].map((c, i, all) => ({ place: all.length - 1 - i, digit: Number(c) }));

const paint = (roll: Roll) => {
  if (!roll.el) return;
  const shown = Math.min(1, Math.max(0, roll.shown));
  roll.el.style.width = shown < 1 ? `${shown.toFixed(3)}ch` : "";
  roll.el.style.opacity = shown < 1 ? shown.toFixed(3) : "";
  roll.el.querySelectorAll<HTMLElement>("[data-n]").forEach((el, n) => {
    const offset = wrap(n - roll.pos);
    el.style.transform = `translateY(${(offset * 100).toFixed(2)}%)`;
    el.style.visibility = Math.abs(offset) < 1.5 ? "" : "hidden";
  });
};

export function Counter({ value, duration = 0.7 }: { value: number; duration?: number }) {
  const still = useReducedMotion();
  const [places, setPlaces] = useState(() => placesOf(value));
  const rolls = useRef(new Map<number, Roll>());
  const previous = useRef(value);
  const raf = useRef(0);
  const last = useRef(0);
  const options = useRef({ still, duration });
  options.current = { still, duration };

  const frame = (now: number) => {
    raf.current = 0;
    const { still, duration } = options.current;
    const elapsed = Math.min(0.05, Math.max(0, (now - last.current) / 1000));
    last.current = now;
    const omega = TAU / duration;
    const fade = TAU / (duration * 0.85);
    let busy = false;
    const gone: number[] = [];
    rolls.current.forEach((r, place) => {
      let left = still ? 0 : elapsed;
      const waited = Math.min(r.wait, left);
      r.wait -= waited;
      left -= waited;
      const steps = Math.ceil(left * 240);
      for (let i = 0; i < steps; i++) {
        const dt = left / steps;
        r.vel += (-omega * omega * (r.pos - r.target) - 2 * (1 - BOUNCE) * omega * r.vel) * dt;
        r.pos += r.vel * dt;
        r.shownVel += (-fade * fade * (r.shown - r.shownTarget) - 2 * fade * r.shownVel) * dt;
        r.shown += r.shownVel * dt;
      }
      const near = (a: number, b: number, v: number) => Math.abs(a - b) < 0.002 && Math.abs(v) < 0.02;
      if (still || (r.wait <= 0 && near(r.pos, r.target, r.vel) && near(r.shown, r.shownTarget, r.shownVel))) {
        r.target = mod(Math.round(r.target));
        Object.assign(r, { pos: r.target, vel: 0, shown: r.shownTarget, shownVel: 0, wait: 0 });
        if (r.shownTarget === 0) gone.push(place);
      } else busy = true;
      paint(r);
    });
    if (gone.length) {
      gone.forEach((p) => rolls.current.delete(p));
      setPlaces((list) => list.filter((p) => !gone.includes(p.place)));
    }
    if (busy) raf.current = requestAnimationFrame(frame);
  };

  const rollFor = (place: number, digit: number, shown: number): Roll => {
    let roll = rolls.current.get(place);
    if (!roll) {
      roll = { pos: digit, vel: 0, target: digit, shown, shownVel: 0, shownTarget: 1, wait: 0, el: null };
      rolls.current.set(place, roll);
    }
    return roll;
  };

  useLayoutEffect(() => {
    const before = previous.current;
    if (before === value) return;
    previous.current = value;
    const up = value > before;
    const next = placesOf(value);
    const moving: Roll[] = [];
    const turn = (roll: Roll, digit: number) => {
      const step = mod(digit - Math.round(roll.target));
      if (!step) return;
      roll.target += up ? step : step - 10;
      roll.wait = moving.length * STAGGER;
      moving.push(roll);
    };
    // The ones first, then leftwards.
    for (const { place, digit } of [...next].reverse()) {
      const roll = rollFor(place, 0, 0);
      roll.shownTarget = 1;
      turn(roll, digit);
    }
    rolls.current.forEach((roll, place) => {
      if (place < next.length) return;
      roll.shownTarget = 0;
      turn(roll, 0);
    });
    setPlaces((list) => [...list.filter((p) => p.place >= next.length), ...next]);
    if (!raf.current) {
      last.current = performance.now();
      raf.current = requestAnimationFrame(frame);
    }
  }, [value]);

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    },
    [],
  );

  return (
    <span className="relative inline-flex items-baseline leading-none tabular-nums">
      <span className="sr-only">{value}</span>
      <span aria-hidden className="inline-flex items-baseline select-none">
        {places.map(({ place, digit }) => (
          <span
            key={place}
            ref={(el) => {
              if (!el) return; // leaving: its roll is already gone
              const roll = rollFor(place, digit, 1);
              roll.el = el;
              paint(roll);
            }}
            className="relative inline-block text-center leading-none"
          >
            <span className="invisible">{digit}</span>
            <span className="pointer-events-none absolute inset-x-0 overflow-hidden" style={{ top: `-${FADE}`, bottom: `-${FADE}`, maskImage: MASK }}>
              <span className="absolute inset-0">
                {DIGITS.map((n) => (
                  <span key={n} data-n className="absolute inset-0 flex items-center justify-center">
                    {n}
                  </span>
                ))}
              </span>
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
