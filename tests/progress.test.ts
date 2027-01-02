process.env.TZ = "America/New_York"; // clocks change on 2026-03-08 and 2026-11-01
import assert from "node:assert/strict";
import test from "node:test";
import { SettingsPatchSchema, SettingsSchema } from "../shared/schemas";
import { DEFAULT_SETTINGS, type CategoryDef, type Item } from "../shared/types";
import { againSkipped, position, skipCard, startDeck, syncDeck } from "../src/lib/deck";
import { unrejected } from "../src/lib/filing";
import { findMention, matchNames, withoutMention } from "../src/lib/mentions";
import { completedThisWeek, countPerDay, streaks } from "../src/lib/progress";
import { nextMonth, quickDates, tasksToReview } from "../src/lib/review";

const TODAY = "2026-06-10"; // a Wednesday
const done = (at: string, extra: object = {}) => ({ kind: "task", status: "done", completedAt: at, ...extra }) as unknown as Item;

test("streaks: nothing, only today, only yesterday, longer ago", () => {
  assert.deepEqual(streaks([], TODAY), { current: 0, best: 0, today: false });
  assert.deepEqual(streaks([TODAY], TODAY), { current: 1, best: 1, today: true });
  assert.deepEqual(streaks(["2026-06-09"], TODAY), { current: 1, best: 1, today: false });
  assert.deepEqual(streaks(["2026-06-08"], TODAY), { current: 0, best: 1, today: false });
});

test("streaks: a gap ends one, and the best can be an older one", () => {
  const days = ["2026-06-10", "2026-06-09", "2026-06-07", "2026-06-06", "2026-06-05", "2026-06-07"];
  assert.deepEqual(streaks(days, TODAY), { current: 2, best: 3, today: true });
});

test("streaks: over a month's end, a year's end and both clock changes", () => {
  assert.equal(streaks(["2026-12-31", "2027-01-01"], "2027-01-01").current, 2);
  for (const [from, to] of [["2026-03-06", "2026-03-10"], ["2026-10-30", "2026-11-03"]]) {
    const at: { completedAt: string }[] = [];
    // Late evening each day, local time.
    for (let d = new Date(`${from}T23:30:00`); at.length < 5; d.setDate(d.getDate() + 1)) at.push({ completedAt: d.toISOString() });
    const days = countPerDay(at);
    assert.equal(days.size, 5);
    assert.deepEqual(streaks(days.keys(), to), { current: 5, best: 5, today: true });
  }
});

test("this week starts on Monday, local time, and has no notes or open tasks", () => {
  const now = new Date("2026-06-10T12:00:00");
  const at = (local: string) => new Date(local).toISOString();
  const items = [
    done(at("2026-06-08T00:00:00")),
    done(at("2026-06-07T23:59:00")), // Sunday
    done(at("2026-06-10T09:00:00")),
    done(at("2026-06-10T09:00:00"), { status: "open", completedAt: null }),
    { kind: "note", status: "archived", archivedAt: at("2026-06-10T09:00:00") } as unknown as Item,
  ];
  assert.equal(completedThisWeek(items, now), 2);
});

test("deck: progress, skipping, and going through the skipped ones", () => {
  let d = startDeck(["a", "b", "c"]);
  assert.deepEqual(position(d), { at: 1, of: 3 });
  d = skipCard(d);
  assert.deepEqual([d.queue, d.skipped, position(d)], [["b", "c"], ["a"], { at: 2, of: 3 }]);
  d = syncDeck(d, ["a", "c"]); // b was filed
  assert.deepEqual([d.queue, position(d)], [["c"], { at: 3, of: 3 }]);
  d = skipCard(d);
  assert.equal(d.queue.length, 0);
  assert.deepEqual(againSkipped(d), startDeck(["a", "c"]));
});

test("deck: new ones join at the back, undone ones are next, others disappear", () => {
  const d = startDeck(["a", "b", "c"]);
  assert.equal(syncDeck(d, ["c", "b", "a"]), d); // the same list in another order
  const filed = syncDeck(d, ["b", "c"]);
  assert.deepEqual(syncDeck(filed, ["new", "b", "c"]).queue, ["b", "c", "new"]);
  assert.deepEqual(position(syncDeck(filed, ["new", "b", "c"])), { at: 2, of: 4 });
  const undone = syncDeck(filed, ["a", "b", "c"]);
  assert.deepEqual([undone.queue, position(undone)], [["a", "b", "c"], { at: 1, of: 3 }]);
  assert.equal(syncDeck(d, ["a", "b", "c", "new"], false), d);
});

