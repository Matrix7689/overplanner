import { CalendarPlus, Check, Clock, SkipForward, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { Task } from "../../../shared/types";
import { centerOf, completeTask } from "../../lib/celebrate";
import { formatDueLabel, todayISO } from "../../lib/dates";
import { position, skipCard, startDeck, syncDeck, type Deck } from "../../lib/deck";
import { BATCH, quickDates, tasksToReview } from "../../lib/review";
import { toast } from "../../lib/toasts";
import { useStore } from "../../store/useStore";
import { Button } from "../../ui/Button";
import { Switch } from "../../ui/Switch";
import { CategoryBadge } from "../CategoryBadge";
import { CardDeck, DeckEnd, useLeave, type CardAction } from "./CardDeck";

// Open tasks nobody touched for 30 days, 20 at a time.
export function Review() {
  const items = useStore((s) => s.items);
  const categories = useStore((s) => s.categories);
  const leave = useLeave("/");
  const [lists, setLists] = useState(false);
  const tasks = useMemo(() => tasksToReview(items, categories, new Date(), lists), [items, categories, lists]);
  const ids = useMemo(() => tasks.map((t) => t.id), [tasks]);

  // Cards from earlier batches, which don't come again in this visit.
  const [past, setPast] = useState<string[]>([]);
  const [deck, setDeck] = useState<Deck>(() => startDeck(ids.slice(0, BATCH)));

  const synced = syncDeck(deck, ids, false);
  if (synced !== deck) setDeck(synced);
  const task = tasks.find((t) => t.id === synced.queue[0]);

  const next = (from: string[], before: string[]) => {
    setPast(before);
    setDeck(startDeck(from.filter((id) => !before.includes(id)).slice(0, BATCH)));
  };
  // The list changes, so a new batch starts, without what was already handled
  // or skipped.
  const includeLists = (on: boolean) => {
    setLists(on);
    const handled = [...past, ...synced.seen.filter((id) => !synced.queue.includes(id))];
    next(tasksToReview(items, categories, new Date(), on).map((t) => t.id), handled);
  };

  if (!task) {
    const before = [...past, ...synced.seen];
    const left = ids.filter((id) => !before.includes(id)).length;
    const skipped = ids.length - left;
    const nothing = before.length === 0;
    return (
      <DeckEnd
        title={nothing ? "Nothing to review" : left > 0 ? "Batch done" : "All reviewed"}
        text={
          nothing
            ? "No open task has been left alone for more than 30 days."
            : [left > 0 && `${left} more to go.`, skipped > 0 && `${skipped} skipped for next time.`].filter(Boolean).join(" ") || "Every old task has been looked at."
        }
      >
        {left > 0 && <Button onClick={() => next(ids, before)}>Next {Math.min(left, BATCH)}</Button>}
        <Button variant={left > 0 ? "outlined" : "solid"} onClick={leave}>
          {left > 0 ? "Done for now" : "Done"}
        </Button>
        {nothing && !lists && (
          <Button variant="outlined" onClick={() => includeLists(true)}>
            Include lists
          </Button>
        )}
      </DeckEnd>
    );
  }
  return (
    <ReviewCard
      key={task.id}
      task={task}
      {...position(synced)}
      more={synced.queue.length > 1}
      onSkip={() => setDeck(skipCard)}
      onLeave={leave}
      header={
        <div className="mb-3">
          <Switch checked={lists} onChange={includeLists}>
            Include lists
          </Switch>
        </div>
      }
    />
  );
}

// For phones with large text.
const WRAPS = "max-md:h-auto max-md:min-h-11 max-md:max-w-full max-md:flex-wrap max-md:py-1.5";

type Props = { task: Task; at: number; of: number; more: boolean; onSkip: () => void; onLeave: () => void; header: React.ReactNode };

function ReviewCard({ task, onSkip, ...deck }: Props) {
  const categories = useStore((s) => s.categories);
  const updateItem = useStore((s) => s.updateItem);
  const deleteItem = useStore((s) => s.deleteItem);
  const [busy, setBusy] = useState(false);
  const [dating, setDating] = useState(false);

  const save = async (change: () => Promise<unknown>) => {
    setBusy(true);
    await change();
    setBusy(false);
  };
  const setDate = (dueDate: string) =>
    save(async () => {
      if (await updateItem(task.id, { dueDate })) toast(`Due ${formatDueLabel(dueDate)}`);
    });

  const actions: CardAction[] = [
    // An empty change only marks it as touched, which is what "old" goes by.
    { label: "Keep", icon: Clock, key: "k", main: true, disabled: busy, run: () => save(() => updateItem(task.id, {})) },
    { label: "Set a date", icon: CalendarPlus, key: "t", disabled: busy, expanded: dating, run: () => setDating((on) => !on) },
    { label: "Done", icon: Check, key: "x", disabled: busy, run: (from) => save(() => completeTask(task, centerOf(from))) },
    { label: "Skip", icon: SkipForward, key: "s", disabled: busy, run: onSkip },
    { label: "Delete", icon: Trash2, key: "d", danger: true, disabled: busy, run: () => deleteItem(task.id) },
  ];
  const badges = categories.filter((c) => task.categories.includes(c.slug));

  return (
    <CardDeck title="Review old tasks" {...deck} item={task} actions={actions} onSkip={() => !busy && onSkip()}>
      {(badges.length > 0 || task.dueDate) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {badges.map((c) => (
            <CategoryBadge key={c.slug} category={c} />
          ))}
          {task.dueDate && <span className="text-xs font-medium text-danger max-md:text-[0.8125rem]">Was due {formatDueLabel(task.dueDate)}</span>}
        </div>
      )}
      {dating && (
        <div role="group" aria-label="New due date" className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
          {quickDates(new Date()).map(({ label, date }, i) => (
            <Button key={label} variant="outlined" size="sm" className={WRAPS} disabled={busy} autoFocus={i === 0} onClick={() => void setDate(date)}>
              {label}
              {i > 0 && <span className="font-normal text-caption">{formatDueLabel(date)}</span>}
            </Button>
          ))}
          <DateField disabled={busy} onPick={(date) => void setDate(date)} />
        </div>
      )}
    </CardDeck>
  );
}

// Typing a year passes through years like 0002, so it's only saved on request.
function DateField({ disabled, onPick }: { disabled: boolean; onPick: (date: string) => void }) {
  const [date, setDate] = useState("");
  return (
    <form
      className="flex max-w-full flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (date) onPick(date);
      }}
    >
      <input
        type="date"
        aria-label="Another date"
        value={date}
        min={todayISO()}
        onChange={(e) => setDate(e.target.value)}
        className="h-8 max-w-full min-w-0 rounded-lg border border-line bg-surface px-2.5 text-sm text-title outline-none focus:border-accent max-md:h-11 max-md:text-base"
      />
      {date && (
        <Button type="submit" size="sm" disabled={disabled}>
          Set
        </Button>
      )}
    </form>
  );
}
