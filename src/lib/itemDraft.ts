import { isNote, type ChecklistEntry, type Item, type UpdateItemInput } from "../../shared/types";

// What the editor edits. `text` is a task's notes or a note's Markdown body,
// so switching between Task and Note keeps what was typed.
export type Draft = {
  kind: "task" | "list-item" | "note";
  title: string;
  text: string;
  dueDate: string;
  categories: string[];
  tags: string;
  checklist: ChecklistEntry[];
  pinned: boolean;
};

export function draftOf(item: Item): Draft {
  return {
    kind: item.kind,
    title: item.title,
    text: isNote(item) ? item.body : item.notes,
    dueDate: isNote(item) ? "" : (item.dueDate ?? ""),
    categories: item.categories,
    tags: item.tags.join(", "),
    checklist: item.checklist,
    pinned: item.pinned,
  };
}

const parseTags = (s: string) => [...new Set(s.split(",").map((t) => t.trim()).filter(Boolean))];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// The PATCH for what changed since `item`. Changing kind sends the text under
// the new kind's field; the server converts the rest.
export function patchFor(item: Item, d: Draft): UpdateItemInput {
  const before = draftOf(item);
  const patch: UpdateItemInput = {};
  const toNote = d.kind === "note";
  const kindChanged = d.kind !== item.kind;
  if (kindChanged) patch.kind = d.kind;
  if (d.title.trim() !== before.title) patch.title = d.title.trim();
  if (kindChanged || d.text !== before.text) {
    if (toNote) patch.body = d.text;
    else patch.notes = d.text;
  }
  if (!toNote && (kindChanged || d.dueDate !== before.dueDate)) patch.dueDate = d.dueDate || null;
  if (!same(d.categories, before.categories)) patch.categories = d.categories;
  if (!same(parseTags(d.tags), item.tags)) patch.tags = parseTags(d.tags);
  if (!same(d.checklist, before.checklist)) patch.checklist = d.checklist.filter((e) => e.text.trim());
  if (d.pinned !== before.pinned) patch.pinned = d.pinned;
  return patch;
}
