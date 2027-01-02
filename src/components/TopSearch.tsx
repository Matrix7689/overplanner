import { Search, StickyNote, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router";
import { displayTitle, isNote, type CategoryDef, type Item } from "../../shared/types";
import { api } from "../lib/api";
import { categoryFuse as fuseFor, categorySubtitle, destinationFuse, itemSubtitle, PAGES, SETTINGS } from "../lib/searchEverything";
import { withoutHidden } from "../lib/pendingDeletes";
import { useStore } from "../store/useStore";
import { CategoryIcon } from "./CategoryIcon";
import { StatusMark } from "../ui/StatusMark";

const PER_GROUP = 5;

type Group = "Categories" | "Tasks" | "Notes" | "Settings" | "Pages";
type Result = {
  key: string;
  group: Group;
  title: string;
  subtitle?: string;
  category?: CategoryDef; // drawn as its icon
  dim?: boolean;
  run: () => void;
};

// The search bar in the top navigation. It searches only when you press
// Enter (or the search button), then shows everything that matched in a
// dropdown: categories, tasks, notes, settings and pages.
export function TopSearch() {
  const navigate = useNavigate();
  const categories = useStore((s) => s.categories);
  const openEditor = useStore((s) => s.openEditor);

  const hidden = useStore((s) => s.hidden);
  const [text, setText] = useState("");
  const [query, setQuery] = useState<string | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const categoryFuse = useMemo(() => fuseFor(categories), [categories]);
  const settingsFuse = useMemo(() => destinationFuse(SETTINGS), []);
  const pagesFuse = useMemo(() => destinationFuse(PAGES), []);

  const open = query !== null;
  const close = () => {
    setQuery(null);
    setItems(null);
    setError(null);
  };

  const search = async () => {
    const q = text.trim();
    if (!q) return;
    setQuery(q);
    setActive(0);
    setItems(null);
    setError(null);
    setLoading(true);
    try {
      setItems(await api.items({ q }));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  // Everything that matched, grouped, in display order.
  const results = useMemo<Result[]>(() => {
    if (!query) return [];
    const go = (to: string) => () => {
      navigate(to);
      close();
    };
    const byName = new Map(categories.map((c) => [c.slug, c]));
    const itemResult = (item: Item): Result => ({
      key: `item:${item.id}`,
      group: isNote(item) ? "Notes" : "Tasks",
      title: displayTitle(item),
      subtitle: itemSubtitle(item, byName),
      category: byName.get(item.categories[0]),
      dim: item.status === "done" || item.status === "archived",
      run: () => {
        openEditor(item.id);
        close();
      },
    });
    const all = withoutHidden(items ?? [], hidden);
    return [
      ...categoryFuse.search(query, { limit: PER_GROUP }).map(({ item: c }): Result => ({
        key: `cat:${c.slug}`,
        group: "Categories",
        title: c.name,
        subtitle: categorySubtitle(c, byName),
        category: c,
        run: go(`/category/${c.slug}`),
      })),
      ...all.filter((it) => !isNote(it)).slice(0, PER_GROUP).map(itemResult),
      ...all.filter(isNote).slice(0, PER_GROUP).map(itemResult),
      ...settingsFuse.search(query, { limit: PER_GROUP }).map(({ item: s }): Result => ({
        key: `set:${s.to}`,
        group: "Settings",
        title: s.title,
        subtitle: s.subtitle,
        run: go(s.to),
      })),
      ...pagesFuse.search(query, { limit: PER_GROUP }).map(({ item: p }): Result => ({
        key: `page:${p.to}`,
        group: "Pages",
        title: p.title,
        subtitle: p.subtitle,
        run: go(p.to),
      })),
    ];
  }, [query, items, hidden, categories, categoryFuse, settingsFuse, pagesFuse, navigate, openEditor]);

  const taskCount = items?.filter((it) => !isNote(it)).length ?? 0;
  const noteCount = items?.filter(isNote).length ?? 0;
  const hiddenItems = Math.max(0, taskCount - PER_GROUP) + Math.max(0, noteCount - PER_GROUP);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      // Enter on a fresh query searches; on a shown result it opens it.
      if (open && text.trim() === query && results[active]) results[active].run();
      else void search();
    } else if (e.key === "ArrowDown" && open) {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp" && open) {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Escape") {
      if (open) close();
      else inputRef.current?.blur();
    }
  };

  // Close on a click outside; Ctrl/Cmd+K focuses the search from anywhere.
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) close();
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  // Keep the highlighted result in view while moving with the arrow keys.
  useEffect(() => {
    boxRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  let lastGroup: Group | null = null;

  return (
    <div ref={boxRef} className="relative w-full min-w-0 max-w-2xl">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          void search();
        }}
        className="card-shadow flex items-center card-shadow rounded-2xl border border-line bg-card transition-colors focus-within:border-accent"
      >
        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            // Results belong to the last search; typing a new query hides them
            // until Enter is pressed again.
            if (open) close();
          }}
          onKeyDown={onKeyDown}
          placeholder="Search categories, tasks, notes, settings…"
          aria-label="Search everything"
          aria-expanded={open}
          aria-controls="top-search-results"
          className="min-w-0 flex-1 bg-transparent py-2 pl-3.5 text-sm text-title outline-none placeholder:text-faint"
        />
        {text && (
          <button
            type="button"
            onClick={() => {
              setText("");
              close();
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="rounded p-1 text-faint hover:text-body"
          >
            <X className="size-4" />
          </button>
        )}
        <kbd className="mr-2 hidden rounded-md bg-soft px-1.5 py-0.5 font-sans text-[10px] font-medium text-caption lg:inline">Ctrl K</kbd>
        <button
          type="submit"
          aria-label="Search"
          className="m-1 flex items-center rounded-lg bg-soft p-1.5 text-body transition-colors hover:text-title focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
        >
          {loading ? <StatusMark status="running" className="size-4" /> : <Search className="size-4" />}
        </button>
      </form>

      {open && (
        <div
          id="top-search-results"
          role="listbox"
          className="pop-shadow animate-pop absolute inset-x-0 top-full z-40 mt-2 max-h-[70vh] overflow-y-auto rounded-2xl border border-line bg-surface py-2"
        >
          {loading && results.length === 0 && <p className="px-4 py-3 text-sm text-faint">Searching…</p>}
          {error && <p className="px-4 py-2 text-sm text-danger">Couldn't search tasks and notes: {error}</p>}
          {!loading && results.length === 0 && !error && (
            <p className="px-4 py-3 text-sm text-faint">Nothing matches “{query}”.</p>
          )}

          {results.map((r, i) => {
            const header = r.group !== lastGroup;
            lastGroup = r.group;
            return (
              <div key={r.key}>
                {header && (
                  <p className="px-4 pt-3 pb-1 text-[11px] font-medium tracking-wide text-faint uppercase first:pt-1">
                    {r.group}
                  </p>
                )}
                <button
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  data-index={i}
                  onMouseEnter={() => setActive(i)}
                  onClick={r.run}
                  className={`flex w-full items-start gap-3 px-4 py-2 text-left ${i === active ? "bg-soft" : ""}`}
                >
                  {r.group === "Notes" ? (
                    <StickyNote className="mt-0.5 size-4 shrink-0 text-accent" />
                  ) : r.category ? (
                    <CategoryIcon category={r.category} className="mt-0.5" />
                  ) : (
                    <span className="mt-1.5 mr-1 ml-1 size-2 shrink-0 rounded-full bg-faint" aria-hidden />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-sm ${r.dim ? "text-faint line-through" : "text-title"}`}>
                      {r.title}
                    </span>
                    {r.subtitle && <span className="block truncate text-xs text-caption">{r.subtitle}</span>}
                  </span>
                </button>
              </div>
            );
          })}

          {hiddenItems > 0 && (
            <button
              type="button"
              onClick={() => {
                navigate(`/search?${new URLSearchParams({ q: query! })}`);
                close();
              }}
              className="mt-1 w-full border-t border-line px-4 pt-2 text-left text-xs text-caption hover:text-title"
            >
              See all {taskCount + noteCount} tasks and notes in Advanced search
            </button>
          )}
        </div>
      )}
    </div>
  );
}
