import { lazy, Suspense, useMemo, type ComponentProps, type ComponentType } from "react";
import type { Gauge as GaugeType } from "../ui/Gauge";
import { completedThisWeek } from "../lib/progress";
import { useStore } from "../store/useStore";

export const loadGauge = () => import("../ui/Gauge");

// Decoration, so a failed download just leaves the text.
const Gauge = lazy<ComponentType<ComponentProps<typeof GaugeType>>>(() => loadGauge().then((m) => ({ default: m.Gauge }), () => ({ default: () => null })));

const SIZES = {
  sm: { width: 20, height: 32, radius: 6, text: "text-xs text-caption", number: "font-semibold text-title" },
  md: { width: 36, height: 60, radius: 10, text: "text-xs text-caption", number: "block text-xl font-bold tracking-tight text-title" },
  lg: { width: 52, height: 84, radius: 14, text: "text-sm text-caption", number: "block text-2xl font-bold tracking-tight text-title" },
};

// The week's progress: "12 of 20 this week". Nothing without a goal, and then
// its code isn't loaded either.
export function WeeklyGoal({ size, note }: { size: keyof typeof SIZES; note?: boolean }) {
  const goal = useStore((s) => s.settings.ui.weeklyGoal);
  const items = useStore((s) => s.items);
  const count = useMemo(() => (goal ? completedThisWeek(items) : 0), [goal, items]);
  if (!goal) return null;
  const { width, height, radius, text, number } = SIZES[size];
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div
        role="meter"
        aria-label="Weekly goal"
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={Math.min(count, goal)}
        aria-valuetext={`${count} of ${goal} tasks completed this week`}
        className="shrink-0"
        style={{ width, height }}
      >
        <Suspense fallback={null}>
          <Gauge level={count / goal} width={width} height={height} radius={radius} />
        </Suspense>
      </div>
      <p className={`min-w-0 tabular-nums ${text}`}>
        <span className={number}>
          {count} of {goal}
        </span>{" "}
        this week
        {note && <span className="block">{count >= goal ? "Goal reached" : `${goal - count} to go`}</span>}
      </p>
    </div>
  );
}
