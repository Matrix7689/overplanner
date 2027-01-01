import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { CategoryDef } from "../../../shared/types";
import { CategoryEditor } from "../../components/CategoryEditor";
import { CategoryIcon } from "../../components/CategoryIcon";
import { useStore } from "../../store/useStore";
import { Branches } from "../../ui/Branches";
import { Button } from "../../ui/Button";
import { confirmDialog } from "../../ui/Confirm";
import { Section } from "./parts";

export function CategoriesSection() {
  const categories = useStore((s) => s.categories);
  const items = useStore((s) => s.items);
  const deleteCategory = useStore((s) => s.deleteCategory);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const editingCategory = categories.find((c) => c.slug === editing);

  const remove = async (c: CategoryDef) => {
    const inCategory = items.filter((it) => it.categories.includes(c.slug));
    const toInbox = inCategory.filter((it) => it.categories.length === 1).length;
    const others = inCategory.length - toInbox;
    const plural = (n: number) => `${n} item${n === 1 ? "" : "s"}`;
    const fate = [
      toInbox > 0 ? `${plural(toInbox)} will move to the Inbox` : "",
      others > 0 ? `${plural(others)} will stay in ${others === 1 ? "its" : "their"} other categories` : "",
    ].filter(Boolean);
    const ok = await confirmDialog({
      title: `Delete "${c.name}"?`,
      description:
        inCategory.length === 0
          ? "It has no items. This removes it from categories.json."
          : `No items are deleted: ${fate.join(" and ")}. This removes the category from categories.json.`,
      confirmLabel: "Delete category",
      danger: true,
    });
    if (ok) await deleteCategory(c.slug);
  };

  const row = (c: CategoryDef) => {
    const hasChildren = categories.some((other) => other.parent === c.slug);
    return (
      <div className="flex items-start gap-3 max-md:flex-wrap">
        <span className="shrink-0" {...(c.parent ? { "data-branch": true } : { "data-branch-root": true })}>
          <CategoryIcon category={c} size="md" />
        </span>
        <div className="min-w-0 flex-1 max-md:min-w-24">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-medium text-title">{c.name}</span>
            <span className="font-mono text-[11px] text-faint max-md:text-xs">{c.slug}</span>
            {(c.parent || c.kind === "list") && (
              <span className="rounded bg-soft px-1.5 py-0.5 text-[10px] text-caption max-md:text-xs">{c.parent ? "Subcategory" : "List"}</span>
            )}
            {!c.showOnDashboard && <span className="rounded bg-soft px-1.5 py-0.5 text-[10px] text-caption max-md:text-xs">Not on Dashboard</span>}
            {!c.suggest && <span className="rounded bg-soft px-1.5 py-0.5 text-[10px] text-caption max-md:text-xs">Manual only</span>}
          </p>
          {c.description && <p className="mt-0.5 line-clamp-2 text-xs text-caption">{c.description}</p>}
          {c.keywords.length > 0 && <p className="mt-0.5 truncate text-xs text-faint">{c.keywords.join(", ")}</p>}
        </div>
        <div className="flex shrink-0 gap-1.5 max-md:ml-auto">
          <button
            type="button"
            aria-label={`Edit ${c.name}`}
            title="Edit"
            onClick={() => setEditing(c.slug)}
            className="rounded-lg bg-soft p-2 text-body max-md:flex max-md:size-11 max-md:items-center max-md:justify-center transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:brightness-125"
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            aria-label={`Delete ${c.name}`}
            title={hasChildren ? "Delete or move its subcategories first" : "Delete"}
            disabled={hasChildren}
            onClick={() => void remove(c)}
            className="rounded-lg bg-danger-soft p-2 text-danger max-md:flex max-md:size-11 max-md:items-center max-md:justify-center transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-45 dark:hover:brightness-125"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <Section title="Categories" description="Saved in data/categories.json. Deleting a category never deletes its items.">
      <div className="mb-4 flex justify-end">
        <Button size="sm" onClick={() => setAdding(true)}>
          <Plus className="size-4" />
          Add category
        </Button>
      </div>
      <ul className="divide-y divide-line">
        {categories
          .filter((c) => c.parent === null)
          .map((top) => {
            const children = categories.filter((c) => c.parent === top.slug);
            return (
              <li key={top.slug} className="py-3 first:pt-0 last:pb-0">
                {children.length === 0 ? (
                  row(top)
                ) : (
                  <Branches trunkX={14} endX={34}>
                    {row(top)}
                    <ul className="pl-9">
                      {children.map((c) => (
                        <li key={c.slug} className="mt-3 border-t border-line pt-3">
                          {row(c)}
                        </li>
                      ))}
                    </ul>
                  </Branches>
                )}
              </li>
            );
          })}
      </ul>
      {editingCategory && <CategoryEditor category={editingCategory} onClose={() => setEditing(null)} />}
      {adding && <CategoryEditor onClose={() => setAdding(false)} />}
    </Section>
  );
}
