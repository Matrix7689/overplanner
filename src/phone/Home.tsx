import { ChevronDown, ChevronRight, Inbox, Search, Settings } from "lucide-react";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { CategoryDef } from "../../shared/types";
import { CategoryIcon } from "../components/CategoryIcon";
import { ItemList } from "../components/ItemRow";
import { isOverdue, toLocalISODate } from "../lib/dates";
import { filterCounts, HOME_FILTERS, homeRows, type HomeFilter, type HomeRow } from "../lib/phoneHome";
import { useNow } from "../lib/useNow";
import { useStore } from "../store/useStore";

const LABELS: Record<HomeFilter, string> = { overdue: "Overdue", today: "Today", pinned: "Pinned" };
const NOTHING: Record<HomeFilter, string> = { overdue: "Nothing overdue", today: "Nothing due today", pinned: "Nothing pinned" };
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

// Which category is open belongs to this phone, not to the shared settings, and
// is forgotten when the app is started again.
const OPEN_KEY = "overplanner-phone-open";
const readOpen = () => {
  try {
    return sessionStorage.getItem(OPEN_KEY);
  } catch {
    return null;
  }
};
const writeOpen = (key: string | null) => {
  try {
    if (key) sessionStorage.setItem(OPEN_KEY, key);
    else sessionStorage.removeItem(OPEN_KEY);
  } catch {
    // Storage can be blocked; it's still open until you leave the page.
  }
};

