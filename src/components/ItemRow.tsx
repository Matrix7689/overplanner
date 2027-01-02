import { ClipboardCheck, Copy, ListChecks, Pin, StickyNote, Trash2, X } from "lucide-react";
import { createContext, useContext, useMemo, type ComponentType } from "react";
import { displayTitle, isNote, type Item } from "../../shared/types";
import { centerOf, completeTask } from "../lib/celebrate";
import { COPY_LABELS, itemAsText, useCopy } from "../lib/clipboard";
import { formatAddedLabel, formatDueLabel, isOverdue } from "../lib/dates";
import { useStore } from "../store/useStore";
import { Checkbox } from "../ui/Checkbox";
import { CategoryBadge } from "./CategoryBadge";
import { CategoryIcon } from "./CategoryIcon";

export type ItemRowProps = {
  item: Item;
  showCategories?: boolean;
  // Hide the badge for the category the list is already showing.
  hideCategory?: string;
  compact?: boolean;
  // Compact rows leave these out; each option adds one back: a date at the
  // right of the row (when it's due, or when it was added), and the category
  // badges under the title. "none" has no date, but the same row layout.
  endDate?: "due" | "added" | "none";
  badgesBelow?: boolean;
  // Off: just the title and date, without a line of the details.
  showText?: boolean;
  // Phones: one plain line under the title with the category, and the date.
  meta?: "category" | "date";
};

const isDone = (item: Item) => item.status === "done" || item.status === "archived";

// The start of a row: a task's checkbox, or a note's icon.
// `category` is the one whose list this is, for the colour of the burst.
export function RowMark({ item, category, className }: { item: Item; category?: string; className: string }) {
  const setStatus = useStore((s) => s.setStatus);
  if (isNote(item)) return <StickyNote className={`${className} size-5 shrink-0 p-0.5 text-accent`} aria-label="Note" />;
  const done = isDone(item);
  return <Checkbox round className={className} checked={done} onChange={(_, box) => void (done ? setStatus(item.id, "open") : completeTask(item, centerOf(box), category))} label={done ? "Mark as open" : "Mark as done"} />;
}

// The title and what's under it. Clicking it opens the editor.
export function RowText({ item, showCategories = true, hideCategory, compact = false, badgesBelow = false, showText = true, meta, className }: ItemRowProps & { className: string }) {
  const categories = useStore((s) => s.categories);
  const openEditor = useStore((s) => s.openEditor);

  const badges = useMemo(
    () =>
      showCategories
        ? item.categories
            .filter((slug) => slug !== hideCategory)
            .map((slug) => categories.find((c) => c.slug === slug))
            .filter((c) => c !== undefined)
        : [],
    [showCategories, item.categories, hideCategory, categories],
  );

  const note = isNote(item);
  const done = isDone(item);
  const dueDate = note ? null : item.dueDate;
  const overdue = !done && dueDate !== null && isOverdue(dueDate);
  const snippet = note ? item.body : item.notes;
  const title = displayTitle(item);
  const checked = item.checklist.filter((e) => e.checked).length;

  const text = (
    <button
      type="button"
      onClick={() => openEditor(item.id)}
      className={badgesBelow ? "block w-full text-left" : `min-w-0 flex-1 text-left ${className}`}
      title="Edit"
    >
      <p className={`text-sm break-words ${done ? "text-faint line-through" : "text-title"}`}>{title}</p>
      {!compact && showText && snippet && item.title && <p className="mt-0.5 truncate text-xs text-caption">{snippet}</p>}
      {meta && (
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-caption">
          {badges.map((c) => (
            <span key={c.slug} className="inline-flex items-center gap-1.5">
              <CategoryIcon category={c} size="xs" />
              {c.name}
            </span>
          ))}
          {meta === "date" && dueDate && <span className={overdue ? "font-medium text-danger" : ""}>{formatDueLabel(dueDate)}</span>}
        </span>
      )}
      {!compact && !meta && (dueDate || badges.length > 0 || item.checklist.length > 0) && (
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {dueDate && (
            <span className={`text-xs ${overdue ? "font-medium text-danger" : "text-caption"}`}>
              {formatDueLabel(dueDate)}
            </span>
          )}
          {item.checklist.length > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-caption">
              <ListChecks className="size-3" />
              {checked}/{item.checklist.length}
            </span>
          )}
          {badges.map((c) => (
            <CategoryBadge key={c.slug} category={c} />
          ))}
        </span>
      )}
    </button>
  );

  if (!badgesBelow) return text;
  return (
    <div className={`min-w-0 flex-1 ${className}`}>
      {text}
      {badges.length > 0 && (
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {badges.map((c) => (
            <CategoryBadge key={c.slug} category={c} />
          ))}
        </div>
      )}
    </div>
  );
}

