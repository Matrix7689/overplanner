import { ChevronRight, CloudUpload, Plus, Search, Settings, SlidersHorizontal, TrendingUp, X, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { isNote, type CategoryDef, type Item } from "../../shared/types";
import { CategoryEditor } from "../components/CategoryEditor";
import { CategoryIcon } from "../components/CategoryIcon";
import { ItemList } from "../components/ItemRow";
import { backupLabel, browseTiles } from "../lib/phoneHome";
import { categoryFuse, categorySubtitle, destinationFuse, PHONE_PAGES, PHONE_SETTINGS } from "../lib/searchEverything";
import { FILTER_KEYS, useItemSearch } from "../lib/useItemSearch";
import { useStore } from "../store/useStore";
import { Button } from "../ui/Button";
import { FilterSheet } from "./FilterSheet";

const FOCUS = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";
const PAUSE_MS = 150;
const PER_GROUP = 30;

// Everything by name: one search, all categories and lists, and the pages
// without a tab. The search and its filters are in the address.
export function Browse() {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const arrived = useNavigationType();
  const [text, setText] = useState(params.get("q") ?? "");
  const [filtering, setFiltering] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  // From Home's search field, not from the tab or on the way back.
  const wantsFocus = arrived === "PUSH" && (state as { focus?: boolean } | null)?.focus === true;
  useEffect(() => {
    if (wantsFocus) field.current?.focus();
  }, [wantsFocus]);

  // The address follows the field after a pause in typing.
  const q = params.get("q") ?? "";
  useEffect(() => {
    if (text.trim() === q) return;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(params);
      if (text.trim()) next.set("q", text.trim());
      else next.delete("q");
      setParams(next, { replace: true });
    }, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text, q, params, setParams]);

  const filterCount = FILTER_KEYS.filter((k) => params.get(k)).length;
  const searching = text.trim() !== "" || filterCount > 0;

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight text-title">Browse</h1>

      <form
        role="search"
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          field.current?.blur(); // the results are already there; this puts the keyboard away
        }}
      >
        <div className="card-shadow flex min-h-12 min-w-0 flex-1 items-center rounded-2xl border border-line bg-card focus-within:border-accent">
          <Search className="ml-3.5 size-5 shrink-0 text-caption" aria-hidden />
          <input
            ref={field}
            type="text"
            enterKeyHint="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search everything"
            aria-label="Search everything"
            className="h-12 min-w-0 flex-1 bg-transparent px-2.5 text-base text-title outline-none placeholder:text-caption"
          />
          {text && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setText("");
                field.current?.focus();
              }}
              className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-caption ${FOCUS}`}
            >
              <X className="size-5" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setFiltering(true)}
          aria-label={filterCount > 0 ? `Filters, ${filterCount} on` : "Filters"}
          className={`card-shadow relative flex size-12 shrink-0 items-center justify-center rounded-2xl border bg-card text-body ${FOCUS} ${filterCount > 0 ? "border-accent" : "border-line"}`}
        >
          <SlidersHorizontal className="size-5" aria-hidden />
          {filterCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-accent px-1 text-center text-[0.8125rem] leading-5 font-semibold text-page">{filterCount}</span>
          )}
        </button>
      </form>

      {searching ? <Results params={params} text={text.trim()} filtered={filterCount > 0} /> : <Everything />}

      {filtering && (
        <FilterSheet
          params={params}
          onClose={() => setFiltering(false)}
          onApply={(next) => {
            setFiltering(false);
            setParams(next, { replace: true });
          }}
        />
      )}
    </>
  );
}

function Results({ params, text, filtered }: { params: URLSearchParams; text: string; filtered: boolean }) {
  const categories = useStore((s) => s.categories);
  const { results, error, retry } = useItemSearch(params, 0);
  const bySlug = useMemo(() => new Map(categories.map((c) => [c.slug, c])), [categories]);
  const fuses = useMemo(
    () => ({ categories: categoryFuse(categories), settings: destinationFuse(PHONE_SETTINGS), pages: destinationFuse(PHONE_PAGES) }),
    [categories],
  );

  // Filters are about tasks and notes, so with one on, nothing else is listed.
  const named = !filtered && text !== "";
  const foundCategories = named ? fuses.categories.search(text, { limit: 5 }).map((r) => r.item) : [];
  const places = named ? [...fuses.settings.search(text, { limit: 5 }), ...fuses.pages.search(text, { limit: 5 })].map((r) => r.item) : [];
  const tasks = results?.filter((it) => !isNote(it)) ?? [];
  const notes = results?.filter(isNote) ?? [];
  const nothing = results !== null && !error && foundCategories.length + places.length + results.length === 0;

  return (
    <div className="mt-5 space-y-5">
      {foundCategories.length > 0 && (
        <Group title="Categories">
          <List>
            {foundCategories.map((c) => (
              <LinkRow key={c.slug} to={`/category/${c.slug}`} icon={<CategoryIcon category={c} size="md" />} title={c.name} detail={categorySubtitle(c, bySlug)} />
            ))}
          </List>
        </Group>
      )}
      {places.length > 0 && (
        <Group title="Settings and pages">
          <List>
            {places.map((p) => (
              <LinkRow key={p.title + p.to} to={p.to} title={p.title} detail={p.subtitle} />
            ))}
          </List>
        </Group>
      )}

      {error ? (
        <div role="alert" className="py-6 text-center">
          <p className="text-sm text-danger">Couldn't search tasks and notes: {error}</p>
          <Button variant="outlined" onClick={retry} className="mt-3">
            Retry
          </Button>
        </div>
      ) : (
        <>
          <ItemGroup key={`tasks ${params}`} title="Tasks" items={tasks} />
          <ItemGroup key={`notes ${params}`} title="Notes" items={notes} />
        </>
      )}
      {results === null && !error && <p className="py-8 text-center text-sm text-caption">Searching…</p>}
      <p role="status" className={nothing ? "py-8 text-center text-sm text-caption" : "sr-only"}>
        {nothing ? "No matches." : results && `${results.length} tasks and notes`}
      </p>
    </div>
  );
}

function ItemGroup({ title, items }: { title: string; items: Item[] }) {
  const [all, setAll] = useState(false);
  if (items.length === 0) return null;
  return (
    <Group title={`${title} (${items.length})`}>
      <div className="card-shadow rounded-2xl border border-line bg-card px-3.5">
        <ItemList items={all ? items : items.slice(0, PER_GROUP)} />
      </div>
      {!all && items.length > PER_GROUP && (
        <Button variant="outlined" onClick={() => setAll(true)} className="mt-2 w-full">
          Show {items.length - PER_GROUP} more
        </Button>
      )}
    </Group>
  );
}

function Everything() {
  const categories = useStore((s) => s.categories);
  const items = useStore((s) => s.items);
  const savedOrder = useStore((s) => s.settings.ui.dashboardOrder);
  const backup = useStore((s) => s.backup);
  const refreshBackup = useStore((s) => s.refreshBackup);
  const [adding, setAdding] = useState(false);
  const tiles = useMemo(() => browseTiles(categories, items, savedOrder), [categories, items, savedOrder]);

  useEffect(() => void refreshBackup(), [refreshBackup]);
  const status = backup && backupLabel(backup);
  const tile = `card-shadow flex min-h-14 w-full items-center gap-2.5 rounded-2xl border bg-card px-2.5 py-1.5 text-left ${FOCUS}`;

  return (
    <>
      <h2 className="sr-only">Categories and lists</h2>
      <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-2">
        {tiles.map(({ category, parent, count }) => (
          <li key={category.slug} className="flex">
            <Link to={`/category/${category.slug}`} className={`${tile} border-line`}>
              <CategoryIcon category={category} size="md" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm leading-4.5 font-medium break-words text-title">{category.name}</span>
                {parent && <span className="block truncate text-[0.8125rem] leading-4 text-caption">{parent.name}</span>}
              </span>
              <span className="shrink-0 text-[0.8125rem] text-caption tabular-nums">
                {count}
                <span className="sr-only"> open</span>
              </span>
            </Link>
          </li>
        ))}
        <li className="flex">
          <button type="button" onClick={() => setAdding(true)} className={`${tile} border-dashed border-faint/50 text-caption`}>
            <span className="flex size-7 shrink-0 items-center justify-center" aria-hidden>
              <Plus className="size-4.5" />
            </span>
            <span className="min-w-0 text-sm leading-4.5">New category or list</span>
          </button>
        </li>
      </ul>

      <h2 className="sr-only">More</h2>
      <div className="mt-4">
        <List>
          <LinkRow to="/results" icon={<Glyph icon={TrendingUp} />} title="Results" />
          <LinkRow to="/settings" icon={<Glyph icon={Settings} />} title="Settings" />
          <LinkRow
            to="/settings#backup"
            icon={<Glyph icon={CloudUpload} />}
            title="Backup"
            end={status && <span className={status.failed ? "font-medium text-warn" : "text-caption"}>{status.text}</span>}
          />
        </List>
      </div>

      {adding && <CategoryEditor newKind={"category" satisfies CategoryDef["kind"]} onClose={() => setAdding(false)} />}
    </>
  );
}

const Glyph = ({ icon: Icon }: { icon: LucideIcon }) => <Icon className="mx-1 size-5 shrink-0 text-caption" aria-hidden />;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-1.5 px-1 text-sm font-semibold text-caption">{title}</h2>
      {children}
    </section>
  );
}

const List = ({ children }: { children: ReactNode }) => (
  <ul className="card-shadow divide-y divide-line rounded-2xl border border-line bg-card">{children}</ul>
);

function LinkRow({ to, icon, title, detail, end }: { to: string; icon?: ReactNode; title: string; detail?: string; end?: ReactNode }) {
  return (
    <li>
      <Link to={to} className={`flex min-h-13 items-center gap-3 rounded-2xl px-3 py-2 ${FOCUS}`}>
        {icon}
        <span className="min-w-0 flex-1">
          <span className="block text-base leading-5 text-title">{title}</span>
          {detail && <span className="block text-[0.8125rem] leading-4.5 text-caption">{detail}</span>}
        </span>
        {end && <span className="shrink-0 text-sm">{end}</span>}
        <ChevronRight className="size-4.5 shrink-0 text-caption" aria-hidden />
      </Link>
    </li>
  );
}
