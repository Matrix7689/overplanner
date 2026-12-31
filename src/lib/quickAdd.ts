import type { CreateItemInput, Item, UpdateItemInput } from "../../shared/types";

// Quick Add's rules, shared by the wide form and the phone's Add sheet. Pure.

export type AddMode = "task" | "note";

const LONG_TEXT = 140;
const SINGLE_LINE_TITLE = 100;

// Note is suggested for text that reads like a note: several lines, long, or
// a link. The user's own choice always wins.
export function looksLikeNote(text: string): boolean {
  return text.includes("\n") || text.length > LONG_TEXT || /https?:\/\//.test(text);
}

// Splits note text into a title and a Markdown body: the first line is the
// title when there are several lines; one short line is just a title; one
// long line is just a body.
export function splitNote(text: string): { title: string; body: string } {
  const [first, ...rest] = text.split("\n");
  if (rest.length > 0) return { title: first.trim(), body: rest.join("\n").trim() };
  return text.length <= SINGLE_LINE_TITLE ? { title: text, body: "" } : { title: "", body: text };
}

type Parts = {
  text: string; // trimmed
  mode: AddMode;
  dueDate: string; // "" for none
  categories: string[];
  taskKind: "task" | "list-item";
  classification?: CreateItemInput["classification"];
  id?: string;
};

export function buildInput({ text, mode, dueDate, categories, taskKind, classification, id }: Parts): CreateItemInput {
  const shared = { categories, classification, ...(id && { id }) };
  if (mode === "note") return { kind: "note", ...splitNote(text), ...shared };
  const [first, ...rest] = text.split("\n");
  return { kind: taskKind, title: first.trim(), notes: rest.join("\n").trim(), ...(dueDate && { dueDate }), ...shared };
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((s) => b.includes(s));

// A try that seemed to fail may have reached the PC. The next try, with the same
// id, then gets that first version back. This is what to change in it.
export function retryPatch(saved: Item, wanted: CreateItemInput): UpdateItemInput {
  const patch: UpdateItemInput = {};
  const kindChanged = wanted.kind !== saved.kind;
  if (kindChanged) patch.kind = wanted.kind;
  if ((wanted.title ?? "") !== saved.title) patch.title = wanted.title;
  if (wanted.kind === "note") {
    if (kindChanged || saved.kind !== "note" || wanted.body !== saved.body) patch.body = wanted.body;
  } else {
    const before = saved.kind === "note" ? null : saved;
    if (!before || wanted.notes !== before.notes) patch.notes = wanted.notes;
    if ((wanted.dueDate ?? null) !== (before?.dueDate ?? null)) patch.dueDate = wanted.dueDate ?? null;
  }
  if (!sameSet(wanted.categories ?? [], saved.categories)) {
    patch.categories = wanted.categories;
    // With its scores, so the server compares with what was suggested.
    if (wanted.classification) patch.classification = wanted.classification;
  }
  return patch;
}
