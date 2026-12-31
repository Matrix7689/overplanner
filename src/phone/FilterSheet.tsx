import { useState, type ReactNode } from "react";
import { categoryOption } from "../components/CategoryIcon";
import { FILTER_KEYS, SOURCES } from "../lib/useItemSearch";
import { useStore } from "../store/useStore";
import { Button } from "../ui/Button";
import { Select } from "../ui/Select";
import { Sheet } from "./Sheet";

type Props = { params: URLSearchParams; onApply: (next: URLSearchParams) => void; onClose: () => void };

// Browse's filters. They apply together, with the button; Back drops them.
export function FilterSheet({ params, onApply, onClose }: Props) {
  const categories = useStore((s) => s.categories);
  const [draft, setDraft] = useState(params);
  const get = (key: string) => draft.get(key) ?? "";
  const set = (key: string) => (value: string) => {
    const next = new URLSearchParams(draft);
    if (value) next.set(key, value);
    else next.delete(key);
    setDraft(next);
  };
  const clear = () => {
    const next = new URLSearchParams(draft);
    for (const key of FILTER_KEYS) next.delete(key);
    setDraft(next);
  };
  const date = "h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-2.5 text-base text-body outline-none focus:border-accent";

  return (
    <Sheet title="Filters" onClose={onClose}>
      <div className="space-y-3">
        <Field label="Type">
          <Select
            label="Type"
            value={get("kind")}
            onChange={set("kind")}
            className="w-full"
            options={[
              { value: "", label: "Tasks and notes" },
              { value: "task", label: "Tasks" },
              { value: "note", label: "Notes" },
            ]}
          />
        </Field>
        <Field label="Status">
          <Select
            label="Status"
            value={get("status")}
            onChange={set("status")}
            className="w-full"
            options={[
              { value: "", label: "Any status" },
              { value: "open", label: "Open tasks" },
              { value: "done", label: "Done tasks" },
              { value: "active", label: "Active notes" },
              { value: "archived", label: "Archived notes" },
            ]}
          />
        </Field>
        <Field label="Category">
          <Select
            label="Category"
            value={get("category")}
            onChange={set("category")}
            className="w-full"
            options={[{ value: "", label: "All categories" }, ...categories.map(categoryOption)]}
          />
        </Field>
        <Field label="Source">
          <Select label="Source" value={get("source")} onChange={set("source")} className="w-full" options={[{ value: "", label: "Any source" }, ...SOURCES]} />
        </Field>
        <Field label="Due from">
          <input type="date" aria-label="Due from" value={get("dueFrom")} onChange={(e) => set("dueFrom")(e.target.value)} className={date} />
        </Field>
        <Field label="Due to">
          <input type="date" aria-label="Due to" value={get("dueTo")} onChange={(e) => set("dueTo")(e.target.value)} className={date} />
        </Field>
      </div>
      <div className="mt-5 flex gap-2">
        <Button variant="outlined" onClick={clear} className="flex-1">
          Clear
        </Button>
        <Button onClick={() => onApply(draft)} className="flex-1">
          Show results
        </Button>
      </div>
    </Sheet>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 shrink-0 text-sm text-caption" aria-hidden>
        {label}
      </span>
      <div className="flex min-w-0 flex-1">{children}</div>
    </div>
  );
}