const category = (slug: string, kind = "category") => ({ slug, kind }) as CategoryDef;
const open = (id: string, updatedAt: string, extra: object = {}) =>
  ({ id, kind: "task", status: "open", updatedAt: `${updatedAt}T12:00:00.000Z`, dueDate: null, categories: ["food"], ...extra }) as unknown as Item;

test("review: old open tasks, oldest first, without planned ones and lists", () => {
  const now = new Date("2026-06-10T12:00:00");
  const items = [
    open("recent", "2026-05-20"),
    open("old", "2026-05-01"),
    open("older", "2026-01-01", { categories: [] }),
    open("planned", "2026-01-01", { dueDate: TODAY }),
    open("late", "2026-05-02", { dueDate: "2026-06-09" }),
    open("film", "2026-01-02", { categories: ["watch"] }),
    open("both", "2026-05-03", { categories: ["watch", "food"] }),
    open("done", "2026-01-01", { status: "done" }),
    open("note", "2026-01-01", { kind: "note", status: "active" }),
  ];
  const categories = [category("food"), category("watch", "list")];
  const ids = (lists?: boolean) => tasksToReview(items, categories, now, lists).map((it) => it.id);
  assert.deepEqual(ids(), ["older", "old", "late", "both"]);
  assert.deepEqual(ids(true), ["older", "film", "old", "late", "both"]);
});

test("review: next month ends on its last day", () => {
  assert.equal(nextMonth(new Date(2027, 0, 31)).toDateString(), new Date(2027, 1, 28).toDateString());
  assert.equal(nextMonth(new Date(2026, 11, 15)).toDateString(), new Date(2027, 0, 15).toDateString());
  assert.deepEqual(quickDates(new Date(2026, 11, 31, 23, 30)).map((d) => d.date), ["2027-01-01", "2027-01-07", "2027-01-31"]);
});

test("@: where it counts, and the text it leaves", () => {
  assert.deepEqual(findMention("@adm", 4), { start: 0, end: 4, query: "adm" });
  assert.deepEqual(findMention("call @adm today", 8), { start: 5, end: 9, query: "adm" });
  assert.deepEqual(findMention("a\n@", 3), { start: 2, end: 3, query: "" });
  for (const [text, caret] of [["name@example.com", 16], ["@food milk", 10], ["milk", 4], ["@food", 0]] as const) assert.equal(findMention(text, caret), null);
  const gone = (text: string, caret: number) => withoutMention(text, findMention(text, caret)!);
  assert.equal(gone("call @adm today", 9), "call today");
  assert.equal(gone("buy milk @food", 14), "buy milk ");
  assert.equal(gone("@food buy milk", 5), "buy milk");
  assert.equal(gone("one\n@food\ntwo", 9), "one\n\ntwo");
});

test("@: matches the start of any word, without accents or capitals", () => {
  const list = ["Life Admin", "Food", "Café & Bar", "Side-Project"].map((name) => ({ name }));
  const names = (q: string) => matchNames(list, q).map((c) => c.name);
  assert.deepEqual(names("adm"), ["Life Admin"]);
  assert.deepEqual(names("CAFE"), ["Café & Bar"]);
  assert.deepEqual(names("pro"), ["Side-Project"]);
  assert.deepEqual(names("dmin"), []);
  assert.equal(names("").length, 4);
});

test("settings: older files get the defaults, and a goal is a whole number from 1 to 200 or off", () => {
  const { celebrate: _c, weeklyGoal: _g, ...ui } = DEFAULT_SETTINGS.ui;
  const read = SettingsSchema.parse({ ...DEFAULT_SETTINGS, ui });
  assert.deepEqual([read.ui.celebrate, read.ui.weeklyGoal], [true, null]);
  for (const weeklyGoal of [1, 200, null]) assert.ok(SettingsPatchSchema.safeParse({ ui: { weeklyGoal } }).success);
  for (const weeklyGoal of [0, 201, 2.5, "20"]) assert.ok(!SettingsPatchSchema.safeParse({ ui: { weeklyGoal } }).success);
  assert.deepEqual(SettingsPatchSchema.parse({ ui: { theme: "dark" } }), { ui: { theme: "dark" } });
});

test("@: strong suggestions that weren't chosen aren't sent, so nothing is learned from them", () => {
  const scores = { career: 0.95, food: 0.9, home: 0.5 };
  assert.deepEqual(unrejected(scores, ["food"], 0.8), { food: 0.9, home: 0.5 });
});