export function Home({ onAdd }: { onAdd: (category?: CategoryDef) => void }) {
  const categories = useStore((s) => s.categories);
  const items = useStore((s) => s.items);
  const savedOrder = useStore((s) => s.settings.ui.dashboardOrder);
  const today = toLocalISODate(useNow());

  const [params, setParams] = useSearchParams();
  const show = params.get("show");
  const filter = HOME_FILTERS.find((f) => f === show) ?? null;

  const counts = useMemo(() => filterCounts(items, today), [items, today]);
  const rows = useMemo(() => homeRows(categories, items, savedOrder, filter, today), [categories, items, savedOrder, filter, today]);

  const [open, setOpen] = useState(readOpen);
  const [folded, setFolded] = useState<string[]>([]); // while a filter is on, where every row starts open
  const isOpen = (key: string) => (filter ? !folded.includes(key) : open === key);

  // Closing the row above would move the one you tapped, so the page scrolls by
  // the same amount.
  const tapped = useRef<{ el: HTMLElement; top: number } | null>(null);
  useLayoutEffect(() => {
    if (!tapped.current) return;
    const { el, top } = tapped.current;
    tapped.current = null;
    const scroller = el.closest("main");
    if (scroller) scroller.scrollTop += el.getBoundingClientRect().top - top;
  });

  const toggle = (key: string, el: HTMLElement) => {
    tapped.current = { el, top: el.getBoundingClientRect().top };
    if (filter) {
      setFolded((f) => (f.includes(key) ? f.filter((k) => k !== key) : [...f, key]));
      return;
    }
    const next = open === key ? null : key;
    writeOpen(next);
    setOpen(next);
  };

  const pick = (f: HomeFilter) => {
    setFolded([]);
    setParams(f === filter ? {} : { show: f }, { replace: true });
  };

  return (
    // The browser's own scroll correction would add to the one above.
    <div className="[overflow-anchor:none]">
      <h1 className="sr-only">Home</h1>

      <div className="flex gap-2">
        <Link
          to="/search"
          state={{ focus: true }}
          className={`card-shadow flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-line bg-card px-3.5 text-base text-caption ${FOCUS}`}
        >
          <Search className="size-5 shrink-0" aria-hidden />
          <span className="truncate">Search everything</span>
        </Link>
        <Link
          to="/settings"
          aria-label="Settings"
          className={`card-shadow flex size-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-card text-body ${FOCUS}`}
        >
          <Settings className="size-5" aria-hidden />
        </Link>
      </div>

      <div role="group" aria-label="Show only" className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2">
        {HOME_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => pick(f)}
            className={`card-shadow flex min-h-15 flex-col items-start justify-center rounded-2xl border px-3.5 py-1.5 text-left transition-colors ${FOCUS} ${
              filter === f ? "border-accent bg-[color-mix(in_srgb,var(--accent-color)_16%,var(--ui-bg))]" : "border-line bg-card"
            }`}
          >
            <span className={`text-xl leading-6 font-bold tabular-nums ${f === "overdue" && counts.overdue > 0 ? "text-danger" : "text-title"}`}>{counts[f]}</span>
            <span className="text-[0.8125rem] leading-4 text-caption">{LABELS[f]}</span>
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="py-12 text-center text-sm text-caption">
          {filter ? (
            NOTHING[filter]
          ) : (
            <>
              No categories on Home. Choose them in{" "}
              <Link to="/settings#categories" className="underline">
                Settings
              </Link>
              .
            </>
          )}
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map((row) => (
            <li key={row.key}>
              <Row row={row} open={isOpen(row.key)} onToggle={(el) => toggle(row.key, el)} onAdd={onAdd} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type RowProps = { row: HomeRow; open: boolean; onToggle: (el: HTMLElement) => void; onAdd: (category?: CategoryDef) => void };

function Row({ row: { category, tasks, noteCount }, open, onToggle, onAdd }: RowProps) {
  const panelId = useId();
  const late = tasks.filter((t) => t.dueDate !== null && isOverdue(t.dueDate)).length;
  const name = category?.name ?? "Inbox";
  const Chevron = open ? ChevronDown : ChevronRight;

  return (
    <section aria-label={name} className="card-shadow rounded-2xl border border-line bg-card">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={(e) => onToggle(e.currentTarget)}
          className={`flex min-h-16 w-full flex-wrap items-center justify-end gap-x-3 gap-y-1 rounded-2xl px-3 py-2 text-left ${FOCUS}`}
        >
          {category ? (
            <CategoryIcon category={category} size="lg" />
          ) : (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-soft text-caption" aria-hidden>
              <Inbox className="size-5.5" />
            </span>
          )}
          <span className="min-w-0 flex-1 basis-16">
            <span className="block truncate text-base leading-5 font-semibold text-title">{name}</span>
            {!open && <span className="mt-0.5 block truncate text-[0.8125rem] leading-4.5 text-caption">{tasks[0]?.title ?? "Nothing open"}</span>}
          </span>
          {late > 0 && <span className="shrink-0 text-[0.8125rem] font-medium text-danger tabular-nums">{late} late</span>}
          <span className="min-w-5 shrink-0 text-right text-sm font-semibold text-body tabular-nums">
            {tasks.length}
            <span className="sr-only"> open</span>
          </span>
          <Chevron className="size-4.5 shrink-0 text-caption" aria-hidden />
        </button>
      </h2>
      {open && (
        <div id={panelId} className="border-t border-line">
          {tasks.length > 0 && (
            <div className="px-3.5">
              <ItemList items={tasks} showCategories={false} hideCategory={category?.slug} showText={false} />
            </div>
          )}
          <div className={`flex flex-wrap items-center justify-between px-1.5 text-sm font-medium ${tasks.length > 0 ? "border-t border-line" : ""}`}>
            {category && (
              <button type="button" onClick={() => onAdd(category)} className={`min-h-11 rounded-xl px-2.5 text-left text-link ${FOCUS}`}>
                Add to {name}
              </button>
            )}
            <Link to={category ? `/category/${category.slug}` : "/inbox"} className={`ml-auto inline-flex min-h-11 items-center rounded-xl px-2.5 text-body ${FOCUS}`}>
              Open page{noteCount > 0 && ` · ${noteCount} note${noteCount === 1 ? "" : "s"}`}
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
