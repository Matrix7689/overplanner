import type { CategoryDef, Task } from "../../shared/types";
import { addDays, parseLocalDate, startOfWeek, toLocalISODate } from "./dates";

// Pure grouping and sorting for the Dashboard's Agenda and Compact list
// layouts. Dates are compared as local "YYYY-MM-DD" strings, and `today` is
// passed in, so results depend only on the arguments.

export type DueGroups = { overdue: Task[]; today: Task[]; week: Task[]; later: Task[]; undated: Task[] };

// "This week" is tomorrow through Sunday, so it's empty on a Sunday.
export function groupByDue(tasks: Task[], today: string): DueGroups {
  const sunday = toLocalISODate(addDays(startOfWeek(parseLocalDate(today)), 6));
  const groups: DueGroups = { overdue: [], today: [], week: [], later: [], undated: [] };
  for (const task of tasks) {
    const due = task.dueDate;
    if (due === null) groups.undated.push(task);
    else if (due < today) groups.overdue.push(task);
    else if (due === today) groups.today.push(task);
    else if (due <= sunday) groups.week.push(task);
    else groups.later.push(task);
  }
  for (const group of [groups.overdue, groups.today, groups.week, groups.later]) group.sort(compareAgenda);
  return groups;
}

const compareNewest = (a: Task, b: Task) => Date.parse(b.createdAt) - Date.parse(a.createdAt);

// The undated tasks worth showing up front: every pinned one, and the newest
// of the rest. Both newest first.
export function splitUndated(undated: Task[], recentLimit: number): { pinned: Task[]; recent: Task[] } {
  const newest = [...undated].sort(compareNewest);
  return {
    pinned: newest.filter((t) => t.pinned),
    recent: newest.filter((t) => !t.pinned).slice(0, recentLimit),
  };
}

// Pinned first, then newest.
export function comparePinnedNewest(a: Task, b: Task): number {
  return comparePinned(a, b) || compareNewest(a, b);
}

// Undated tasks sort last.
function compareDue(a: Task, b: Task): number {
  if (a.dueDate === b.dueDate) return 0;
  if (a.dueDate === null) return 1;
  if (b.dueDate === null) return -1;
  return a.dueDate < b.dueDate ? -1 : 1;
}

const comparePinned = (a: Task, b: Task) => Number(b.pinned) - Number(a.pinned);

// Due date, then pinned first, then title.
export function compareAgenda(a: Task, b: Task): number {
  return compareDue(a, b) || comparePinned(a, b) || a.title.localeCompare(b.title);
}

// What to do next in a category: pinned first, then the earliest due date,
// then undated. Ties keep their order.
export function compareNext(a: Task, b: Task): number {
  return comparePinned(a, b) || compareDue(a, b);
}

// Top-level categories in the saved Dashboard order. Ones it doesn't mention
// (new ones) follow in their default order.
export function inSavedOrder(categories: CategoryDef[], savedOrder: string[]): CategoryDef[] {
  const rank = new Map(savedOrder.map((slug, i) => [slug, i]));
  return categories
    .map((category, i) => ({ category, key: rank.get(category.slug) ?? savedOrder.length + i }))
    .sort((a, b) => a.key - b.key)
    .map(({ category }) => category);
}
