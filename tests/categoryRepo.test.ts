import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import test, { type TestContext } from "node:test";
import { CategoryRepo } from "../server/categories";
import { CreateCategorySchema, UpdateCategorySchema } from "../shared/schemas";
import type { CategoryDef } from "../shared/types";

const seed = path.join(import.meta.dirname, "..", "defaults", "categories.json");
const NOW = new Date(2026, 11, 29, 9, 5, 7);
const COPY = "categories.before-icons-2026-12-29_090507.json";

const category = (slug: string, icon: string, order: number, rest: Partial<CategoryDef> = {}): CategoryDef => ({
  slug, name: slug, description: "", kind: "category", parent: null, color: "#a88462", icon, order, keywords: [], showOnDashboard: true, suggest: true, ...rest,
});

const input = { name: "Garden", description: "", kind: "category", parent: null, color: "#65a30d", keywords: [], showOnDashboard: true, suggest: true } as const;

// A repo over a temporary folder holding `list`, or nothing.
async function setup(t: TestContext, list?: CategoryDef[]) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "overplanner-test-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, "categories.json");
  if (list) await fs.writeFile(file, JSON.stringify(list));
  const repo = new CategoryRepo(dir, seed);
  await repo.load();
  const icons = async () => Object.fromEntries((JSON.parse(await fs.readFile(file, "utf8")) as CategoryDef[]).map((c) => [c.slug, c.icon]));
  return { dir, file, repo, icons };
}

test("fills blank icons once, keeping a copy of the file as it was", async (t) => {
  const { dir, file, repo, icons } = await setup(t, [
    category("coffee", "", 1),
    category("chosen", "star", 2),
    category("unknown", "no-such-icon", 3),
    category("zzz", "", 4, { kind: "list" }),
  ]);
  const before = await fs.readFile(file, "utf8");

  assert.deepEqual(await repo.fillBlankIcons(NOW), { filled: 2, copy: COPY });
  assert.deepEqual(await icons(), { coffee: "coffee", chosen: "star", unknown: "no-such-icon", zzz: "list" });
  assert.equal(repo.get("coffee")?.icon, "coffee");
  assert.equal(await fs.readFile(path.join(dir, COPY), "utf8"), before);

  assert.equal(await repo.fillBlankIcons(new Date(2026, 11, 30)), null);
  assert.deepEqual((await fs.readdir(dir)).sort(), [COPY, "categories.json"].sort());
});

test("fills nothing when the copy can't be made", async (t) => {
  const { dir, repo, icons } = await setup(t, [category("coffee", "", 1)]);
  await fs.writeFile(path.join(dir, COPY), "an earlier copy");
  await assert.rejects(repo.fillBlankIcons(NOW));
  assert.deepEqual(await icons(), { coffee: "" });
  assert.equal(repo.get("coffee")?.icon, "");
  assert.equal(await fs.readFile(path.join(dir, COPY), "utf8"), "an earlier copy");
});

test("a new install has nothing to fill", async (t) => {
  const { dir, repo } = await setup(t);
  assert.equal(await repo.fillBlankIcons(NOW), null);
  assert.deepEqual(await fs.readdir(dir), ["categories.json"]);
});

test("a new category keeps its icon, or gets a suggestion", async (t) => {
  const { repo, icons } = await setup(t, []);
  await repo.create(CreateCategorySchema.parse(input));
  await repo.create(CreateCategorySchema.parse({ ...input, name: "Herbs", icon: "leaf" }));
  assert.deepEqual(await icons(), { garden: "sprout", herbs: "leaf" });
});

test("updating changes the icon only when asked, even over an unknown one", async (t) => {
  const { repo, icons } = await setup(t, [category("one", "no-such-icon", 1)]);
  await repo.update("one", UpdateCategorySchema.parse({ name: "Coffee" }));
  assert.deepEqual(await icons(), { one: "no-such-icon" });
  await repo.update("one", UpdateCategorySchema.parse({ icon: "star" }));
  assert.deepEqual(await icons(), { one: "star" });
});

test("the API's schemas only accept icons in the set", () => {
  for (const icon of ["no-such-icon", "", "Dumbbell", null, "toString"]) {
    assert.ok(!UpdateCategorySchema.safeParse({ icon }).success, String(icon));
    assert.ok(!CreateCategorySchema.safeParse({ ...input, icon }).success, String(icon));
  }
});