// One row for a task or a note. Tasks get a done checkbox; notes get a note
// icon. Clicking the text opens the editor.
export function ItemRow({ item, ...shown }: ItemRowProps) {
  const { compact = false, endDate } = shown;
  const deleteItem = useStore((s) => s.deleteItem);
  const updateItem = useStore((s) => s.updateItem);

  const note = isNote(item);
  const done = isDone(item);
  const dueDate = note ? null : item.dueDate;
  const overdue = !done && dueDate !== null && isOverdue(dueDate);
  const endLabel = endDate === "added" ? formatAddedLabel(item.createdAt) : endDate === "due" && dueDate && formatDueLabel(dueDate);
  const snippet = note ? item.body : item.notes;

  const { state: copyState, copy } = useCopy();

  // Buttons other than a pinned row's pin show on hover or keyboard focus.
  // Rows with an end date do this for the whole group instead, below.
  const reveal = endDate ? "" : "opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100";

  // Stays visible on a pinned row, where it marks the pin and unpins on click.
  const pinButton = (!done || item.pinned) && (
    <button
      type="button"
      onClick={() => void updateItem(item.id, { pinned: !item.pinned })}
      className={`rounded-lg p-1 transition-opacity hover:bg-soft hover:text-title ${
        item.pinned
          ? "text-caption"
          : `text-faint ${reveal} ${
              endDate ? "hoverable:bg-surface hoverable:opacity-0 hoverable:group-hover:opacity-100 hoverable:focus-visible:opacity-100" : ""
            }`
      }`}
      aria-label={item.pinned ? "Unpin" : "Pin"}
      aria-pressed={item.pinned}
      title={item.pinned ? "Unpin" : "Pin"}
    >
      <Pin className={`size-4 ${item.pinned ? "rotate-45 fill-current" : ""}`} />
    </button>
  );

  const copyAndDelete = (
    <>
      <button
        type="button"
        onClick={() => void copy(itemAsText({ title: item.title, text: snippet, checklist: item.checklist }))}
        className={`rounded-lg p-1 transition-opacity hover:bg-soft ${
          copyState === "copied" ? "text-ok" : copyState === "failed" ? "text-danger" : `text-faint hover:text-title ${reveal}`
        }`}
        aria-label={COPY_LABELS[copyState]}
        title={COPY_LABELS[copyState]}
      >
        {copyState === "copied" ? <ClipboardCheck className="size-4" /> : copyState === "failed" ? <X className="size-4" /> : <Copy className="size-4" />}
      </button>
      <button
        type="button"
        onClick={() => deleteItem(item.id)}
        className={`rounded-lg p-1 text-faint transition-opacity hover:bg-soft hover:text-danger ${reveal}`}
        aria-label="Delete"
        title="Delete"
      >
        <Trash2 className="size-4" />
      </button>
    </>
  );

  return (
    <li className={`group flex items-start gap-3 max-md:flex-wrap max-md:justify-end ${compact ? "py-1.5" : "py-2.5"}${endDate ? " @container" : ""}`}>
      <RowMark item={item} category={shown.hideCategory} className="mt-0.5" />
      <RowText item={item} {...shown} className="max-md:basis-20" />

      {endDate ? (
        // The date, then the buttons at the far right. With a mouse the buttons
        // float over the row's end on hover, so they take no room from the
        // title; only a pin, or the column it would be in after a date, does.
        // On touch screens they're always shown, under the date in narrow rows.
        <div className="group/end flex shrink-0 flex-col items-end gap-0.5 @md:flex-row @md:items-start @md:gap-3 hoverable:flex-row hoverable:items-start hoverable:gap-2">
          {endLabel && (
            <span
              className={`mt-0.5 text-right text-xs whitespace-nowrap transition-opacity hoverable:group-hover:opacity-0 hoverable:group-has-focus-visible/end:opacity-0 ${
                overdue && endDate === "due" ? "font-medium text-danger" : "text-caption"
              }`}
            >
              {endDate === "added" && <span className="sr-only">Added </span>}
              {endLabel}
            </span>
          )}
          <div className="relative">
            {(item.pinned || endLabel) && <div className="hidden w-6 hoverable:block" />}
            <div className="flex hoverable:absolute hoverable:top-0 hoverable:right-0">
              <div
                className={`flex transition-opacity hoverable:rounded-l-lg hoverable:bg-surface hoverable:pl-2 ${
                  copyState === "idle"
                    ? "hoverable:opacity-0 hoverable:group-hover:opacity-100 hoverable:has-focus-visible:opacity-100"
                    : ""
                }`}
              >
                {copyAndDelete}
              </div>
              {pinButton}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex shrink-0 gap-0.5">
          {pinButton}
          {copyAndDelete}
        </div>
      )}
    </li>
  );
}

// Phones put their own row here, so the pages they share need no changes.
export const RowContext = createContext<ComponentType<ItemRowProps>>(ItemRow);

export function ItemList({ items, ...rowProps }: { items: Item[] } & Omit<ItemRowProps, "item">) {
  const Row = useContext(RowContext);
  return (
    <ul className="divide-y divide-line">
      {items.map((it) => (
        <Row key={it.id} item={it} {...rowProps} />
      ))}
    </ul>
  );
}
