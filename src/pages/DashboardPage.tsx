import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { isNote, isTask } from "../../shared/types";
import { AgendaLayout } from "../components/dashboard/AgendaLayout";
import { CompactLayout } from "../components/dashboard/CompactLayout";
import { GridLayout } from "../components/dashboard/GridLayout";
import { SlimHeader } from "../components/dashboard/SlimHeader";
import { ReviewView } from "../components/LazyPages";
import type { CategoryCard } from "../components/dashboard/types";
import { inSavedOrder } from "../lib/agenda";
import { inCategories, useStore, withDescendants } from "../store/useStore";

export function DashboardPage() {
  const [params] = useSearchParams();
  return params.get("view") === "review" ? <ReviewView /> : <Dashboard />;
}

// Owns what the layouts share and shows the one picked in Settings.
function Dashboard() {
  const categories = useStore((s) => s.categories);
  const items = useStore((s) => s.items);
  const layout = useStore((s) => s.settings.ui.dashboardLayout);
  const savedOrder = useStore((s) => s.settings.ui.dashboardOrder);
  const setDashboardOrder = useStore((s) => s.setDashboardOrder);

  const openTasks = useMemo(() => items.filter(isTask).filter((it) => it.status === "open"), [items]);

  // Top-level categories in your saved order: those shown on the Dashboard,
  // and those hidden from it.
  const [onDashboard, hidden] = useMemo(() => {
    const top = categories.filter((c) => c.parent === null);
    return [inSavedOrder(top.filter((c) => c.showOnDashboard), savedOrder), top.filter((c) => !c.showOnDashboard)];
  }, [categories, savedOrder]);

  // One card per category on the Dashboard; each also holds its
  // subcategories' open tasks. Notes show only as a count.
  const orderedCards = useMemo<CategoryCard[]>(() => {
    const activeNotes = items.filter((it) => isNote(it) && it.status === "active");
    return onDashboard.map((c) => {
      const family = withDescendants(categories, c.slug);
      return {
        category: c,
        items: inCategories(openTasks, family).sort((a, b) => Number(b.pinned) - Number(a.pinned)),
        noteCount: inCategories(activeNotes, family).length,
      };
    });
  }, [categories, items, openTasks, onDashboard]);

  // With the toggle on, cards show only pinned tasks and empty cards are hidden.
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const togglePinned = () => setPinnedOnly((on) => !on);
  const shownCards = useMemo(
    () =>
      pinnedOnly
        ? orderedCards
            .map((c) => ({ ...c, items: c.items.filter((it) => it.pinned), noteCount: 0 }))
            .filter((c) => c.items.length > 0)
        : orderedCards,
    [orderedCards, pinnedOnly],
  );

  // Hidden cards keep their places: the reordered cards only swap among the shown slots.
  const reorderShown = (ids: string[]) => {
    const next = [...ids];
    const shown = new Set(ids);
    setDashboardOrder(orderedCards.map((c) => (shown.has(c.category.slug) ? next.shift()! : c.category.slug)));
  };

  const orderedCategories = useMemo(() => [...onDashboard, ...hidden], [onDashboard, hidden]);

  if (layout === "agenda") {
    return (
      <>
        <SlimHeader />
        <AgendaLayout tasks={openTasks} categories={categories} orderedCategories={orderedCategories} />
      </>
    );
  }

  if (layout === "compact") {
    return (
      <>
        <SlimHeader />
        <CompactLayout cards={shownCards} onReorder={reorderShown} pinnedOnly={pinnedOnly} onTogglePinned={togglePinned} />
      </>
    );
  }

  return (
    <GridLayout
      cards={shownCards}
      onReorder={reorderShown}
      pinnedOnly={pinnedOnly}
      onTogglePinned={togglePinned}
    />
  );
}
