import { CheckSquare, Plus, StickyNote, X } from "lucide-react";
import type { KeyboardEvent } from "react";
import { formatDueLabel } from "../lib/dates";
import { useQuickAdd } from "../lib/useQuickAdd";
import { Button } from "../ui/Button";
import { Segmented } from "../ui/Segmented";
import { CategoryChips } from "./CategoryChips";
import { MentionMenu } from "./MentionMenu";

type Props = {
  placeholder?: string;
  // Fixed categories (e.g. on a category page). When omitted, the text is
  // classified and the user picks from suggested chips; with nothing
  // selected the item goes to the Inbox.
  categories?: string[];
  // What a task becomes here: "list-item" on a list's page.
  taskKind?: "task" | "list-item";
  onAdded?: (title: string, categories: string[]) => void;
};

export function QuickAdd({ placeholder = "Add a task, note or link…", categories, taskKind, onAdded }: Props) {
  const { text, setText, trimmed, mode, setMode, dueDate, setDueDate, saving, suggestions, mentions, submit } = useQuickAdd({ categories, taskKind, onAdded });

  // Enter saves; Shift+Enter adds a line.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentions.onKeyDown(e)) return;
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submit();
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="card-shadow space-y-2.5 rounded-2xl border border-line bg-card p-2.5 transition-colors focus-within:border-accent/60"
    >
      <div className="relative flex items-start gap-2">
        <textarea
          ref={mentions.field}
          {...mentions.fieldProps}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            mentions.onTyped(e);
          }}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          rows={1}
          className="field-sizing-content max-h-60 min-h-9.5 min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-title outline-none placeholder:text-faint"
        />
        <Segmented
          label="Type"
          value={mode}
          onChange={setMode}
          compactLabels
          className="shrink-0"
          options={[
            { value: "task", label: "Task", icon: <CheckSquare className="size-3.5" /> },
            { value: "note", label: "Note", icon: <StickyNote className="size-3.5" /> },
          ]}
        />
        <Button type="submit" specular disabled={!trimmed || saving}>
          <Plus className="size-4" />
          Add
        </Button>
        <MentionMenu mentions={mentions} />
      </div>

      {/* Only after turning a phone, whose Add has dates. */}
      {dueDate && mode === "task" && (
        <Button variant="soft" size="xs" onClick={() => setDueDate("")} aria-label="Remove the due date">
          Due {formatDueLabel(dueDate)}
          <X className="size-3" />
        </Button>
      )}

      {suggestions && trimmed && (
        <CategoryChips
          scores={suggestions.scores}
          visible={suggestions.visible}
          isSelected={suggestions.isSelected}
          onToggle={suggestions.toggle}
          onAdd={suggestions.add}
          jevStatus={suggestions.jevStatus}
          jevError={suggestions.jevError}
          emptyHint="No category selected. It will go to the Inbox. Type @ to pick one."
        />
      )}
    </form>
  );
}
