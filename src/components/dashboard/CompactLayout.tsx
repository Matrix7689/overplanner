import { ChevronRight, StickyNote } from "lucide-react";
import { useId, useMemo } from "react";
import { Link } from "react-router";
import { compareNext } from "../../lib/agenda";
import { isOverdue } from "../../lib/dates";
import { useStore } from "../../store/useStore";
import { ItemList } from "../ItemRow";
import { SortableCardGrid } from "../SortableCardGrid";
import { PinnedToggle } from "./PinnedToggle";
import type { CategoryCard } from "./types";

type Props = {
  cards: CategoryCard[]; // already filtered when pinnedOnly is on
  onReorder: (slugs: string[]) => void;
  pinnedOnly: boolean;
  onTogglePinned: () => void;
};

// One expandable, draggable row per category; the order is shared with the
// Grid. Two columns on wide screens, each its own stack, so expanding a row
// never moves the other column.
export function CompactLayout({ cards, onReorder, pinnedOnly, onTogglePinned }: Props) {
  const expanded = useStore((s) => s.settings.ui.dashboardExpanded);
  const savedOrder = useStore((s) => s.settings.ui.dashboardOrder);
  const setDashboardOrder = useStore((s) => s.setDashboardOrder);
  const updateSettings = useStore((s) => s.updateSettings);
  const setExpanded = (slugs: string[]) => updateSettings({ ui: { dashboardExpanded: slugs } });

  const toggle = (slug: string) =>
    setExpanded(expanded.includes(slug) ? expanded.filter((s) => s !== slug) : [...expanded, slug]);

  // Acts on the rows on screen; ones hidden by Pinned Tasks keep their state.
  const shown = cards.map((c) => c.category.slug);
  const allOpen = shown.length > 0 && shown.every((slug) => expanded.includes(slug));
  const toggleAll = () => {
    const others = expanded.filter((slug) => !shown.includes(slug));
    setExpanded(allOpen ? others : [...others, ...shown]);
  };

  const cardsBySlug = useMemo(() => new Map(cards.map((c) => [c.category.slug, c])), [cards]);

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 px-1">
        <h2 className="text-sm font-semibold text-title">Categories</h2>
        <span className="hidden text-xs text-faint sm:inline">Drag rows to reorder</span>
        <div className="ml-auto flex items-center gap-2 whitespace-nowrap sm:gap-3">
          {savedOrder.length > 0 && (
            <button
              type="button"
              onClick={() => setDashboardOrder([])}
              className="rounded text-xs text-caption underline hover:text-title focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Reset order
            </button>
          )}
          {cards.length > 0 && (
            <button
              type="button"
              onClick={toggleAll}
              className="rounded text-xs text-caption underline hover:text-title focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {allOpen ? "Collapse all" : "Expand all"}
            </button>
          )}
          <PinnedToggle on={pinnedOnly} onToggle={onTogglePinned} />
        </div>
      </div>
      {cards.length === 0 ? (
        <p className="px-1 py-4 text-sm text-faint">{pinnedOnly ? "No pinned tasks." : "No categories on the Dashboard."}</p>
      ) : (
        <SortableCardGrid
          variant="rows"
          ids={shown}
          onReorder={onReorder}
          renderCard={(slug, dragged) => (
            // An open row folds up while it's dragged.
            <CategoryRow card={cardsBySlug.get(slug)!} open={!dragged && expanded.includes(slug)} onToggle={() => toggle(slug)} />
          )}
        />
      )}
    </section>
  );
}

function CategoryRow({ card, open, onToggle }: { card: CategoryCard; open: boolean; onToggle: () => void }) {
  const { category, noteCount } = card;
  const panelId = useId();
  const items = useMemo(() => [...card.items].sort(compareNext), [card.items]);
  const overdue = items.filter((it) => it.dueDate !== null && isOverdue(it.dueDate)).length;

  return (
    <div className="card-shadow min-w-0 rounded-xl border border-line bg-surface">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={onToggle}
          className="flex h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm transition-colors hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
        >
          <ChevronRight className={`size-4 shrink-0 text-caption transition-transform ${open ? "rotate-90" : ""}`} aria-hidden />
          <span className="cat-dot size-2.5 shrink-0 rounded-full" style={{ backgroundColor: category.color }} aria-hidden />
          <span className="min-w-0 truncate font-semibold text-title">{category.name}</span>
          <span className="min-w-0 flex-1 truncate text-xs text-caption">{items[0]?.title ?? "Nothing open"}</span>
          {overdue > 0 && <span className="shrink-0 text-xs font-medium text-danger tabular-nums">{overdue} overdue</span>}
          <span className="shrink-0 rounded-full bg-soft px-2 py-0.5 text-[11px] font-semibold text-body tabular-nums">
            {items.length}
            <span className="sr-only"> open</span>
          </span>
        </button>
      </h3>
      {open && (
        // Only the row itself drags, not its tasks.
        <div
          id={panelId}
          className="cursor-auto border-t border-line"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
        >
          {items.length > 0 && (
            <div className="px-4 py-1.5">
              <ItemList items={items} compact endDate="due" />
            </div>
          )}
          <div
            className={`flex items-center gap-3 px-4 py-2 text-xs text-caption ${items.length > 0 ? "border-t border-line" : ""}`}
          >
            <Link to={`/category/${category.slug}`} className="min-w-0 truncate hover:text-title">
              Open {category.name}
            </Link>
            {noteCount > 0 && (
              <Link
                to={`/category/${category.slug}#notes`}
                className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-soft px-2 py-0.5 font-medium text-body hover:text-title"
              >
                <StickyNote className="size-3" />
                {noteCount} note{noteCount === 1 ? "" : "s"}
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
