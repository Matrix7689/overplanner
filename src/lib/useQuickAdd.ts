import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import type { CategoryDef, CreateItemInput } from "../../shared/types";
import { useStore } from "../store/useStore";
import { newId } from "./id";
import { buildInput, looksLikeNote, retryPatch, type AddMode } from "./quickAdd";
import { toastError } from "./toasts";
import { isPhone, usePhone } from "./usePhone";
import { useMentions } from "./useMentions";
import { useSuggestions, type Overrides } from "./useSuggestions";

type AddDraft = {
  key: number; // a new one after each save, so a late answer can't clear newer text
  text: string;
  mode: AddMode | null; // null: decided by the text
  dueDate: string; // "" for none
  overrides: Overrides; // suggestions turned on or off by hand
  mentioned: boolean; // one was picked with "@": then only those chosen by hand count
  // Phones: the item's own id, from the first try until it's saved. Trying again
  // with it can't add the item twice.
  id: string | null;
};

const EMPTY = { text: "", mode: null, dueDate: "", overrides: {}, mentioned: false, id: null };

// Kept outside the components: closing the phone's sheet doesn't lose it, and
// turning a phone moves it to the other layout.
const useAddDraft = create<AddDraft>(() => ({ key: 0, ...EMPTY }));
const setDraft = useAddDraft.setState;
const clearDraft = () => setDraft((s) => ({ key: s.key + 1, ...EMPTY }));

const NONE: CategoryDef[] = [];

type Options = {
  // Fixed categories. When omitted, the text is classified and the user picks
  // from suggested chips.
  categories?: string[];
  taskKind?: "task" | "list-item";
  onAdded?: (title: string, categories: string[]) => void;
};

export function useQuickAdd({ categories, taskKind, onAdded }: Options) {
  const phone = usePhone();
  const addItem = useStore((s) => s.addItem);
  const updateItem = useStore((s) => s.updateItem);
  const allCategories = useStore((s) => s.categories);
  const { text, mode: chosenMode, dueDate, overrides, mentioned } = useAddDraft();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null); // phones only: others get a toast

  const trimmed = text.trim();
  const mode: AddMode = chosenMode ?? (looksLikeNote(trimmed) ? "note" : "task");
  const suggest = categories === undefined;
  // Other text is another item, so emptying the field forgets the id.
  const setText = (next: string) => setDraft(next.trim() ? { text: next } : { text: next, id: null });
  const mentions = useMentions({
    text,
    setText,
    categories: suggest ? allCategories : NONE,
    onPick: (slug) => setDraft((s) => ({ mentioned: true, overrides: { ...s.overrides, [slug]: true } })),
  });
  const suggestions = useSuggestions(suggest ? mentions.rest : "", {
    autoJev: true,
    held: { overrides, setOverrides: (next) => setDraft((s) => ({ overrides: next(s.overrides) })), onlyByHand: mentioned },
  });

  // On wide screens the text belongs to the page and goes when you leave it,
  // but not when the window became a phone's.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (!phone && !isPhone()) clearDraft();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async () => {
    if (!trimmed || saving) return;
    setSaving(true);
    setError(null);
    const { key, id: earlier } = useAddDraft.getState();
    const id = phone ? (earlier ?? newId()) : undefined;
    if (id) setDraft({ id });

    let chosen = categories ?? [];
    let classification: CreateItemInput["classification"];
    if (suggest) {
      // Never waits on JEV: saves with whatever suggestions are ready.
      ({ categories: chosen, classification } = await suggestions.resolve());
    }
    const lists = new Set(allCategories.filter((c) => c.kind === "list").map((c) => c.slug));
    const allLists = chosen.length > 0 && chosen.every((s) => lists.has(s));
    const input = buildInput({ text: trimmed, mode, dueDate, categories: chosen, taskKind: taskKind ?? (allLists ? "list-item" : "task"), classification, id });

    const onError = phone ? (message: string) => (mounted.current ? setError(message) : toastError(message)) : undefined;
    let item = await addItem(input, onError);
    if (item && earlier) {
      const patch = retryPatch(item, input);
      if (Object.keys(patch).length > 0) item = await updateItem(item.id, patch, onError);
    }
    setSaving(false);
    // On failure the text stays so nothing is lost.
    if (!item) return;
    if (useAddDraft.getState().key === key) {
      suggestions.reset();
      clearDraft();
    }
    onAdded?.(item.title || "note", item.categories);
  };

  return {
    text,
    trimmed,
    mode,
    dueDate,
    saving,
    error,
    suggestions: suggest ? suggestions : null,
    submit,
    setText,
    mentions,
    setMode: (next: AddMode) => setDraft({ mode: next }),
    // A date makes it a task, whatever is typed afterwards.
    setDueDate: (next: string) => setDraft(next ? { dueDate: next, mode: "task" } : { dueDate: "" }),
  };
}
