import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { CategoryPie, percent, type CategoryCount } from "../components/CategoryPie";
import { PageHeader } from "../components/PageHeader";
import { WeeklyGoal } from "../components/WeeklyGoal";
import { addDays, toLocalISODate } from "../lib/dates";
import { completedTasks, completedThisWeek, countPerDay, streaks } from "../lib/progress";
import { usePhone } from "../lib/usePhone";
import { DayChart, type DayCount } from "../ui/DayChart";
import { RollingNumber } from "../ui/RollingNumber";
import { Segmented } from "../ui/Segmented";
import { useStore } from "../store/useStore";

const RANGES = [14, 30, 90];

// Progress from completed tasks.
export function ResultsPage() {
  const items = useStore((s) => s.items);
  const categories = useStore((s) => s.categories);
  const goal = useStore((s) => s.settings.ui.weeklyGoal !== null);

  // The chart's range is in the address, so a reload or a bookmark keeps it.
  const [params, setParams] = useSearchParams();
  const range = RANGES.find((n) => String(n) === params.get("days")) ?? RANGES[0];
  const setRange = (value: string) =>
    setParams(
      (p) => {
        if (value === String(RANGES[0])) p.delete("days");
        else p.set("days", value);
        return p;
      },
      { replace: true },
    );

  const stats = useMemo(() => {
    // Completed tasks only; notes are never "done".
    const done = completedTasks(items);
    const perDay = countPerDay(done);
    const today = new Date();
    const days: DayCount[] = Array.from({ length: range }, (_, i) => {
      const d = addDays(today, i - range + 1);
      const key = toLocalISODate(d);
      const last = i === range - 1;
      return {
        key,
        short: last ? "Today" : d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        long: last ? "today" : d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }),
        value: perDay.get(key) ?? 0,
      };
    });

    const byCategory: CategoryCount[] = categories
      .map((c) => ({
        slug: c.slug,
        name: c.name,
        color: c.color,
        count: done.filter((it) => it.categories.includes(c.slug)).length,
      }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count);

    return { total: done.length, thisWeek: completedThisWeek(items, today), streak: streaks(perDay.keys(), toLocalISODate(today)), days, byCategory };
  }, [items, categories, range]);
  const { streak } = stats;

  return (
    <>
      <PageHeader title="Results" subtitle="Progress from completed tasks." />

      <div className="mb-8 grid grid-cols-2 lg:grid-cols-4 gap-3 max-md:mb-4 max-md:grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))]">
        <Stat label="Completed this week" value={stats.thisWeek} />
        <Stat label="Completed all time" value={stats.total} />
        <Stat label="Current streak" value={streak.current} unit={dayWord(streak.current)} detail={streak.current > 0 && !streak.today ? "Complete one today to keep it going" : undefined} />
        <Stat label="Best streak" value={streak.best} unit={dayWord(streak.best)} />
        {goal && (
          <div className="card-shadow col-span-full rounded-2xl border border-line bg-card p-4">
            <WeeklyGoal size="lg" note />
          </div>
        )}
      </div>

      <section className="mb-8 card-shadow rounded-2xl border border-line bg-card p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="text-sm font-semibold text-title">Last {range} days</h2>
          <Segmented label="Days shown" value={String(range)} onChange={setRange} options={RANGES.map((n) => ({ value: String(n), label: String(n) }))} />
        </div>
        {stats.days.every((d) => d.value === 0) ? (
          <p className="text-sm text-faint">Nothing completed in this period.</p>
        ) : (
          <DayChart
            key={range} // a new range opens on today
            data={stats.days}
            label="Tasks completed per day"
            unit={(n) => `task${n === 1 ? "" : "s"} completed`}
          />
        )}
      </section>

      <section className="card-shadow rounded-2xl border border-line bg-card p-4">
        <h2 className="mb-4 text-sm font-semibold text-title">Completed tasks by category</h2>
        {stats.byCategory.length === 0 ? (
          <p className="text-sm text-faint">Nothing completed yet.</p>
        ) : (
          <CategoryCharts rows={stats.byCategory} />
        )}
      </section>
    </>
  );
}

// A pie and a bar chart that share one selection: hover to preview, click to keep it.
function CategoryCharts({ rows }: { rows: CategoryCount[] }) {
  const phone = usePhone();
  const [hovered, setHovered] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const activeSlug = hovered ?? pinned;
  const active = rows.find((r) => r.slug === activeSlug);
  const sum = rows.reduce((n, r) => n + r.count, 0);
  const max = rows[0].count;
  const toggle = (slug: string) => setPinned((p) => (p === slug ? null : slug));
  const dim = (slug: string) => (activeSlug && activeSlug !== slug ? "opacity-35" : "");

  return (
    <div className="grid items-start gap-6 max-md:grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
      <div className="mx-auto w-full max-w-[260px]">
        <CategoryPie rows={rows} activeSlug={activeSlug} onHover={setHovered} onSelect={toggle} />
        <p className="mt-3 text-center text-sm text-caption" aria-live="polite">
          {active ? (
            <>
              <span className="font-semibold text-title">{active.name}</span>: {active.count} (
              {percent(active.count, sum)})
            </>
          ) : (
            phone ? "Tap a category" : "Hover or tap a category"
          )}
        </p>
      </div>

      <ul className="space-y-0.5">
        {rows.map((r) => (
          <li key={r.slug}>
            <button
              type="button"
              aria-pressed={pinned === r.slug}
              aria-label={`${r.name}: ${r.count} completed, ${percent(r.count, sum)}`}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-1.5 py-1 text-left text-sm transition-opacity max-md:min-h-11 hover:bg-soft ${dim(r.slug)}`}
              onMouseEnter={() => setHovered(r.slug)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(r.slug)}
              onBlur={() => setHovered(null)}
              onClick={() => toggle(r.slug)}
            >
              <span className="w-28 shrink-0 truncate max-md:max-w-[35%] sm:w-40">{r.name}</span>
              <span className="h-3 min-w-0 flex-1 rounded-full bg-soft">
                <span
                  className="block h-3 rounded-full"
                  style={{ width: `${(r.count / max) * 100}%`, backgroundColor: r.color }}
                />
              </span>
              <span className="w-8 text-right tabular-nums text-caption">{r.count}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const dayWord = (n: number) => (n === 1 ? "day" : "days");

function Stat({ label, value, unit, detail }: { label: string; value: number; unit?: string; detail?: string }) {
  return (
    <div className="card-shadow rounded-2xl border border-line bg-card p-4">
      <p className="text-xs text-caption">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-title">
        <RollingNumber value={value} />
        {unit && <span className="ml-1.5 text-sm font-medium tracking-normal text-caption">{unit}</span>}
      </p>
      {detail && <p className="mt-1 text-xs text-caption max-md:text-[0.8125rem]">{detail}</p>}
    </div>
  );
}
