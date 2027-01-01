import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { DEFAULT_SETTINGS, type Settings } from "../shared/types";
import { mergeSettings } from "../src/lib/settings";
import { useToasts } from "../src/lib/toasts";
import { useStore } from "../src/store/useStore";

// A server that can answer slowly, refuse, or be off.
let saved: Settings;
let patches: object[];
let mode: "ok" | "refuse" | "down" = "ok";
let delay = 0;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const SAVED = 450; // the store waits 400 ms before saving
Object.assign(globalThis, {
  window: { matchMedia: () => ({ matches: false }) },
  fetch: async (path: string, init: RequestInit = {}) => {
    if (mode === "down") throw new TypeError("Failed to fetch");
    if (path.endsWith("/settings") && init.method === "PATCH") {
      const patch = JSON.parse(String(init.body));
      patches.push(patch);
      if (mode === "refuse") return Response.json({ error: "no" }, { status: 400 });
      saved = mergeSettings(saved, patch);
    }
    const answer = path.endsWith("/settings") ? saved : [];
    await wait(delay);
    return Response.json(answer);
  },
});

const store = useStore.getState;

beforeEach(async () => {
  mode = "ok";
  delay = 0;
  patches = [];
  saved = { ...DEFAULT_SETTINGS, backupPath: "start" };
  useToasts.setState({ toasts: [] });
  await store().load();
});

test("quick changes are saved together, and the rest of ui is kept", async () => {
  store().updateSettings({ ui: { theme: "dark" } });
  store().updateSettings({ ui: { font: "inter" }, backupKeep: 9 });
  await wait(SAVED);
  assert.deepEqual(patches, [{ ui: { theme: "dark", font: "inter" }, backupKeep: 9 }]);
  assert.equal(store().settings.ui.theme, "dark");
  assert.deepEqual(store().settings.ui.dashboardLayout, DEFAULT_SETTINGS.ui.dashboardLayout);
});

test("a slow answer doesn't overwrite what was typed meanwhile", async () => {
  delay = 200;
  store().updateSettings({ backupPath: "abc" });
  await wait(SAVED); // sent, not answered
  store().updateSettings({ backupPath: "abcd" });
  await wait(200);
  assert.equal(store().settings.backupPath, "abcd");
  await wait(700);
  assert.equal(saved.backupPath, "abcd");
  assert.equal(store().settings.backupPath, "abcd");
});

test("one save at a time: a second one waits for the first answer", async () => {
  delay = 600;
  store().updateSettings({ ui: { theme: "dark" } });
  await wait(SAVED);
  store().updateSettings({ ui: { theme: "light" } });
  await wait(SAVED); // due, but the first is still on its way
  assert.equal(patches.length, 1);
  await wait(250);
  assert.equal(store().settings.ui.theme, "light");
  delay = 0;
  await wait(SAVED);
  assert.equal(saved.ui.theme, "light");
});

for (const failure of ["refuse", "down"] as const) {
  test(`a failed save (${failure}) goes back to the saved value and says so`, async () => {
    mode = failure;
    store().updateSettings({ backupPath: "lost", ui: { theme: "dark" } });
    await wait(SAVED);
    assert.equal(store().settings.backupPath, "start");
    assert.equal(store().settings.ui.theme, DEFAULT_SETTINGS.ui.theme);
    assert.equal(useToasts.getState().toasts.length, 1);
  });
}
