import assert from "node:assert/strict";
import test from "node:test";
import type { BackupStatus, CategoryDef, Item, Note, Task } from "../shared/types";
import { HOME_FILTERS, backupLabel, browseTiles, filterCounts, homeRows } from "../src/lib/phoneHome";

const TODAY = "2026-06-10";

const category = (slug: string, extra: Partial<CategoryDef> = {}): CategoryDef => ({
  slug, name: slug, description: "", kind: "category", parent: null, color: "#888888", icon: "", order: 0, keywords: [], showOnDashboard: true, suggest: true, ...extra,
});

let n = 0;
const base = (categories: string[]) => ({
  id: `i${++n}`, categories, tags: [], pinned: false, checklist: [], source: "manual" as const,
  classification: { method: "manual" as const, scores: {} }, createdAt: "2026-06-01T00:00:00.000Z", updatedAt: "2026-06-01T00:00:00.000Z", deletedAt: null,
});
const task = (title: string, categories: string[], extra: Partial<Task> = {}) =>
  ({ ...base(categories), kind: "task", title, notes: "", status: "open", dueDate: null, completedAt: null, ...extra }) as Task;
const note = (categories: string[], extra: Partial<Note> = {}) =>
  ({ ...base(categories), kind: "note", title: "n", body: "", status: "active", links: [], ...extra }) as unknown as Note;

const categories = [category("home"), category("travel"), category("garage", { parent: "home" }), category("attic", { showOnDashboard: false })];

const items: Item[] = [
  task("late in two", ["home", "travel"], { dueDate: "2026-06-01" }),
  task("late in a subcategory", ["garage"], { dueDate: "2026-06-09" }),
  task("late and hidden", ["attic"], { dueDate: "2026-06-02" }),
  task("late in the inbox", [], { dueDate: "2026-06-03" }),
  task("today", ["travel"], { dueDate: TODAY }),
  task("pinned", ["travel"], { pinned: true }),
  task("undated", ["home"]),
  task("done and late", ["home"], { dueDate: "2026-06-01", status: "done" }),
  note(["home"], { pinned: true }),
  note(["garage"]),
  note(["home"], { status: "archived" }),
];

const titles = (rows: { key: string; tasks: Task[] }[]) => rows.map((r) => [r.key, r.tasks.map((t) => t.title)]);

test("counts are open tasks, each once", () => {
  assert.deepEqual(filterCounts(items, TODAY), { overdue: 4, today: 1, pinned: 1 });
});

test("every filter's list adds up to its count", () => {
  const counts = filterCounts(items, TODAY);
  for (const filter of HOME_FILTERS) {
    const listed = new Set(homeRows(categories, items, [], filter, TODAY).flatMap((r) => r.tasks.map((t) => t.id)));
    assert.equal(listed.size, counts[filter], filter);
  }
});

test("a filter shows hidden categories after the others, then the Inbox", () => {
  assert.deepEqual(titles(homeRows(categories, items, ["travel", "home"], "overdue", TODAY)), [
    ["travel", ["late in two"]],
    ["home", ["late in two", "late in a subcategory"]],
    ["attic", ["late and hidden"]],
    ["inbox:", ["late in the inbox"]],
  ]);
});

test("without a filter: Dashboard categories in saved order, pinned first, then by date", () => {
  const rows = homeRows(categories, items, ["travel", "home"], null, TODAY);
  assert.deepEqual(titles(rows), [
    ["travel", ["pinned", "late in two", "today"]],
    ["home", ["late in two", "late in a subcategory", "undated"]],
  ]);
  assert.deepEqual(rows.map((r) => r.noteCount), [0, 2]);
});

test("a filter with no match has no rows", () => {
  assert.deepEqual(homeRows(categories, [], [], "pinned", TODAY), []);
});

test("Browse lists subcategories after their parent, with Home's counts", () => {
  const tiles = browseTiles(categories, items, ["travel", "home"]);
  assert.deepEqual(tiles.map((t) => [t.category.slug, t.parent?.slug ?? null, t.count]), [
    ["travel", null, 3],
    ["home", null, 3],
    ["garage", "home", 1],
    ["attic", null, 1],
  ]);
  for (const row of homeRows(categories, items, [], null, TODAY)) {
    assert.equal(tiles.find((t) => t.category.slug === row.key)?.count, row.tasks.length, row.key);
  }
});

test("the backup label", () => {
  const status = (extra: Partial<BackupStatus>) =>
    ({ configured: true, running: false, lastSuccessAt: null, lastAttemptAt: null, lastError: null, ...extra }) as BackupStatus;
  assert.equal(backupLabel(status({ configured: false })).text, "Off");
  assert.equal(backupLabel(status({ running: true })).text, "Backing up…");
  assert.equal(backupLabel(status({})).text, "Not yet");
  assert.deepEqual(backupLabel(status({ lastError: "x", lastAttemptAt: "2026-06-10T00:00:00.000Z" })), { text: "Failed", failed: true });
  assert.match(backupLabel(status({ lastSuccessAt: new Date().toISOString() })).text, /^Today, /);
});
