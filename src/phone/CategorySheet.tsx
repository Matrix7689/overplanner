import { Check } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { CategoryIcon } from "../components/CategoryIcon";
import { browseTiles, type BrowseTile } from "../lib/phoneHome";
import { useStore } from "../store/useStore";
import { Button } from "../ui/Button";
import { InlineError } from "./InlineError";
import { Sheet } from "./Sheet";

type Props = {
  title: string;
  selected: string[];
  suggested?: string[]; // listed first
  // The button's text for what's chosen, and whether choosing none is an answer.
  action: (chosen: string[]) => string;
  allowNone?: boolean;
  busy?: boolean;
  error?: string | null;
  onDone: (chosen: string[]) => void;
  onClose: () => void;
  children?: ReactNode; // above the list
};

const NO_ITEMS: never[] = [];

// Every category, several at once. Nothing changes until the button is tapped.
export function CategorySheet({ title, selected, suggested = [], action, allowNone, busy, error = null, onDone, onClose, children }: Props) {
  const categories = useStore((s) => s.categories);
  const savedOrder = useStore((s) => s.settings.ui.dashboardOrder);
  const [chosen, setChosen] = useState(selected);
  const tiles = useMemo(() => browseTiles(categories, NO_ITEMS, savedOrder), [categories, savedOrder]);
  const first = suggested.flatMap((slug) => tiles.filter((t) => t.category.slug === slug));

  const toggle = (slug: string) => setChosen((c) => (c.includes(slug) ? c.filter((s) => s !== slug) : [...c, slug]));

  const row = ({ category, parent }: BrowseTile, indent: boolean) => {
    const on = chosen.includes(category.slug);
    return (
      <li key={category.slug}>
        <button
          type="button"
          role="checkbox"
          aria-checked={on}
          onClick={() => toggle(category.slug)}
          className={`flex min-h-12 w-full items-center gap-3 rounded-xl py-1.5 pr-3 text-left text-base text-title active:bg-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${indent && parent ? "pl-8" : "pl-2"}`}
        >
          <CategoryIcon category={category} size="md" />
          <span className="min-w-0 flex-1 break-words">{category.name}</span>
          <span className={`flex size-6 shrink-0 items-center justify-center rounded-full border ${on ? "border-accent bg-accent text-on-action" : "border-faint"}`}>
            {on && <Check className="size-4" strokeWidth={3} aria-hidden />}
          </span>
        </button>
      </li>
    );
  };

  return (
    <Sheet
      title={title}
      onClose={onClose}
      footer={
        <>
          <InlineError className="mb-3">{error}</InlineError>
          <Button className="w-full max-md:h-12" disabled={busy || (!allowNone && chosen.length === 0)} onClick={() => onDone(chosen)}>
            {action(chosen)}
          </Button>
        </>
      }
    >
      {children}
      {first.length > 0 && (
        <>
          <h3 className="px-2 pt-1 text-xs font-medium text-caption">Suggested</h3>
          <ul>{first.map((t) => row(t, false))}</ul>
          <h3 className="mt-2 border-t border-line px-2 pt-3 text-xs font-medium text-caption">All categories</h3>
        </>
      )}
      <ul>{tiles.filter((t) => !first.includes(t)).map((t) => row(t, true))}</ul>
    </Sheet>
  );
}
