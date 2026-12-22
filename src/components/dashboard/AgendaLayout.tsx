import { ArrowLeft, ChevronRight, Inbox } from "lucide-react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import type { CategoryDef, Task } from "../../../shared/types";
import { comparePinnedNewest, groupByDue, splitUndated } from "../../lib/agenda";
import { todayISO } from "../../lib/dates";
import { inCategories, withDescendants } from "../../store/useStore";
import { ItemList } from "../ItemRow";

const RECENT_LIMIT = 10;

// The Inbox's row in the No date panel. Category slugs can't contain "_".
const INBOX = "_inbox";

type Props = {
  tasks: Task[]; // every open task
  categories: CategoryDef[];
  // Top-level categories: Dashboard order first, then those hidden from it.
  orderedCategories: CategoryDef[];
};

// One group of undated tasks: a category with its subcategories, or the Inbox.
type UndatedGroup = { key: string; name: string; to: string; marker: ReactNode; tasks: Task[] };

// What needs attention: tasks with dates, then pinned and recently added ones
// without. The panel beside them holds every undated task by category;
// picking a row lists its tasks in place of the agenda.
export function AgendaLayout({ tasks, categories, orderedCategories }: Props) {
  const today = todayISO();
  const due = useMemo(() => groupByDue(tasks, today), [tasks, today]);
  const { pinned, recent } = useMemo(() => splitUndated(due.undated, RECENT_LIMIT), [due]);

  // A task in two categories is in both groups.
  const groups = useMemo<UndatedGroup[]>(
    () => [
      ...orderedCategories.map((c) => ({
        key: c.slug,
        name: c.name,
        to: `/category/${c.slug}`,
        marker: <span className="cat-dot size-2 rounded-full" style={{ backgroundColor: c.color }} />,
        tasks: inCategories(due.undated, withDescendants(categories, c.slug)).sort(comparePinnedNewest),
      })),
      {
        key: INBOX,
        name: "Inbox",
        to: "/inbox",
        marker: <Inbox className="size-3.5 text-caption" />,
        tasks: due.undated.filter((t) => t.categories.length === 0).sort(comparePinnedNewest),
      },
    ],
    [due, categories, orderedCategories],
  );

  // The picked row is in the URL, so the browser's Back returns to the agenda.
  const [params, setParams] = useSearchParams();
  const selected = groups.find((g) => g.key === params.get("undated"));
  const mainRef = useRef<HTMLDivElement>(null);
  const select = (key: string | null) => {
    setParams(key ? { undated: key } : {});
    // The panel is below the tasks on narrow screens, and can be taller than them on wide ones.
    const main = mainRef.current;
    if (main && main.getBoundingClientRect().top < 0) main.scrollIntoView({ block: "start" });
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
      <div ref={mainRef} tabIndex={-1} className="min-w-0 scroll-mt-20 space-y-6 outline-none lg:scroll-mt-6">
        {selected ? (
          <UndatedList
            group={selected}
            onBack={() => {
              select(null);
              mainRef.current?.focus({ preventScroll: true }); // the button that had focus is gone
            }}
          />
        ) : (
          <>
            {tasks.length === 0 && <Empty title="No open tasks">Add one above.</Empty>}
            <Group title="Overdue" tasks={due.overdue} endDate="due" danger />
            <Group title="Today" tasks={due.today} />
            <Group title="This week" tasks={due.week} endDate="due" />
            {due.later.length > 0 && <Later tasks={due.later} />}
            <Group title="Pinned" tasks={pinned} />
            <Group title="Recently added" tasks={recent} endDate="added" />
          </>
        )}
      </div>
      <NoDatePanel
        total={due.undated.length}
        groups={groups.filter((g) => g.tasks.length > 0)}
        selected={selected?.key}
        onSelect={select}
      />
    </div>
  );
}

