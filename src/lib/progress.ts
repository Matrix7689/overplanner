import { isTask, type Item, type Task } from "../../shared/types";
import { startOfWeek, toLocalISODate } from "./dates";

// Progress from completed tasks. Notes are never "done". Pure.

type Done = Task & { completedAt: string };

export const completedTasks = (items: Item[]): Done[] =>
  items.filter(isTask).filter((it): it is Done => it.status === "done" && it.completedAt !== null);

// Since Monday.
export function completedThisWeek(items: Item[], now: Date = new Date()): number {
  const start = startOfWeek(now).toISOString();
  return completedTasks(items).filter((it) => it.completedAt >= start).length;
}

// How many per local calendar date ("YYYY-MM-DD").
export function countPerDay(done: { completedAt: string }[]): Map<string, number> {
  const days = new Map<string, number>();
  for (const it of done) {
    const day = toLocalISODate(new Date(it.completedAt));
    days.set(day, (days.get(day) ?? 0) + 1);
  }
  return days;
}

// Calendar dates as numbers, so a day is always 1, also when the clock changes.
const dayNumber = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

export type Streaks = { current: number; best: number; today: boolean };

// Days in a row with at least one completed task. An empty today doesn't break
// the current one: it then counts up to yesterday.
export function streaks(days: Iterable<string>, today: string): Streaks {
  const numbers = [...new Set(days)].map(dayNumber).sort((a, b) => a - b);
  const now = dayNumber(today);
  let best = 0;
  let run = 0;
  let current = 0;
  numbers.forEach((day, i) => {
    run = i > 0 && day === numbers[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    if (day === now || day === now - 1) current = run;
  });
  return { current, best, today: numbers.includes(now) };
}
