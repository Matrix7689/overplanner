import * as Dialog from "@radix-ui/react-dialog";
import { ChevronRight, Copy, Pin, PinOff, Plus, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ChecklistEntry, Item } from "../../shared/types";
import { CategoryIcon } from "../components/CategoryIcon";
import { LazyMarkdown as Markdown } from "../components/LazyMarkdown";
import { COPY_LABELS, itemAsText, useCopy } from "../lib/clipboard";
import { formatDueLabel } from "../lib/dates";
import { newId } from "../lib/id";
import { toast } from "../lib/toasts";
import { useBackLayer } from "../lib/useBackLayer";
import { useItemDraft } from "../lib/useItemDraft";
import { useStore } from "../store/useStore";
import { Button } from "../ui/Button";
import { Checkbox } from "../ui/Checkbox";
import { confirmDialog } from "../ui/Confirm";
import { Segmented } from "../ui/Segmented";
import { CategorySheet } from "./CategorySheet";
import { DateButton } from "./DateButton";
import { GrowingText } from "./GrowingText";
import { InlineError } from "./InlineError";
import { useReturnFocus } from "./useReturnFocus";

const FOCUS = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";
const ICON_BUTTON = `flex size-11 shrink-0 items-center justify-center rounded-xl ${FOCUS}`;

// Reloading the page brings back the open item, without its unsaved edits.
const EDITING_KEY = "overplanner-phone-editing";
let watching = false;
export function reopenEditor() {
  if (watching) return; // once per page load, not each time the phone is turned
  watching = true;
  try {
    let wanted = sessionStorage.getItem(EDITING_KEY);
    const follow = () => {
      const { status, items, editingId, openEditor } = useStore.getState();
      if (status !== "ready") return;
      if (wanted && !editingId && items.some((it) => it.id === wanted)) openEditor(wanted);
      wanted = null;
      const open = useStore.getState().editingId;
      if (open) sessionStorage.setItem(EDITING_KEY, open);
      else sessionStorage.removeItem(EDITING_KEY);
    };
    follow();
    useStore.subscribe((now, before) => {
      if (now.editingId !== before.editingId || now.status !== before.status) follow();
    });
  } catch {
    // Storage can be blocked.
  }
}

export function EditScreen({ keyboard }: { keyboard: boolean }) {
  const editingId = useStore((s) => s.editingId);
  const item = useStore((s) => s.items.find((it) => it.id === s.editingId));
  const close = useStore((s) => s.closeEditor);

  // Deleting it here closes the editor too, so this was somewhere else.
  useEffect(() => {
    if (!editingId || item) return;
    close();
    toast("This was deleted on another device.");
  }, [editingId, item, close]);

  if (!item) return null;
  return <Editor key={item.id} item={item} keyboard={keyboard} onClose={close} />;
}

