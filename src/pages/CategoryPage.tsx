import { ChevronDown } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation, useParams } from "react-router";
import { isNote, isTask, type Item, type Note } from "../../shared/types";
import { CategoryIcon } from "../components/CategoryIcon";
import { IconPickerDialog } from "../components/LazyIconPicker";
import { ItemList } from "../components/ItemRow";
import { NoteCard } from "../components/NoteCard";
import { PageHeader } from "../components/PageHeader";
import { QuickAdd } from "../components/QuickAdd";
import { usePhone } from "../lib/usePhone";
import { inCategories, useStore, withDescendants } from "../store/useStore";
import { Branches } from "../ui/Branches";
import { Button } from "../ui/Button";
import { NotFoundPage } from "./NotFoundPage";

export function CategoryPage() {
  const { slug = "" } = useParams();
  const phone = usePhone();
  const categories = useStore((s) => s.categories);
  const items = useStore((s) => s.items);

  const category = categories.find((c) => c.slug === slug);
  const parent = category?.parent ? categories.find((c) => c.slug === category.parent) : undefined;
  const subcategories = categories.filter((c) => c.parent === slug);

  const [showArchived, setShowArchived] = useState(false);
  const [pickingIcon, setPickingIcon] = useState(false);
  const { hash } = useLocation();

  // The Dashboard's "N notes" chip links to #notes.
  useEffect(() => {
    if (hash === "#notes") document.getElementById("notes")?.scrollIntoView({ behavior: "smooth" });
  }, [hash, slug]);

  // A parent's page also lists its subcategories' items; their badges show
  // which subcategory each belongs to. Tasks are a list (open first); notes
  // are a card grid, pinned first, with archived ones behind a toggle.
  const { open, done, notes, archived } = useMemo(() => {
    const all = inCategories(items, withDescendants(categories, slug));
    const tasks = all.filter(isTask);
    const allNotes = all.filter(isNote);
    const byPinThenRecent = (a: Note, b: Note) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt);
    return {
      open: tasks.filter((it) => it.status === "open").sort((a, b) => Number(b.pinned) - Number(a.pinned)),
      done: tasks
        .filter((it) => it.status === "done")
        .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? "")),
      notes: allNotes.filter((n) => n.status === "active").sort(byPinThenRecent),
      archived: allNotes.filter((n) => n.status === "archived").sort(byPinThenRecent),
    };
  }, [categories, items, slug]);

  if (!category) return <NotFoundPage />;

  const isList = category.kind === "list";

  return (
    <>
      <PageHeader
        icon={
          <button
            type="button"
            aria-label="Change icon"
            title="Change icon"
            onClick={() => setPickingIcon(true)}
            className="flex rounded-xl transition-[filter] max-md:-m-0.5 max-md:p-0.5 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:brightness-125"
          >
            <CategoryIcon category={category} size="lg" />
          </button>
        }
        title={category.name}
        subtitle={
          <>
            {parent && (
              <>
                <Link to={`/category/${parent.slug}`} className="underline hover:text-title max-md:-my-3 max-md:inline-block max-md:py-3">
                  {parent.name}
                </Link>
                {" · "}
              </>
            )}
            {category.description}
          </>
        }
      />

      {pickingIcon && <IconPickerDialog category={category} onClose={() => setPickingIcon(false)} />}

      <div className="mb-6 h-1 w-16 rounded-full" style={{ backgroundColor: category.color }} />

      {subcategories.length > 0 && (
        <section className="mb-6">
          <h2 className="text-sm font-semibold text-title">Subcategories</h2>
          <Branches trunkX={8} endX={24}>
            <ul className="space-y-1.5 pt-2 pl-7">
              {subcategories.map((c) => (
                <li key={c.slug}>
                  <Link
                    to={`/category/${c.slug}`}
                    data-branch
                    className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm hover:bg-soft max-md:min-h-11"
                  >
                    <CategoryIcon category={c} />
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </Branches>
        </section>
      )}

      {/* On phones, Add starts with this category. */}
      {!phone && (
        <section className="mb-6">
          <QuickAdd
            placeholder={`Add to ${category.name}…`}
            categories={[category.slug]}
            taskKind={isList ? "list-item" : "task"}
          />
        </section>
      )}

      {open.length === 0 ? (
        <section className="card-shadow rounded-2xl border border-line bg-card px-4">
          <p className="py-6 text-center text-sm text-faint">No open tasks here.</p>
        </section>
      ) : (
        <PinnedGroups
          items={open}
          render={(group) => (
            <section className="card-shadow rounded-2xl border border-line bg-card px-4">
              <ItemList items={group} hideCategory={category.slug} compact={isList} />
            </section>
          )}
        />
      )}

      {done.length > 0 && (
        <details className="group/done mt-6">
          <summary className="cursor-pointer text-sm text-caption select-none hover:text-title max-md:flex max-md:min-h-12 max-md:items-center max-md:justify-between max-md:rounded-2xl max-md:border max-md:border-line max-md:bg-card max-md:px-4 max-md:text-body">
            Done ({done.length})
            <ChevronDown className="size-4.5 transition-transform group-open/done:rotate-180 md:hidden" aria-hidden />
          </summary>
          <div className="mt-2 card-shadow rounded-2xl border border-line bg-card px-4">
            <ItemList items={done} hideCategory={category.slug} compact={isList} />
          </div>
        </details>
      )}

      {(notes.length > 0 || archived.length > 0) && (
        <section id="notes" className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-medium text-caption">Notes ({notes.length})</h2>
            {archived.length > 0 && !phone && (
              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                className="text-xs text-caption underline hover:text-title"
              >
                {showArchived ? "Hide archived" : `Show archived (${archived.length})`}
              </button>
            )}
          </div>
          <NoteGrid notes={showArchived ? [...notes, ...archived] : notes} />
          {archived.length > 0 && phone && (
            <Button variant="outlined" onClick={() => setShowArchived((v) => !v)} className="mt-2 w-full">
              {showArchived ? "Hide archived" : `Show archived (${archived.length})`}
            </Button>
          )}
        </section>
      )}
    </>
  );
}

function NoteGrid({ notes }: { notes: Note[] }) {
  if (notes.length === 0) return <p className="text-sm text-faint">No active notes.</p>;
  return (
    <PinnedGroups
      items={notes}
      render={(group) => (
        <div className="columns-1 gap-4 md:columns-2 xl:columns-3">
          {group.map((n) => (
            <NoteCard key={n.id} note={n} />
          ))}
        </div>
      )}
    />
  );
}

// Like Google Keep: when something is pinned, it gets its own "Pinned" group
// above "Others". With nothing pinned there are no labels at all.
function PinnedGroups<T extends Item>({ items, render }: { items: T[]; render: (group: T[]) => ReactNode }) {
  const pinned = items.filter((it) => it.pinned);
  if (pinned.length === 0) return <>{render(items)}</>;
  const others = items.filter((it) => !it.pinned);
  return (
    <div className="space-y-4">
      <div>
        <GroupLabel>Pinned</GroupLabel>
        {render(pinned)}
      </div>
      {others.length > 0 && (
        <div>
          <GroupLabel>Others</GroupLabel>
          {render(others)}
        </div>
      )}
    </div>
  );
}

function GroupLabel({ children }: { children: ReactNode }) {
  return <p className="mb-1.5 px-1 text-[11px] font-medium max-md:text-xs tracking-wide text-faint uppercase">{children}</p>;
}
