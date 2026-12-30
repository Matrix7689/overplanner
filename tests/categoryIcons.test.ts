import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { ICON_NAMES, fallbackIcon, iconLabel, isIconName, searchIcons, suggestIcon } from "../shared/categoryIcons";
import type { CategoryDef } from "../shared/types";

const defaults: CategoryDef[] = JSON.parse(readFileSync(path.join(import.meta.dirname, "..", "defaults", "categories.json"), "utf8"));
const named = (name: string, keywords: string[] = [], kind: CategoryDef["kind"] = "category") => suggestIcon({ name, kind, keywords });

test("the set has 145 different icons", () => {
  assert.equal(ICON_NAMES.length, 145);
  assert.equal(new Set(ICON_NAMES).size, 145);
  assert.ok(isIconName("dumbbell"));
  assert.ok(!isIconName(""));
  assert.ok(!isIconName("toString"));
});

test("every default category has its suggested icon", () => {
  assert.equal(defaults.length, 21);
  for (const c of defaults) assert.equal(c.icon, suggestIcon(c), c.slug);
});

test("the slug wins over the words in the name", () => {
  assert.equal(suggestIcon({ slug: "shopping-list", name: "Shopping List", kind: "list", keywords: [] }), "shopping-cart");
  assert.equal(named("Shopping things"), "shopping-bag");
});

test("words in the name pick the icon, the first one winning", () => {
  assert.equal(named("Morning Coffee"), "coffee");
  assert.equal(named("Weekend trip"), "map");
  assert.equal(named("Garden"), "sprout");
  assert.equal(named("Side Project"), "rocket");
  assert.equal(named("Coffee trip"), "coffee");
  assert.equal(named("Trip for coffee"), "map");
});

test("case, accents, symbols and plurals don't matter", () => {
  assert.equal(named("CAFÉS"), "coffee");
  assert.equal(named("Movies & Shows"), "film");
  assert.equal(named("Fun activities"), "map-pin");
  assert.equal(named("Watches"), "tv");
});

test("only whole words count", () => {
  assert.equal(named("Carpet"), "tag");
  assert.equal(named("Teapot"), "tag");
});

test("keywords need two matches for the same icon", () => {
  assert.equal(named("Zzz", ["gym"]), "tag");
  assert.equal(named("Zzz", ["gym", "fitness class"]), "dumbbell");
  assert.equal(named("Zzz", ["gym", "guitar", "concert", "playlist", "exercise", "song"]), "music");
});

test("nothing fitting gives the fallback for its kind", () => {
  assert.equal(named("Zzz"), "tag");
  assert.equal(named("Zzz", [], "list"), "list");
  assert.equal(named("", [], "category"), "tag");
  assert.equal(named("日本語"), "tag");
  assert.equal(fallbackIcon("list"), "list");
});

test("search looks at names, words and groups", () => {
  const names = (q: string) => searchIcons(q).flatMap((g) => g.icons);
  assert.equal(names("").length, 145);
  assert.ok(names("gym").includes("dumbbell"));
  assert.ok(names("  DUMB ").includes("dumbbell"));
  assert.ok(names("shopping").includes("shopping-cart"));
  assert.ok(names("travel").includes("compass"));
  assert.deepEqual(searchIcons("qqqq"), []);
});

test("icons have readable names", () => {
  assert.equal(iconLabel("heart-handshake"), "Heart handshake");
  assert.equal(iconLabel("disc-3"), "Disc");
  assert.equal(iconLabel("tv"), "TV");
});
