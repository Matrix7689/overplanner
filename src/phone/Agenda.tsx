import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import type { Task } from "../../shared/types";
import { ItemList } from "../components/ItemRow";
import { formatDueLabel, toLocalISODate } from "../lib/dates";
import { phoneAgenda } from "../lib/phoneAgenda";
import { useNow } from "../lib/useNow";
import { useStore } from "../store/useStore";
import { Button } from "../ui/Button";

// Whether the later tasks are open, until the app is started again. So Back
// from a page returns to the same list.
let laterWasOpen = false;

export function Agenda({ onAdd }: { onAdd: () => void }) {
  const items = useStore((s) => s.items);
  const today = toLocalISODate(useNow());
  const agenda = useMemo(() => phoneAgenda(items, today), [items, today]);
  const [later, setLater] = useState(laterWasOpen);

  const { overdue, today: due, week, laterCount, pinned, recent, more } = agenda;
  const empty = overdue.length + due.length + week.length + laterCount + pinned.length + recent.length === 0;

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight text-title">Agenda</h1>
      {empty ? (
        <div className="py-16 text-center">
          <p className="mb-4 text-sm text-caption">No open tasks</p>
          <Button onClick={onAdd}>Add a task</Button>
        </div>
      ) : (
        <div className="mt-4 space-y-5">
          <Group title="Overdue" tasks={overdue} warn />
          <Group title="Today" tasks={due} noDate />
          <Group title="This week" tasks={week} />
          {laterCount > 0 && (
            <Button
              variant="outlined"
              aria-expanded={later}
              className="w-full max-md:h-13"
              onClick={() => {
                laterWasOpen = !later;
                setLater(!later);
              }}
            >
              {later ? "Hide later tasks" : `Show ${laterCount} later task${laterCount === 1 ? "" : "s"}`}
            </Button>
          )}
          {later && agenda.later.map((day) => <Group key={day.date} title={formatDueLabel(day.date)} tasks={day.tasks} noDate />)}
          <Group title="Pinned" tasks={pinned} />
          <Group title="Recently added" tasks={recent} />
          {more > 0 && (
            <p className="text-sm text-caption">
              <Link to="/" className="inline-flex min-h-11 items-center underline focus-visible:outline-2 focus-visible:outline-accent">
                {more} more without a date {more === 1 ? "is in its category" : "are in their categories"}
              </Link>
            </p>
          )}
        </div>
      )}
    </>
  );
}

function Group({ title, tasks, warn, noDate }: { title: ReactNode; tasks: Task[]; warn?: boolean; noDate?: boolean }) {
  if (tasks.length === 0) return null;
  return (
    <section>
      <h2 className={`mb-2 px-1 text-sm font-semibold ${warn ? "text-danger" : "text-title"}`}>{title}</h2>
      <div className="card-shadow rounded-2xl border border-line bg-card px-3.5">
        <ItemList items={tasks} showText={false} meta={noDate ? "category" : "date"} />
      </div>
    </section>
  );
}
