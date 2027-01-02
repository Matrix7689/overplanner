// Adapted from ReactBits "StatusMark", (c) 2026 David Haz, MIT + Commons Clause:
// see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Micro/StatusMark/StatusMark.tsx
//
// Changes: running, done and failed only, without a label, progress or dashes;
// always decorative, because the text beside it says the same; CSS instead of
// Motion, so it costs nothing while it's still; our colours.
export type Mark = "running" | "done" | "failed";

const STROKE = "fill-none stroke-current [stroke-width:2.4] [stroke-linecap:round] [stroke-linejoin:round]";
const DRAW = "transition-[stroke-dashoffset,opacity] duration-200 ease-out [stroke-dasharray:1_2]";

export function StatusMark({ status, className = "size-3.5" }: { status: Mark; className?: string }) {
  const running = status === "running";
  const mark = (on: boolean) => `${STROKE} ${DRAW} ${on ? "[stroke-dashoffset:0]" : "opacity-0 [stroke-dashoffset:1.05]"}`;
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      data-status={status}
      className={`shrink-0 overflow-visible transition-colors ${running ? "" : status === "done" ? "text-ok" : "text-danger"} ${className}`}
    >
      <circle cx="12" cy="12" r="9" className={`${STROKE} opacity-20`} />
      <g className={running ? "origin-center animate-spin motion-reduce:animate-none" : ""}>
        <circle
          cx="12"
          cy="12"
          r="9"
          pathLength="1"
          transform="rotate(-90 12 12)"
          className={`${STROKE} transition-[stroke-dasharray] duration-300`}
          style={{ strokeDasharray: running ? "0.68 0.32" : "1 0" }}
        />
      </g>
      <path d="M7.5 12.25 10.5 15.25 16.75 8.75" pathLength="1" className={mark(status === "done")} />
      <path d="M8.5 8.5 15.5 15.5M15.5 8.5 8.5 15.5" pathLength="1" className={mark(status === "failed")} />
    </svg>
  );
}
