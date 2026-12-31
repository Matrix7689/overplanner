import type { BackupStatus, CategoryDef, Item, Task } from "../../shared/types";
import { compareNext, inSavedOrder } from "./agenda";
import { backupFailed } from "./backup";
import { formatAddedLabel } from "./dates";

// What the phone's Home and Browse show. Pure, like agenda.ts: `today` is a
// local "YYYY-MM-DD" and is passed in.

export const HOME_FILTERS = ["overdue", "today", "pinned"] as const;
export type HomeFilter = (typeof HOME_FILTERS)[number];

// One row on Home. No category means uncategorized tasks: the Inbox.
export type HomeRow = { key: string; category: CategoryDef | null; tasks: Task[]; noteCount: number };

export type BrowseTile = { category: CategoryDef; parent: CategoryDef | null; count: number };

const isOpenTask = (it: Item): it is Task => it.kind !== "note" && it.status === "open";

export function matchesFilter(task: Task, filter: HomeFilter, today: string): boolean {
  if (filter === "pinned") return task.pinned;
  if (task.dueDate === null) return false;
  return filter === "today" ? task.dueDate === today : task.dueDate < today;
}

// Each task counts once, however many categories it's in.
export function filterCounts(items: Item[], today: string): Record<HomeFilter, number> {
  const open = items.filter(isOpenTask);
  const count = (filter: HomeFilter) => open.filter((t) => matchesFilter(t, filter, today)).length;
  return { overdue: count("overdue"), today: count("today"), pinned: count("pinned") };
}

// Top-level categories in Home's order: those on the Dashboard, then the rest.
function topLevel(categories: CategoryDef[], savedOrder: string[]) {
  const top = categories.filter((c) => c.parent === null);
  return { shown: inSavedOrder(top.filter((c) => c.showOnDashboard), savedOrder), hidden: top.filter((c) => !c.showOnDashboard) };
}

// The slugs of a category and everything under it.
function familyOf(categories: CategoryDef[], slug: string): Set<string> {
  const family = new Set([slug]);
  for (const s of family) for (const c of categories) if (c.parent === s) family.add(c.slug);
  return family;
}

const within = (it: Item, family: Set<string>) => it.categories.some((s) => family.has(s));

// One row per category, with its subcategories' tasks. With a filter on, only
// rows with a match, and then every match has a row: hidden categories follow
// the others, and what's left goes under the Inbox.
export function homeRows(categories: CategoryDef[], items: Item[], savedOrder: string[], filter: HomeFilter | null, today: string): HomeRow[] {
  const { shown, hidden } = topLevel(categories, savedOrder);
  const tasks = items.filter(isOpenTask).filter((t) => !filter || matchesFilter(t, filter, today));
  const notes = items.filter((it) => it.kind === "note" && it.status === "active");
  const rows = (filter ? [...shown, ...hidden] : shown).map((category): HomeRow => {
    const family = familyOf(categories, category.slug);
    return {
      key: category.slug,
      category,
      tasks: tasks.filter((t) => within(t, family)).sort(compareNext),
      noteCount: notes.filter((n) => within(n, family)).length,
    };
  });
  if (!filter) return rows;

  const placed = new Set(rows.flatMap((r) => r.tasks.map((t) => t.id)));
  const rest = tasks.filter((t) => !placed.has(t.id)).sort(compareNext);
  return [...rows, { key: "inbox:", category: null, tasks: rest, noteCount: 0 }].filter((r) => r.tasks.length > 0);
}

// Every category in Home's order, each followed by its subcategories. The
// counts are Home's too: open tasks, subcategories included.
export function browseTiles(categories: CategoryDef[], items: Item[], savedOrder: string[]): BrowseTile[] {
  const { shown, hidden } = topLevel(categories, savedOrder);
  const tasks = items.filter(isOpenTask);
  const walk = (category: CategoryDef, parent: CategoryDef | null): BrowseTile[] => {
    const family = familyOf(categories, category.slug);
    const children = categories.filter((c) => c.parent === category.slug);
    return [{ category, parent, count: tasks.filter((t) => within(t, family)).length }, ...children.flatMap((c) => walk(c, category))];
  };
  return [...shown, ...hidden].flatMap((c) => walk(c, null));
}

// The backup's state in a word or two: "Today, 12:00 PM".
export function backupLabel(backup: BackupStatus): { text: string; failed: boolean } {
  if (!backup.configured) return { text: "Off", failed: false };
  if (backup.running) return { text: "Backing up…", failed: false };
  if (backupFailed(backup)) return { text: "Failed", failed: true };
  if (!backup.lastSuccessAt) return { text: "Not yet", failed: false };
  const time = new Date(backup.lastSuccessAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return { text: `${formatAddedLabel(backup.lastSuccessAt)}, ${time}`, failed: false };
}
