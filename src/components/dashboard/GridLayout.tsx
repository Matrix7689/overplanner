import { Inbox, ListTodo, Pin, StickyNote, Target, Trophy } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { isTask, type CategoryDef, type Item } from "../../../shared/types";
import { inboxItems, useStore } from "../../store/useStore";
import { RollingNumber } from "../../ui/RollingNumber";
import { GlowCard } from "../../ui/GlowCard";
import { CategoryIcon } from "../CategoryIcon";
import { CategoryPie, percent, type CategoryCount } from "../CategoryPie";
import { ItemList } from "../ItemRow";
import { PageHeader } from "../PageHeader";
import { SortableCardGrid } from "../SortableCardGrid";
import { CurrentDate, CurrentTime } from "./Clock";
import { DashboardQuickAdd } from "./DashboardQuickAdd";
import { ReviewLink } from "../ReviewLink";
import { WeeklyGoal } from "../WeeklyGoal";
import { PinnedToggle } from "./PinnedToggle";
import { ResetOrder } from "./ResetOrder";
import type { CategoryCard } from "./types";

const LANE_LIMIT = 5;

type Props = {
  cards: CategoryCard[]; // already filtered when pinnedOnly is on
  onReorder: (slugs: string[]) => void;
  pinnedOnly: boolean;
  onTogglePinned: () => void;
};