function Editor({ item, keyboard, onClose }: { item: Item; keyboard: boolean; onClose: () => void }) {
  const updateItem = useStore((s) => s.updateItem);
  const setStatus = useStore((s) => s.setStatus);
  const { draft, set, patch, dirty, valid } = useItemDraft(item, "opened");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const { state: copyState, copy } = useCopy();
  const returnFocus = useReturnFocus();

  const note = draft.kind === "note";
  const finished = item.status === "done" || item.status === "archived";

  const requestClose = async () => {
    if (saving) return;
    if (dirty && !(await confirmDialog({ title: "Discard your changes?", confirmLabel: "Discard", danger: true }))) return;
    onClose();
  };
  useBackLayer(true, () => void requestClose());

  const send = async (status?: "open" | "done" | "active" | "archived") => {
    if (saving || (!status && !dirty)) return;
    if (!valid) {
      setError("A task needs a title.");
      return;
    }
    setSaving(true);
    setError(null);
    const saved = await updateItem(item.id, status ? { ...patch, status } : patch, setError);
    setSaving(false);
    if (saved) onClose();
  };

  const remove = async () => {
    const ok = await confirmDialog({
      title: `Delete "${item.title || "this note"}"?`,
      description: "This can't be undone.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    setSaving(true);
    setError(null);
    await setStatus(item.id, "deleted", setError); // closes this when it worked
    setSaving(false);
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && void requestClose()}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            // Not a field: the keyboard would cover half the screen.
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
          onCloseAutoFocus={returnFocus}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) void send();
          }}
          className="data-[state=open]:animate-content-show fixed inset-x-0 top-0 bottom-(--keyboard,0px) z-50 flex flex-col bg-page pt-[env(safe-area-inset-top)] outline-none"
        >
          <Dialog.Title className="sr-only">{note ? "Edit note" : "Edit task"}</Dialog.Title>
          <div className="flex items-center justify-between px-2 py-1.5">
            <Button variant="ghost" onClick={() => void requestClose()}>
              Cancel
            </Button>
            <Button onClick={() => void send()} disabled={saving || !dirty || !valid}>
              Save
            </Button>
          </div>

          <div className="relative min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 pt-2 pb-6">
            <GrowingText
              value={draft.title}
              onChange={(e) => set({ title: e.target.value.replace(/\s*\n\s*/g, " ") })}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) e.preventDefault();
              }}
              enterKeyHint="done"
              placeholder={note ? "Title (optional)" : "Task"}
              aria-label="Title"
              className="rounded-lg py-1 text-2xl leading-8 font-bold tracking-tight text-title"
            />

            <div className="card-shadow divide-y divide-line rounded-2xl border border-line bg-card">
              {!note && (
                <Row label="Due">
                  <DateButton label="Due date" value={draft.dueDate} onChange={(dueDate) => set({ dueDate })} className="rounded-lg px-2">
                    <span className={`text-base ${draft.dueDate ? "font-semibold text-title" : "text-caption"}`}>
                      {draft.dueDate ? formatDueLabel(draft.dueDate) : "No date"}
                    </span>
                  </DateButton>
                  {draft.dueDate && (
                    <button type="button" aria-label="Clear the due date" onClick={() => set({ dueDate: "" })} className={`${ICON_BUTTON} -mr-2 text-caption`}>
                      <X className="size-4.5" />
                    </button>
                  )}
                </Row>
              )}
              <CategoryRow slugs={draft.categories} onOpen={() => setPicking(true)} />
              <Row label="Tags">
                <input
                  value={draft.tags}
                  onChange={(e) => set({ tags: e.target.value })}
                  placeholder="comma, separated"
                  aria-label="Tags"
                  enterKeyHint="done"
                  className="min-h-11 min-w-0 flex-1 basis-32 rounded-lg bg-transparent px-2 text-right text-base text-title outline-none placeholder:text-faint"
                />
              </Row>
              <Row label="Type">
                <Segmented
                  label="Type"
                  value={note ? "note" : "task"}
                  onChange={(v) => set({ kind: v === "note" ? "note" : item.kind === "list-item" ? "list-item" : "task" })}
                  options={[
                    { value: "task", label: "Task" },
                    { value: "note", label: "Note" },
                  ]}
                />
              </Row>
            </div>

            <TextField note={note} text={draft.text} onChange={(text) => set({ text })} />
            <Steps entries={draft.checklist} onChange={(checklist) => set({ checklist })} />

            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <Button variant="ghost" className="-ml-3 px-3" onClick={() => void copy(itemAsText(draft))}>
                <Copy className="size-4" aria-hidden />
                <span role="status">{copyState === "idle" ? "Copy text" : COPY_LABELS[copyState]}</span>
              </Button>
              <span className="text-xs text-caption">Created {new Date(item.createdAt).toLocaleDateString()}</span>
            </div>
          </div>

          {error && <InlineError className="mx-4 mb-3">{error}</InlineError>}

          {!keyboard && (
            <div className="flex gap-2 border-t border-line bg-surface px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
              {(item.kind === "note") === note ? (
                <Button className="min-w-0 flex-1 max-md:h-12" disabled={saving} onClick={() => void send(note ? (finished ? "active" : "archived") : finished ? "open" : "done")}>
                  {note ? (finished ? "Unarchive" : "Archive") : finished ? "Mark as open" : "Mark as done"}
                </Button>
              ) : (
                <p className="flex-1 self-center text-xs text-caption">Will be saved as a {note ? "note" : "task"}.</p>
              )}
              <Button
                variant="outlined"
                aria-label="Pin"
                aria-pressed={draft.pinned}
                onClick={() => set({ pinned: !draft.pinned })}
                className={`w-13 px-0 max-md:h-12 ${draft.pinned ? "border-accent text-accent" : ""}`}
              >
                {draft.pinned ? <PinOff className="size-5" /> : <Pin className="size-5" />}
              </Button>
              <Button variant="outlined" aria-label="Delete" disabled={saving} onClick={() => void remove()} className="w-13 px-0 text-danger max-md:h-12">
                <Trash2 className="size-5" />
              </Button>
            </div>
          )}

          {picking && (
            <CategorySheet
              title="Categories"
              selected={draft.categories}
              allowNone
              action={(slugs) => (slugs.length === 0 ? "No category" : "Done")}
              onDone={(categories) => {
                set({ categories });
                setPicking(false);
              }}
              onClose={() => setPicking(false)}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-14 flex-wrap items-center gap-x-2 py-1.5 pr-2 pl-4">
      <span className="text-base text-caption" aria-hidden>
        {label}
      </span>
      <div className="flex min-w-0 flex-1 basis-40 items-center justify-end">{children}</div>
    </div>
  );
}

