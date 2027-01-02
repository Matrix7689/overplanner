import Fuse from "fuse.js";
import { isNote, type CategoryDef, type Item } from "../../shared/types";
import { formatDueLabel } from "./dates";

// Matching for "search everything" outside tasks and notes, which the server
// searches: categories, settings and pages. Used by TopSearch and the phone's Browse.

export type Destination = { title: string; subtitle: string; keywords: string[]; to: string };

// Settings sections link to their anchors on the Settings page.
export const SETTINGS: Destination[] = [
  { title: "Appearance", subtitle: "Theme and Dashboard layout", keywords: ["dark mode", "light mode", "theme", "dashboard layout", "agenda", "compact", "grid"], to: "/settings#appearance" },
  { title: "Font", subtitle: "Change the app's font", keywords: ["typeface", "text", "serif", "monospace"], to: "/settings#font" },
  { title: "Categories", subtitle: "Edit or delete categories", keywords: ["rename", "category color", "keywords", "lists", "subcategory"], to: "/settings#categories" },
  { title: "Theme colors", subtitle: "Your own HEX colors, with previews", keywords: ["palette", "hex", "color", "colour", "custom theme", "preview"], to: "/settings#theme-colors" },
  { title: "Classification thresholds", subtitle: "When suggestion chips are pre-selected or shown as Maybe", keywords: ["chips", "threshold", "maybe", "auto-select", "suggestions"], to: "/settings#classification-thresholds" },
  { title: "Goals", subtitle: "Weekly goal, and the burst for completed tasks", keywords: ["weekly goal", "target", "celebrate", "burst", "animation"], to: "/settings#goals" },
  { title: "Backup", subtitle: "Google Drive folder, backups to keep, back up now", keywords: ["drive", "google drive", "restore", "force backup", "snapshot"], to: "/settings#backup" },
  { title: "JEV", subtitle: "Classifier connection, last call, test", keywords: ["typesafe", "api key", "classifier", "ai"], to: "/settings#jev" },
  { title: "Integrations", subtitle: "Web Share Target, Keep and WhatsApp imports", keywords: ["share", "keep", "whatsapp", "import"], to: "/settings#integrations" },
  { title: "Categories list", subtitle: "Every category with its description and keywords", keywords: ["keywords", "descriptions", "categories.json"], to: "/settings#categories" },
];

export const PAGES: Destination[] = [
  { title: "Dashboard", subtitle: "Category cards and Quick Add", keywords: ["home"], to: "/" },
  { title: "Inbox", subtitle: "Items without a category", keywords: ["uncategorized", "captures"], to: "/inbox" },
  { title: "Calendar", subtitle: "Tasks by due date", keywords: ["due", "agenda", "schedule"], to: "/calendar" },
  { title: "Results", subtitle: "Completed tasks and progress", keywords: ["progress", "stats", "done", "streak", "goal"], to: "/results" },
  { title: "Review old tasks", subtitle: "Open tasks untouched for 30 days, one at a time", keywords: ["weekly review", "stale", "clean up"], to: "/?view=review" },
  { title: "Dev", subtitle: "Scratchpad and code notes", keywords: ["scratchpad", "code"], to: "/dev" },
  { title: "Settings", subtitle: "All settings", keywords: ["preferences", "options"], to: "/settings" },
  { title: "Advanced search", subtitle: "Search with filters", keywords: ["filter", "find"], to: "/search" },
];

// The phone has no Dashboard layouts, and other names for some pages.
export const PHONE_SETTINGS: Destination[] = SETTINGS.map((s) =>
  s.title === "Appearance" ? { ...s, subtitle: "Light, dark or system", keywords: ["dark mode", "light mode", "theme"] } : s,
);

export const PHONE_PAGES: Destination[] = [
  { title: "Home", subtitle: "Your categories and what's next", keywords: ["dashboard"], to: "/" },
  { title: "Agenda", subtitle: "Tasks by due date", keywords: ["due", "calendar", "schedule"], to: "/calendar" },
  ...PAGES.filter((p) => !["/", "/calendar", "/search"].includes(p.to)),
];

// Stricter than the item search: these lists are short labels, where loose
// matching mostly adds noise. One typo still matches ("portflio").
const fuseOptions = { threshold: 0.2, ignoreLocation: true };

export const categoryFuse = (categories: CategoryDef[]) =>
  new Fuse(categories, {
    ...fuseOptions,
    // Not descriptions: they name other categories ("Career and job
    // applications go in Career"), which would make those match too.
    keys: [
      { name: "name", weight: 3 },
      { name: "keywords", weight: 1 },
    ],
  });

export const destinationFuse = (list: Destination[]) => new Fuse(list, { ...fuseOptions, keys: ["title", "keywords"] });

export function categorySubtitle(c: CategoryDef, bySlug: Map<string, CategoryDef>): string {
  return c.parent ? `in ${bySlug.get(c.parent)?.name ?? c.parent}` : c.kind === "list" ? "List" : "Category";
}

export function itemSubtitle(item: Item, categories: Map<string, CategoryDef>): string {
  const parts = item.categories.map((s) => categories.get(s)?.name ?? s);
  if (parts.length === 0) parts.push("Inbox");
  if (item.status === "done") parts.push("Done");
  if (item.status === "archived") parts.push("Archived");
  if (!isNote(item) && item.dueDate) parts.push(`Due ${formatDueLabel(item.dueDate)}`);
  return parts.join(" · ");
}