// A chart and totals, then a draggable card per category.
export function GridLayout({ cards, onReorder, pinnedOnly, onTogglePinned }: Props) {
  const categories = useStore((s) => s.categories);
  const items = useStore((s) => s.items);
  const goal = useStore((s) => s.settings.ui.weeklyGoal !== null);
  const cardsBySlug = useMemo(() => new Map(cards.map((c) => [c.category.slug, c])), [cards]);

  const stats = useMemo(() => {
    const open = items.filter(isTask).filter((it) => it.status === "open");
    return {
      open: open.length,
      pinned: open.filter((it) => it.pinned).length,
      inbox: inboxItems(items).length,
    };
  }, [items]);

  const openByCategory = useMemo<CategoryCount[]>(() => {
    const open = items.filter(isTask).filter((it) => it.status === "open");
    return categories
      .map((c) => ({
        slug: c.slug,
        name: c.name,
        color: c.color,
        count: open.filter((it) => it.categories.includes(c.slug)).length,
      }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count);
  }, [categories, items]);
  const topCategory = openByCategory[0];

  return (
    <>
      <PageHeader eyebrow={<CurrentDate />} title={<CurrentTime />} actions={<ReviewLink />} />

      <section
        className={`mb-6 grid grid-cols-2 gap-3 lg:grid-rows-2 ${goal ? "lg:grid-cols-[minmax(0,1.5fr)_repeat(2,minmax(0,1fr))_minmax(0,0.85fr)]" : "lg:grid-cols-[minmax(0,1.5fr)_repeat(2,minmax(0,1fr))]"}`}
      >
        {openByCategory.length > 0 && <OpenTasksPie rows={openByCategory} />}
        <Stat to="/search?kind=task&status=open" icon={<ListTodo className="size-4" />} label="Open tasks" value={stats.open} />
        {goal && (
          <Link
            to="/results"
            className="card-shadow col-span-2 flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-line bg-card px-3 py-3 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-accent/50 sm:px-4 lg:col-span-1 lg:col-start-4 lg:row-span-2 lg:row-start-1"
          >
            <span className="flex items-center gap-1.5 text-xs font-medium text-caption">
              <Target className="hidden size-4 shrink-0 sm:inline" />
              Weekly goal
            </span>
            <WeeklyGoal size="md" />
          </Link>
        )}
        <Stat
          to={topCategory ? `/category/${topCategory.slug}` : "/search?kind=task&status=open"}
          icon={<Trophy className="size-4" />}
          label="Category with highest tasks"
          value={topCategory?.count ?? 0}
          detail={topCategory?.name ?? "None yet"}
        />
        <Stat icon={<Pin className="size-4" />} label="Number of pinned tasks" value={stats.pinned} />
        <Stat to="/inbox" icon={<Inbox className="size-4" />} label="In the Inbox" value={stats.inbox} />
      </section>

      <section className="mb-8">
        <DashboardQuickAdd />
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 px-1">
          <h2 className="text-sm font-semibold text-title">Categories</h2>
          <span className="hidden text-xs text-faint sm:inline">Drag cards to reorder</span>
          <div className="ml-auto flex items-center gap-2">
            <ResetOrder />
            <PinnedToggle on={pinnedOnly} onToggle={onTogglePinned} />
          </div>
        </div>
        {cards.length === 0 ? (
          <p className="px-1 py-4 text-sm text-faint">No pinned tasks.</p>
        ) : (
          <SortableCardGrid
            ids={cards.map((c) => c.category.slug)}
            onReorder={onReorder}
            renderCard={(slug, _dragged, dragging) => {
              const card = cardsBySlug.get(slug)!;
              return <Swimlane category={card.category} items={card.items} noteCount={card.noteCount} glow={!dragging} />;
            }}
          />
        )}
      </section>
    </>
  );
}

// Hover a slice to see its count; click one to open that category.
function OpenTasksPie({ rows }: { rows: CategoryCount[] }) {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState<string | null>(null);
  const active = rows.find((r) => r.slug === hovered);
  const sum = rows.reduce((n, r) => n + r.count, 0);

  return (
    <div className="card-shadow col-span-2 flex min-w-0 items-center gap-4 rounded-2xl border border-line bg-card p-3 lg:col-span-1 lg:row-span-2">
      <div className="w-40 shrink-0 lg:w-48">
        <CategoryPie
          rows={rows}
          activeSlug={hovered}
          onHover={setHovered}
          onSelect={(slug) => navigate(`/category/${slug}`)}
        />
      </div>
      <div className="min-w-0 flex-1 text-xs text-caption" aria-live="polite">
        {active ? (
          <>
            <p className="truncate text-sm font-semibold text-title">{active.name}</p>
            <p className="tabular-nums">
              {active.count} open ({percent(active.count, sum)})
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold leading-tight text-title">Open tasks by category</p>
            <p className="mt-0.5 leading-tight">Hover a slice, click to open</p>
          </>
        )}
      </div>
      <ul className="sr-only">
        {rows.map((r) => (
          <li key={r.slug}>
            {r.name}: {r.count}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stat({ to, icon, label, value, detail }: { to?: string; icon: ReactNode; label: string; value: number; detail?: string }) {
  const card = "card-shadow group flex min-w-0 flex-col justify-between gap-1 rounded-2xl border border-line bg-card px-3 py-3 sm:px-4";
  const content = (
    <>
      <span className="flex items-center gap-1.5 text-xs font-medium text-caption">
        <span className="hidden shrink-0 sm:inline">{icon}</span>
        <span className="min-w-0 leading-tight">{label}</span>
      </span>
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
        <span className="text-2xl font-bold tracking-tight text-title">
          <RollingNumber value={value} />
        </span>
        {detail && <span className="max-w-full truncate text-sm font-semibold text-body" title={detail}>{detail}</span>}
      </span>
    </>
  );
  return to ? (
    <Link to={to} className={`${card} transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-accent/50`}>
      {content}
    </Link>
  ) : (
    <div className={card}>{content}</div>
  );
}

type SwimlaneProps = { category: CategoryDef; items: Item[]; noteCount: number; glow: boolean };

function Swimlane({ category, items, noteCount, glow }: SwimlaneProps) {
  const shown = items.slice(0, LANE_LIMIT);
  const more = items.length - shown.length;

  return (
    <GlowCard
      color={category.color}
      disabled={!glow}
      className="card-shadow flex flex-col overflow-hidden rounded-2xl border border-line bg-card transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-accent/50"
    >
      {/* draggable={false}: links would otherwise start the browser's own
          link drag instead of moving the card. The wash of the category's
          colour is where a background photo can go later. */}
      <Link
        to={`/category/${category.slug}`}
        draggable={false}
        className="flex items-center gap-2.5 px-4 py-3.5"
        style={{ backgroundImage: `linear-gradient(115deg, ${category.color}24, transparent 72%)` }}
      >
        <CategoryIcon category={category} size="md" />
        <span className="flex-1 truncate text-sm font-semibold text-title">{category.name}</span>
        {items.length > 0 && (
          <span className="rounded-full bg-soft px-2 py-0.5 text-[11px] font-semibold text-body tabular-nums">{items.length}</span>
        )}
      </Link>
      <div className="flex-1 px-4 pb-1.5">
        {shown.length === 0 ? (
          <p className="py-2 text-sm text-faint">Nothing open</p>
        ) : (
          <ItemList items={shown} hideCategory={category.slug} compact endDate="none" />
        )}
      </div>
      {(more > 0 || noteCount > 0) && (
        <div className="flex items-center gap-3 border-t border-line px-4 py-2 text-xs text-caption">
          {more > 0 && (
            <Link to={`/category/${category.slug}`} draggable={false} className="hover:text-title">
              +{more} more
            </Link>
          )}
          {noteCount > 0 && (
            <Link
              to={`/category/${category.slug}#notes`}
              draggable={false}
              className="ml-auto inline-flex items-center gap-1 rounded-full bg-soft px-2 py-0.5 font-medium text-body hover:text-title"
            >
              <StickyNote className="size-3" />
              {noteCount} note{noteCount === 1 ? "" : "s"}
            </Link>
          )}
        </div>
      )}
    </GlowCard>
  );
}