function CategoryRow({ slugs, onOpen }: { slugs: string[]; onOpen: () => void }) {
  const categories = useStore((s) => s.categories);
  return (
    <button type="button" onClick={onOpen} className={`flex min-h-14 w-full flex-wrap items-center gap-x-3 gap-y-1 py-2 pr-3 pl-4 text-left text-base ${FOCUS}`}>
      <span className="text-caption">Categories</span>
      <span className="flex min-w-0 flex-1 basis-32 flex-wrap items-center justify-end gap-x-3 gap-y-1 font-semibold text-title">
        {slugs.length === 0 && <span className="font-normal text-caption">None: in the Inbox</span>}
        {slugs.map((slug) => {
          const c = categories.find((x) => x.slug === slug);
          return (
            <span key={slug} className="inline-flex min-w-0 items-center gap-1.5">
              {c && <CategoryIcon category={c} />}
              <span className="min-w-0 break-words">{c?.name ?? slug}</span>
            </span>
          );
        })}
      </span>
      <ChevronRight className="size-4.5 shrink-0 text-caption" aria-hidden />
    </button>
  );
}

const BOX = "rounded-2xl border border-line bg-card";

function TextField({ note, text, onChange }: { note: boolean; text: string; onChange: (text: string) => void }) {
  const [preview, setPreview] = useState(false);
  const showPreview = note && preview;
  return (
    <div>
      {note && (
        <Segmented
          label="Body"
          value={preview ? "preview" : "write"}
          onChange={(v) => setPreview(v === "preview")}
          className="mb-2"
          options={[
            { value: "write", label: "Write" },
            { value: "preview", label: "Preview" },
          ]}
        />
      )}
      {showPreview ? (
        <div className={`${BOX} min-h-30 p-4`}>{text.trim() ? <Markdown>{text}</Markdown> : <p className="text-sm text-caption">Nothing to preview.</p>}</div>
      ) : (
        <div className={`${BOX} focus-within:border-accent`}>
          <GrowingText
            value={text}
            onChange={(e) => onChange(e.target.value)}
            placeholder={note ? "Write your note. Markdown works." : "Add details"}
            aria-label={note ? "Body" : "Details"}
            className="min-h-30 rounded-2xl p-4 text-base text-title"
          />
        </div>
      )}
    </div>
  );
}

function Steps({ entries, onChange }: { entries: ChecklistEntry[]; onChange: (entries: ChecklistEntry[]) => void }) {
  const [text, setText] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const update = (id: string, p: Partial<ChecklistEntry>) => onChange(entries.map((e) => (e.id === id ? { ...e, ...p } : e)));
  const add = () => {
    if (!text.trim()) return;
    onChange([...entries, { id: newId(), text: text.trim(), checked: false }]);
    setText("");
  };

  return (
    <section>
      <h3 className="text-base font-semibold text-title">
        Checklist{entries.length > 0 && ` (${entries.filter((e) => e.checked).length}/${entries.length})`}
      </h3>
      <ul className="mt-1">
        {entries.map((entry) => (
          <li key={entry.id} className="flex items-center gap-3 pl-1">
            <Checkbox checked={entry.checked} onChange={(checked) => update(entry.id, { checked })} label={`${entry.checked ? "Uncheck" : "Check"} ${entry.text}`} />
            <input
              value={entry.text}
              onChange={(e) => update(entry.id, { text: e.target.value })}
              aria-label="Step"
              enterKeyHint="done"
              className={`min-h-11 min-w-0 flex-1 rounded-lg bg-transparent px-1 text-base outline-none ${entry.checked ? "text-faint line-through" : "text-title"}`}
            />
            <button type="button" aria-label={`Remove ${entry.text}`} onClick={() => onChange(entries.filter((e) => e.id !== entry.id))} className={`${ICON_BUTTON} text-caption`}>
              <X className="size-4.5" />
            </button>
          </li>
        ))}
        <li className="flex items-center gap-3 pl-1">
          <Plus className="size-4.5 shrink-0 text-link" aria-hidden onClick={() => field.current?.focus()} />
          <input
            ref={field}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.ctrlKey || e.metaKey || e.nativeEvent.isComposing) return;
              e.preventDefault();
              add();
            }}
            // Tapping Save or Done keeps a step that wasn't confirmed with Enter.
            onBlur={add}
            placeholder="Add a step"
            aria-label="Add a step"
            enterKeyHint="enter"
            className="min-h-11 min-w-0 flex-1 rounded-lg bg-transparent px-1 text-base text-title outline-none placeholder:text-link"
          />
        </li>
      </ul>
    </section>
  );
}
