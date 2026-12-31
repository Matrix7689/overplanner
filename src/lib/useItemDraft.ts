import { useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import type { Item } from "../../shared/types";
import { useStore } from "../store/useStore";
import { draftOf, patchFor, type Draft } from "./itemDraft";

type Held = { opened: Item; draft: Draft };

// Kept outside the editors, so turning a phone moves it from one to the other.
const useHeld = create<{ held: Held | null }>(() => ({ held: null }));

// The edits to an open item. `since` is what they're compared with: the newest
// version, or the item as it was when opened, which leaves fields alone that
// only changed on another device.
export function useItemDraft(item: Item, since: "newest" | "opened") {
  const [first] = useState<Held>(() => ({ opened: item, draft: draftOf(item) }));
  const held = useHeld((s) => s.held);
  const { opened, draft } = held?.opened.id === item.id ? held : first;

  useEffect(() => {
    if (useHeld.getState().held?.opened.id !== item.id) useHeld.setState({ held: first });
    return () => {
      if (useStore.getState().editingId !== item.id) useHeld.setState({ held: null });
    };
  }, [item.id, first]);

  const base = since === "opened" ? opened : item;
  const patch = useMemo(() => patchFor(base, draft), [base, draft]);
  return {
    draft,
    patch,
    dirty: Object.keys(patch).length > 0,
    // A task needs a title.
    valid: draft.kind === "note" || draft.title.trim() !== "",
    set: (p: Partial<Draft>) =>
      useHeld.setState((s) => {
        const current = s.held ?? first;
        return { held: { ...current, draft: { ...current.draft, ...p } } };
      }),
  };
}
