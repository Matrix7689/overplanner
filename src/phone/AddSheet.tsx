import { useState } from "react";
import type { CategoryDef } from "../../shared/types";
import { QuickAdd } from "../components/QuickAdd";
import { useStore } from "../store/useStore";
import { Sheet } from "./Sheet";

type Props = {
  category?: CategoryDef; // added to this one, with no suggestions
  // The text typed so far, kept by the caller: closing doesn't lose it.
  text: string;
  onText: (text: string) => void;
  onClose: () => void;
};

export function AddSheet({ category, text, onText, onClose }: Props) {
  const categories = useStore((s) => s.categories);
  const [added, setAdded] = useState<string | null>(null);

  const onAdded = (title: string, slugs: string[]) => {
    const names = slugs.map((slug) => categories.find((c) => c.slug === slug)?.name ?? slug);
    setAdded(`Added “${title}” to ${names.join(", ") || "the Inbox"}.`);
  };

  return (
    <Sheet title={category ? `Add to ${category.name}` : "Add"} onClose={onClose} focus="textarea">
      <QuickAdd
        initialText={text}
        onTextChange={onText}
        categories={category && [category.slug]}
        taskKind={category?.kind === "list" ? "list-item" : undefined}
        onAdded={onAdded}
      />
      <p role="status" className="mt-3 min-h-5 px-1 text-sm break-words text-caption">
        {added}
      </p>
    </Sheet>
  );
}
