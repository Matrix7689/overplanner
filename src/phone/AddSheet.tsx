import { useState, type KeyboardEvent } from "react";
import type { CategoryDef } from "../../shared/types";
import { CategoryChips } from "../components/CategoryChips";
import { MentionMenu } from "../components/MentionMenu";
import { addDays, formatDueLabel, parseLocalDate, toLocalISODate } from "../lib/dates";
import { toast } from "../lib/toasts";
import { useNow } from "../lib/useNow";
import { useQuickAdd } from "../lib/useQuickAdd";
import { useStore } from "../store/useStore";
import { Button } from "../ui/Button";
import { Segmented } from "../ui/Segmented";
import { CategorySheet } from "./CategorySheet";
import { DateButton } from "./DateButton";
import { GrowingText } from "./GrowingText";
import { InlineError } from "./InlineError";
import { Sheet } from "./Sheet";

type Props = {
  category?: CategoryDef; // starts with this one, and asks for no suggestions
  onClose: () => void;
};

const none = () => {};

export function AddSheet({ category, onClose }: Props) {
  const allCategories = useStore((s) => s.categories);
  const [picked, setPicked] = useState(category && [category.slug]);
  const [picking, setPicking] = useState(false);

  const names = (slugs: string[]) => slugs.map((slug) => allCategories.find((c) => c.slug === slug)?.name ?? slug).join(", ");
  const add = useQuickAdd({
    categories: picked,
    onAdded: (_title, slugs) => {
      toast(`Added to ${names(slugs) || "the Inbox"}`);
      onClose();
    },
  });
  const { mode, suggestions } = add;
  const chosen = picked ?? suggestions?.visible.filter(suggestions.isSelected) ?? [];

  // In a note, Enter starts a new line.
  const onKeyDown = (e: KeyboardEvent) => {
    if (add.mentions.onKeyDown(e)) return;
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    if (mode === "note" && !e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    void add.submit();
  };

  return (
    <Sheet
      title="Add"
      onClose={onClose}
      focus="textarea"
      footer={
        <>
          <InlineError className="mb-3">{add.error}</InlineError>
          <Button className="w-full max-md:h-12" disabled={!add.trimmed || add.saving} onClick={() => void add.submit()}>
            {add.saving ? "Adding…" : mode === "note" ? "Add note" : "Add task"}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Segmented
          label="Type"
          value={mode}
          onChange={add.setMode}
          className="w-full [&_button]:flex-1 [&>[aria-hidden]>div>span]:flex-1"
          options={[
            { value: "task", label: "Task" },
            { value: "note", label: "Note" },
          ]}
        />
        <GrowingText
          fieldRef={add.mentions.field}
          {...add.mentions.fieldProps}
          value={add.text}
          onChange={(e) => {
            add.setText(e.target.value);
            add.mentions.onTyped(e);
          }}
          onKeyDown={onKeyDown}
          readOnly={add.saving}
          aria-label={mode === "note" ? "Note" : "Task"}
          placeholder={mode === "note" ? "Write a note" : "What needs doing?"}
          enterKeyHint={mode === "note" ? "enter" : "done"}
          className="min-h-14 rounded-lg px-1 py-2 text-lg leading-6 text-title"
        />
        <MentionMenu mentions={add.mentions} />
        {mode === "task" && <Dates value={add.dueDate} onChange={add.setDueDate} />}
        <CategoryChips
          scores={suggestions?.scores ?? {}}
          visible={picked ?? suggestions?.visible ?? []}
          isSelected={(slug) => chosen.includes(slug)}
          onToggle={picked ? (slug) => setPicked(picked.filter((s) => s !== slug)) : (suggestions?.toggle ?? none)}
          onOther={() => setPicking(true)}
          jevStatus={suggestions?.jevStatus ?? "idle"}
          jevError={suggestions?.jevError}
          emptyHint="It will go to the Inbox. Type @ to pick a category."
        />
      </div>

      {picking && (
        <CategorySheet
          title="Categories"
          selected={chosen}
          suggested={suggestions?.visible}
          allowNone
          action={(slugs) => (slugs.length === 0 ? "No category" : "Done")}
          onDone={(slugs) => {
            if (picked) setPicked(slugs);
            else suggestions?.choose(slugs);
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </Sheet>
  );
}

const chip = (on: boolean) =>
  `min-h-11 rounded-xl border px-3.5 text-sm font-medium ${on ? "border-accent bg-[color-mix(in_srgb,var(--accent-color)_16%,var(--ui-bg))] text-title" : "border-line text-body"}`;

function Dates({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const now = useNow();
  const today = toLocalISODate(now);
  const tomorrow = toLocalISODate(addDays(parseLocalDate(today), 1));
  const other = value !== "" && value !== today && value !== tomorrow;

  // A chosen date is a pressed button; tapping it again clears it.
  const button = (label: string, date: string) => (
    <button
      type="button"
      aria-pressed={value === date}
      onClick={() => onChange(value === date ? "" : date)}
      className={`${chip(value === date)} focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent`}
    >
      {label}
    </button>
  );

  return (
    <div role="group" aria-label="Due date" className="flex flex-wrap gap-2">
      {button("Today", today)}
      {button("Tomorrow", tomorrow)}
      {other ? (
        button(formatDueLabel(value), value)
      ) : (
        <DateButton label="Pick a date" value="" onChange={onChange} className={chip(false)}>
          Pick a date
        </DateButton>
      )}
    </div>
  );
}
