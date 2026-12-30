// Adapted from ReactBits "BranchedMenu", (c) 2026 David Haz, MIT + Commons
// Clause: see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Micro/BranchedMenu/BranchedMenu.tsx
//
// Changes: only the lines are left, drawn behind any rows we already have, so
// links, counts and nesting stay ours; row positions are measured instead of
// assuming one height; the current row is found by aria-current.
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

type Row = { y: number; active: boolean };
type Layout = { start: number; rows: Row[] };

type Props = {
  trunkX: number;
  endX: number;
  lineColor: string;
  accentColor: string;
  // For the svg, such as hiding the lines at some widths.
  lineClassName?: string;
  children: ReactNode;
};

const RADIUS = 8;

// Rows are the elements inside marked data-branch; a line ends at the middle of
// each. The trunk starts at the top, or below the element marked
// data-branch-root. Trees can be nested: each draws only its own rows.
export function BranchLines({ trunkX, endX, lineColor, accentColor, lineClassName = "", children }: Props) {
  const tree = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout>({ start: 0, rows: [] });

  useLayoutEffect(() => {
    const el = tree.current;
    if (!el) return;
    const own = (selector: string) =>
      [...el.querySelectorAll<HTMLElement>(selector)].filter((row) => row.closest("[data-branches]") === el);
    // By layout rather than on screen, which is off while a dialog scales in.
    const topOf = (row: HTMLElement) => {
      let y = 0;
      for (let node: HTMLElement | null = row; node && node !== el; node = node.offsetParent as HTMLElement | null) y += node.offsetTop;
      return y;
    };
    const measure = () => {
      const root = own("[data-branch-root]")[0];
      const next = {
        start: root ? topOf(root) + root.offsetHeight + 2 : 0,
        rows: own("[data-branch]").map((row) => ({
          y: topOf(row) + row.offsetHeight / 2,
          // Also when the current page is further down this branch.
          active: row.matches("[aria-current]") || !!row.closest("li")?.querySelector("[aria-current]"),
        })),
      };
      setLayout((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    const changes = new MutationObserver(measure);
    changes.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-current"] });
    return () => {
      resize.disconnect();
      changes.disconnect();
    };
  }, []);

  const { start, rows } = layout;
  const r = Math.min(RADIUS, endX - trunkX);
  const turn = (y: number) => `V ${y - r} A ${r} ${r} 0 0 0 ${trunkX + r} ${y} H ${endX}`;

  return (
    <div ref={tree} data-branches className="relative">
      <svg
        className={`pointer-events-none absolute top-0 left-0 size-full overflow-visible fill-none stroke-[1.5] ${lineClassName}`}
        aria-hidden
      >
        <path
          stroke={lineColor}
          d={rows.map(({ y }, i) => `M ${trunkX} ${i === 0 ? start : rows[i - 1].y - r} ${turn(y)}`).join(" ")}
        />
        {rows.map(({ y, active }, i) => (
          <path
            key={i}
            stroke={accentColor}
            d={`M ${trunkX} ${start} ${turn(y)}`}
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={active ? 0 : 1}
            className="transition-[stroke-dashoffset] duration-400 ease-[cubic-bezier(0.23,1,0.32,1)]"
          />
        ))}
      </svg>
      {children}
    </div>
  );
}
