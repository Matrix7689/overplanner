import assert from "node:assert/strict";
import test from "node:test";
import type { Item, Note, Task } from "../shared/types";
import { preselected } from "../server/feedback";
import { DEFAULT_SETTINGS } from "../shared/types";
import { filingScores } from "../src/lib/filing";
import { draftOf, patchFor } from "../src/lib/itemDraft";
import { phoneAgenda } from "../src/lib/phoneAgenda";
import { buildInput, retryPatch } from "../src/lib/quickAdd";
import { shownToasts, withToast, type Toast } from "../src/lib/toasts";

const TODAY = "2026-06-10"; // a Wednesday

let n = 0;
const base = () => ({
  id: `i${++n}`, categories: [] as string[], tags: [] as string[], pinned: false, checklist: [], source: "manual" as const,
  classification: { method: "manual" as const, scores: {} }, createdAt: `2026-06-01T00:00:${String(n % 60).padStart(2, "0")}.000Z`, updatedAt: "2026-06-01T00:00:00.000Z", deletedAt: null,
});
const task = (title: string, extra: Partial<Task> = {}) =>
  ({ ...base(), kind: "task", title, notes: "", status: "open", dueDate: null, completedAt: null, ...extra }) as Task;
const note = (title: string, body: string, extra: Partial<Note> = {}) =>
  ({ ...base(), kind: "note", title, body, status: "active", links: [], archivedAt: null, ...extra }) as Note;

// ---- Add ----

const parts = { text: "Buy milk", mode: "task", dueDate: "", categories: ["food"], taskKind: "task" } as const;

test("a task keeps its date, a note never has one", () => {
  assert.deepEqual(buildInput({ ...parts, categories: ["food"], dueDate: TODAY, id: "a" }), {
    kind: "task", title: "Buy milk", notes: "", dueDate: TODAY, categories: ["food"], classification: undefined, id: "a",
  });
  assert.equal("dueDate" in buildInput({ ...parts, categories: [], mode: "note", dueDate: TODAY }), false);
  assert.equal("dueDate" in buildInput({ ...parts, categories: [] }), false);
});

test("retrying an unchanged Add changes nothing", () => {
  const wanted = buildInput({ ...parts, categories: ["b", "a"], dueDate: TODAY });
  assert.deepEqual(retryPatch(task("Buy milk", { categories: ["a", "b"], dueDate: TODAY }), wanted), {});
  assert.deepEqual(retryPatch(note("Idea", "text"), buildInput({ ...parts, categories: [], mode: "note", text: "Idea\ntext" })), {});
});

test("retrying with other text sends only the difference", () => {
  const saved = task("Buy milk", { categories: ["food"], dueDate: TODAY });
  assert.deepEqual(retryPatch(saved, buildInput({ ...parts, categories: ["food"], text: "Buy oat milk\n2 cartons", dueDate: TODAY })), { title: "Buy oat milk", notes: "2 cartons" });
  assert.deepEqual(retryPatch(saved, buildInput({ ...parts, categories: ["food"] })), { dueDate: null });
  const scores = { method: "keyword" as const, scores: { home: 0.9 } };
  assert.deepEqual(retryPatch(saved, buildInput({ ...parts, categories: ["home"], dueDate: TODAY, classification: scores })), { categories: ["home"], classification: scores });
});

test("retrying as another type converts it", () => {
  assert.deepEqual(retryPatch(task("Buy milk", { categories: ["food"], dueDate: TODAY }), buildInput({ ...parts, categories: ["food"], mode: "note" })), { kind: "note", body: "" });
  assert.deepEqual(retryPatch(note("Buy milk", "", { categories: ["food"] }), buildInput({ ...parts, categories: ["food"], dueDate: TODAY })), { kind: "task", notes: "", dueDate: TODAY });
});

// ---- Editor ----

test("only fields edited here are sent, whatever changed elsewhere", () => {
  const opened = task("Call Sam", { notes: "old", dueDate: TODAY });
  const draft = { ...draftOf(opened), title: "Call Sam back" };
  assert.deepEqual(patchFor(opened, draft), { title: "Call Sam back" });
  // Compared with the newest version instead, it would put "old" back.
  assert.deepEqual(patchFor({ ...opened, notes: "changed on the PC" }, draft), { title: "Call Sam back", notes: "old" });
});

test("clearing the date, tags and checklist", () => {
  const opened = task("x", { dueDate: TODAY, tags: ["a"], checklist: [{ id: "1", text: "s", checked: false }] });
  assert.deepEqual(patchFor(opened, { ...draftOf(opened), dueDate: "", tags: " b, b ,", checklist: [] }), { dueDate: null, tags: ["b"], checklist: [] });
  assert.deepEqual(patchFor(opened, draftOf(opened)), {});
});

// ---- Inbox ----

test("one tap never rejects another strong suggestion", () => {
  const scores = { friends: 0.95, home: 0.85, food: 0.5 };
  const settings = DEFAULT_SETTINGS;
  assert.deepEqual(preselected(filingScores(scores, "friends", settings.autoSelectThreshold), settings), ["friends"]);
  assert.deepEqual(filingScores({ friends: 0.95, food: 0.5 }, "friends", 0.8), { friends: 0.95, food: 0.5 });
  assert.deepEqual(filingScores(scores, "food", 0.8), { food: 0.5 });
});

// ---- Agenda ----

test("Agenda has every dated open task once, and counts the rest", () => {
  const items: Item[] = [
    task("late", { dueDate: "2026-06-01" }),
    task("today", { dueDate: TODAY }),
    task("sunday", { dueDate: "2026-06-14" }),
    task("monday b", { dueDate: "2026-06-15" }),
    task("monday a", { dueDate: "2026-06-15" }),
    task("july", { dueDate: "2026-07-01" }),
    task("done", { dueDate: TODAY, status: "done" }),
    task("pin", { pinned: true }),
    ...Array.from({ length: 13 }, (_, i) => task(`undated ${i}`)),
    note("a note", ""),
  ];
  const a = phoneAgenda(items, TODAY);
  const titles = (tasks: Task[]) => tasks.map((t) => t.title);
  assert.deepEqual(titles(a.overdue), ["late"]);
  assert.deepEqual(titles(a.today), ["today"]);
  assert.deepEqual(titles(a.week), ["sunday"]);
  assert.deepEqual(a.later.map((d) => [d.date, titles(d.tasks)]), [["2026-06-15", ["monday a", "monday b"]], ["2026-07-01", ["july"]]]);
  assert.equal(a.laterCount, 3);
  assert.deepEqual(titles(a.pinned), ["pin"]);
  assert.equal(a.recent.length, 10);
  assert.equal(a.recent[0].title, "undated 12");
  assert.equal(a.more, 3);
});

// ---- Toasts ----

test("a fourth toast ends the oldest message, never an error", () => {
  const t = (id: number, kind: Toast["kind"], text = `t${id}`): Toast => ({ id, kind, text });
  const add = (...toasts: Toast[]) => toasts.reduce(withToast, [] as Toast[]).map((x) => x.id);
  assert.deepEqual(add(t(1, "error"), t(2, "message"), t(3, "message"), t(4, "message")), [1, 3, 4]);
  assert.deepEqual(add(t(1, "error", "same"), t(2, "error", "same")), [1]);
  const errors = [1, 2, 3, 4].map((id) => t(id, "error")).reduce(withToast, [] as Toast[]);
  assert.deepEqual(shownToasts(errors).map((x) => x.id), [2, 3, 4]);
});
