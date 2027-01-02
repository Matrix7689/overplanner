import { isTask, type CategoryDef, type Item, type Task } from "../../shared/types";
import { addDays, toLocalISODate } from "./dates";

// Which tasks the weekly review shows. Pure.

const OLD_DAYS = 30;
export const BATCH = 20;

// Open tasks nobody touched for 30 days, the longest first. Planned ones (due
// today or later) are left out, and so are those only in lists, such as things
// to watch, unless `lists` is on.
export function tasksToReview(items: Item[], categories: CategoryDef[], now: Date, lists = false): Task[] {
  const before = addDays(now, -OLD_DAYS).toISOString();
  const today = toLocalISODate(now);
  const isList = new Set(categories.filter((c) => c.kind === "list").map((c) => c.slug));
  return items
    .filter(isTask)
    .filter((it) => it.status === "open" && it.updatedAt < before && (it.dueDate === null || it.dueDate < today))
    .filter((it) => lists || it.categories.length === 0 || it.categories.some((slug) => !isList.has(slug)))
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
}

// The same day next month, or that month's last day.
export function nextMonth(d: Date): Date {
  const last = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + 1, Math.min(d.getDate(), last));
}

export const quickDates = (now: Date) => [
  { label: "Tomorrow", date: toLocalISODate(addDays(now, 1)) },
  { label: "Next week", date: toLocalISODate(addDays(now, 7)) },
  { label: "Next month", date: toLocalISODate(nextMonth(now)) },
];
