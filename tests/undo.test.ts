import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import type { Item } from "../shared/types";
import { preselected } from "../server/feedback";
import { putBack, withoutHidden } from "../src/lib/pendingDeletes";
import { dismissToast, endUndo, runUndo, toast, toastError, toastUndo, useToasts } from "../src/lib/toasts";
import { useStore } from "../src/store/useStore";
import { DEFAULT_SETTINGS } from "../shared/types";

const item = (id: string, extra: object = {}) =>
  ({
    id, kind: "task", title: id, notes: "", status: "open", dueDate: null, completedAt: null, categories: ["food"], tags: [], pinned: false, checklist: [],
    source: "manual", classification: { method: "manual", scores: {} }, createdAt: `2026-06-0${id.slice(1)}T00:00:00.000Z`, updatedAt: "2026-06-01T00:00:00.000Z", deletedAt: null, ...extra,
  }) as Item;

// A server with just enough: items by id, and what was asked of it.
let server: Map<string, Item>;
let calls: string[];
let down = false;
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const list = () => [...server.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
Object.assign(globalThis, {
  window: { matchMedia: () => ({ matches: false }) },
  fetch: async (path: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    const id = path.split("/")[3];
    if (method !== "GET") calls.push(`${method} ${id}${init.body ? ` ${init.body}` : ""}`);
    if (down) throw new TypeError("Failed to fetch");
    if (method === "DELETE") return server.delete(id), new Response(null, { status: 204 });
    if (method === "PATCH") server.set(id, { ...server.get(id)!, ...JSON.parse(String(init.body)) });
    return Response.json(id ? server.get(id) : list());
  },
});

const store = useStore.getState;
const ids = () => store().items.map((it) => it.id);
const texts = () => useToasts.getState().toasts.map((t) => t.text);

beforeEach(async () => {
  down = false;
  useToasts.setState({ toasts: [] });
  server = new Map(["i1", "i2", "i3"].map((id) => [id, item(id)]));
  calls = [];
  useStore.setState({ hidden: [], editingId: null, items: list(), categories: [{ slug: "food", name: "Food" }] as never });
});

test("a deleted item leaves at once, stays away in a refresh, and only then goes to the server", async () => {
  useStore.setState({ editingId: "i2" });
  store().deleteItem("i2");
  assert.deepEqual(ids(), ["i3", "i1"]);
  assert.equal(store().editingId, null);
  await store().refreshItems();
  assert.deepEqual(ids(), ["i3", "i1"]);
  assert.deepEqual(calls, []);
  assert.deepEqual(withoutHidden(list(), store().hidden).length, 2);

  dismissToast(useToasts.getState().toasts[0].id);
  await settle();
  assert.deepEqual(calls, ["DELETE i2"]);
  assert.deepEqual(store().hidden, ["i2"]); // a late search answer can't bring it back
});

test("Undo puts a deleted item back in its place, with changes made meanwhile", async () => {
  store().deleteItem("i2");
  server.set("i2", item("i2", { title: "changed on the PC" }));
  assert.equal(runUndo(), true);
  assert.deepEqual(ids(), ["i3", "i2", "i1"]);
  await settle();
  assert.equal(store().items[1].kind !== "note" && store().items[1].title, "changed on the PC");
  assert.deepEqual(calls, []);
  assert.equal(runUndo(), false);
});

test("a delete that fails brings the item back and says so", async () => {
  store().deleteItem("i2");
  down = true;
  endUndo();
  await settle();
  assert.deepEqual(ids(), ["i3", "i2", "i1"]);
  assert.deepEqual(store().hidden, []);
  assert.match(texts()[0], /^Couldn't delete the item/);
});

test("leaving the page sends each pending delete once", async () => {
  store().deleteItem("i1");
  store().deleteItem("i3");
  endUndo();
  endUndo();
  await settle();
  assert.deepEqual(calls, ["DELETE i1", "DELETE i3"]);
});

test("completing and archiving can be undone; reopening offers nothing", async () => {
  await store().setStatus("i1", "done");
  assert.deepEqual(texts(), ["Completed “i1”"]);
  runUndo();
  await settle();
  assert.equal(server.get("i1")!.status, "open");
  assert.deepEqual(texts(), []);

  server.set("i2", item("i2", { kind: "note", body: "text", status: "active" }));
  await store().updateItem("i2", { status: "archived" });
  runUndo();
  await settle();
  assert.equal(server.get("i2")!.status, "active");
});

test("a failed change offers no Undo", async () => {
  down = true;
  assert.equal(await store().setStatus("i1", "done"), false);
  assert.equal(await store().fileItem("i2", ["food"], { method: "keyword", scores: {} }), false);
  assert.equal(useToasts.getState().toasts.some((t) => t.kind === "undo"), false);
});

test("undoing a filed item empties its categories and scores, so nothing is logged", async () => {
  await store().fileItem("i1", ["food"], { method: "keyword", scores: { food: 0.95 } });
  assert.deepEqual(texts(), ["Moved to Food"]);
  runUndo();
  await settle();
  const back = server.get("i1")!;
  assert.deepEqual(back.categories, []);
  // What the server compares with the (empty) categories.
  assert.deepEqual(preselected(back.classification.scores, DEFAULT_SETTINGS), []);
});

test("one Undo per item: a newer change ends the earlier one", async () => {
  await store().fileItem("i1", ["food"], { method: "manual", scores: {} });
  await store().setStatus("i1", "done");
  assert.deepEqual(texts(), ["Completed “i1”"]);
  await store().setStatus("i1", "open");
  assert.deepEqual(texts(), []);
});

test("a fourth toast ends a message first, then the oldest Undo, never an error", () => {
  const ended: string[] = [];
  const undo = (key: string) => toastUndo(key, { key, undo: () => {}, onEnd: () => ended.push(key) });
  undo("a");
  toast("note");
  undo("b");
  undo("c");
  assert.deepEqual([texts(), ended], [["a", "b", "c"], []]);
  toastError("failed");
  assert.deepEqual([texts(), ended], [["b", "c", "failed"], ["a"]]);
});

test("putBack doesn't add an item twice", () => {
  assert.equal(putBack(list(), server.get("i1")!).length, 3);
  assert.deepEqual(putBack([], item("i1")).length, 1);
});
