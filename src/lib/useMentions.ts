import { useId, useMemo, useRef, useState, type KeyboardEvent, type SyntheticEvent } from "react";
import type { CategoryDef } from "../../shared/types";
import { findMention, matchNames, withoutMention } from "./mentions";

type Options = {
  text: string;
  setText: (text: string) => void;
  categories: CategoryDef[]; // none: "@" is just text
  onPick: (slug: string) => void;
};

// "@" in a text area: which categories match what's typed after it, and the
// keys for choosing one.
export function useMentions({ text, setText, categories, onPick }: Options) {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [caret, setCaret] = useState<number | null>(null); // null: not in the field
  const [dismissed, setDismissed] = useState<number | null>(null); // closed with Escape, by where it starts
  const [chosen, setChosen] = useState(0);

  const found = caret === null ? null : findMention(text, caret);
  const start = found?.start ?? null;
  const query = found?.query ?? "";
  const matches = useMemo(
    () => (start === null || start === dismissed ? [] : matchNames(categories, query)),
    [categories, start, dismissed, query],
  );
  const open = matches.length > 0;
  const index = Math.min(chosen, Math.max(0, matches.length - 1));

  const pick = (i: number) => {
    if (!found || !matches[i]) return;
    setText(withoutMention(text, found));
    onPick(matches[i].slug);
    setCaret(found.start);
    requestAnimationFrame(() => {
      field.current?.focus({ preventScroll: true });
      field.current?.setSelectionRange(found.start, found.start);
    });
  };

  const moved = (e: SyntheticEvent<HTMLTextAreaElement>) => {
    const at = e.currentTarget.selectionStart === e.currentTarget.selectionEnd ? e.currentTarget.selectionStart : null;
    setCaret(at);
    // React also sends this for the Escape that just closed the list, so it has
    // to look at the newest value.
    const here = at === null ? null : (findMention(e.currentTarget.value, at)?.start ?? null);
    setDismissed((was) => (was === here ? was : null));
  };

  return {
    id,
    open,
    matches,
    index,
    setIndex: setChosen,
    pick,
    // The text without what's being typed, for suggestions.
    rest: open && found ? withoutMention(text, found) : text,
    // True when the key was for the list.
    onKeyDown: (e: KeyboardEvent): boolean => {
      if (!open || e.nativeEvent.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return false;
      const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      if (step) setChosen((index + step + matches.length) % matches.length);
      else if (e.key === "Enter" || e.key === "Tab") pick(index);
      else if (e.key === "Escape") setDismissed(start);
      else return false;
      e.preventDefault();
      e.stopPropagation();
      return true;
    },
    // For the text area itself.
    fieldProps: {
      onSelect: moved,
      onBlur: () => setCaret(null),
      "aria-autocomplete": "list" as const,
      "aria-controls": open ? id : undefined,
      "aria-activedescendant": open ? `${id}-${index}` : undefined,
    },
    field,
    onTyped: (e: SyntheticEvent<HTMLTextAreaElement>) => {
      setChosen(0);
      moved(e);
    },
  };
}

export type Mentions = ReturnType<typeof useMentions>;