function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card-shadow rounded-2xl border border-line bg-surface px-4 py-8 text-center">
      <p className="text-sm font-semibold text-title">{title}</p>
      <p className="mt-1 text-xs text-caption">{children}</p>
    </div>
  );
}

function UndatedList({ group, onBack }: { group: UndatedGroup; onBack: () => void }) {
  return (
    <section>
      <div className="mb-2 flex items-center gap-3 px-1">
        <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold text-title">
          <span className="truncate">{group.name}</span>
          <Count>{group.tasks.length}</Count>
        </h2>
        <button
          type="button"
          onClick={onBack}
          className="ml-auto inline-flex shrink-0 items-center gap-1 rounded text-xs text-caption hover:text-title focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Back to agenda
        </button>
      </div>
      {group.tasks.length > 0 ? (
        <TaskCard tasks={group.tasks} endDate="added" hideCategory={group.key} />
      ) : (
        <Empty title="Nothing left here">Every open task here has a date or is done.</Empty>
      )}
      <Link to={group.to} className="mt-2 inline-block px-1 text-xs text-caption hover:text-title">
        Open {group.name}
      </Link>
    </section>
  );
}

type EndDate = "due" | "added" | "none";

function Group({ title, tasks, danger, endDate }: { title: string; tasks: Task[]; danger?: boolean; endDate?: EndDate }) {
  if (tasks.length === 0) return null;
  return (
    <section>
      <h2 className={`mb-2 flex items-center gap-2 px-1 text-sm font-semibold ${danger ? "text-danger" : "text-title"}`}>
        {title}
        <Count>{tasks.length}</Count>
      </h2>
      <TaskCard tasks={tasks} endDate={endDate} />
    </section>
  );
}

function Later({ tasks }: { tasks: Task[] }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="inline-flex items-center gap-1.5 rounded-lg px-1 py-0.5 text-sm font-semibold text-title hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <ChevronRight className={`size-4 transition-transform ${open ? "rotate-90" : ""}`} aria-hidden />
          Later: {tasks.length} task{tasks.length === 1 ? "" : "s"}
        </button>
      </h2>
      {open && (
        <div className="mt-2">
          <TaskCard tasks={tasks} endDate="due" />
        </div>
      )}
    </section>
  );
}

function TaskCard({ tasks, endDate = "none", hideCategory }: { tasks: Task[]; endDate?: EndDate; hideCategory?: string }) {
  return (
    <div className="card-shadow rounded-2xl border border-line bg-surface px-4 py-1.5">
      <ItemList items={tasks} compact badgesBelow endDate={endDate} hideCategory={hideCategory} />
    </div>
  );
}

type PanelProps = { total: number; groups: UndatedGroup[]; selected?: string; onSelect: (key: string | null) => void };

// Counts of undated tasks. Click a row to list its tasks, again to go back.
function NoDatePanel({ total, groups, selected, onSelect }: PanelProps) {
  return (
    <section className="min-w-0">
      <h2 className="mb-2 flex items-center gap-2 px-1 text-sm font-semibold text-title">
        No date
        <Count>{total}</Count>
      </h2>
      <div className="card-shadow rounded-2xl border border-line bg-surface p-1.5">
        {total === 0 && <p className="px-2.5 py-2 text-sm text-faint">Nothing without a date</p>}
        <ul>
          {groups.map((g) => {
            const on = g.key === selected;
            return (
              <li key={g.key}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onSelect(on ? null : g.key)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-soft hover:text-title focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
                    on ? "bg-soft font-semibold text-title" : "text-body"
                  }`}
                >
                  <span className="flex w-3.5 shrink-0 justify-center" aria-hidden>
                    {g.marker}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{g.name}</span>
                  <span className="text-xs font-normal text-caption tabular-nums">{g.tasks.length}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Count({ children }: { children: ReactNode }) {
  return <span className="rounded-full bg-soft px-2 py-0.5 text-[11px] font-semibold text-body tabular-nums">{children}</span>;
}
