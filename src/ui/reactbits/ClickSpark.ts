// Adapted from ReactBits "ClickSpark", (c) 2026 David Haz, MIT + Commons
// Clause: see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Animations/ClickSpark/ClickSpark.tsx
//
// Changes: a function instead of a wrapper that fires on every click; only the
// line shape; each burst has a small canvas of its own on the page, removed when
// it's over. The caller checks reduced motion (src/lib/celebrate.ts).

const COUNT = 8;
const SIZE = 12;
const RADIUS = 28;
const WIDTH = 2.5;
const DURATION = 500;
const RANDOM = 0.2;
const REACH = RADIUS * 1.1 + SIZE * 1.1 + WIDTH * 2 + 6;

const vary = (amount: number) => 1 + (Math.random() - 0.5) * amount * RANDOM;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

// Eight short lines from a point on the screen, for half a second.
export function burst(x: number, y: number, color: string): void {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const side = Math.ceil(REACH * 2);
  canvas.width = canvas.height = side * ratio;
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.burst = "";
  // Above dialogs and toasts' neighbours, and never in the way of a click.
  canvas.style.cssText = `position:fixed;left:${x - side / 2}px;top:${y - side / 2}px;width:${side}px;height:${side}px;z-index:76;pointer-events:none`;
  document.body.append(canvas);

  const sparks = Array.from({ length: COUNT }, (_, i) => ({
    angle: ((i + (Math.random() - 0.5) * RANDOM * 0.9) * Math.PI * 2) / COUNT - Math.PI / 2,
    reach: vary(0.7),
    scale: vary(0.8),
    life: vary(0.5),
  }));
  ctx.scale(ratio, ratio);
  ctx.translate(side / 2, side / 2);
  ctx.lineCap = "round";
  ctx.strokeStyle = color;

  let start = 0;
  const draw = (now: number) => {
    start ||= now;
    ctx.clearRect(-side / 2, -side / 2, side, side);
    let alive = false;
    for (const s of sparks) {
      const p = (now - start) / (DURATION * s.life);
      if (p >= 1) continue;
      alive = true;
      const from = RADIUS * s.reach * easeOut(p);
      const to = from + Math.max(0.01, SIZE * s.scale * (1 - p) ** 1.6);
      const fade = Math.max(0, (p - 0.55) / 0.45);
      ctx.globalAlpha = 1 - fade * fade * (3 - 2 * fade);
      ctx.lineWidth = WIDTH * s.scale;
      ctx.beginPath();
      ctx.moveTo(Math.cos(s.angle) * from, Math.sin(s.angle) * from);
      ctx.lineTo(Math.cos(s.angle) * to, Math.sin(s.angle) * to);
      ctx.stroke();
    }
    if (alive) requestAnimationFrame(draw);
    else canvas.remove();
  };
  requestAnimationFrame(draw);
}
