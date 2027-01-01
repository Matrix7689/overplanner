import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { isIconName, suggestIcon } from "../../shared/categoryIcons";
import type { CategoryDef } from "../../shared/types";
import { normalizeHex } from "../lib/palette";
import { useBackLayer } from "../lib/useBackLayer";
import { useStore } from "../store/useStore";
import { Button } from "../ui/Button";
import { Switch } from "../ui/Switch";
import { confirmDialog } from "../ui/Confirm";
import { Segmented } from "../ui/Segmented";
import { Select } from "../ui/Select";
import { CategoryIcon, categoryOption } from "./CategoryIcon";
import { IconPicker } from "./LazyIconPicker";

const splitKeywords = (text: string) => [...new Set(text.split(",").map((k) => k.trim()).filter(Boolean))];

// Adds or edits one entry of data/categories.json; without a category it adds a
// new one. The ID isn't editable: it names the category's data file and every
// item refers to it.
export function CategoryEditor({
  category,
  newKind = "category",
  onClose,
}: {
  category?: CategoryDef;
  newKind?: CategoryDef["kind"];
  onClose: () => void;
}) {
  const categories = useStore((s) => s.categories);
  const addCategory = useStore((s) => s.addCategory);
  const updateCategory = useStore((s) => s.updateCategory);

  const start = category ?? {
    name: "",
    description: "",
    color: "#a88462",
    icon: null,
    kind: newKind,
    parent: null,
    keywords: [],
    showOnDashboard: true,
    suggest: true,
  };

  const [name, setName] = useState(start.name);
  const [description, setDescription] = useState(start.description);
  const [color, setColor] = useState(start.color);
  // Null while a new category's icon follows the suggestion.
  const [picked, setPicked] = useState<string | null>(start.icon);
  const [pickingIcon, setPickingIcon] = useState(false);
  const changeIcon = useRef<HTMLButtonElement>(null);
  const [kind, setKind] = useState(start.kind);
  const [parent, setParent] = useState(start.parent ?? "");
  const [keywords, setKeywords] = useState(start.keywords.join(", "));
  const [showOnDashboard, setShowOnDashboard] = useState(start.showOnDashboard);
  const [suggest, setSuggest] = useState(start.suggest);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const hasChildren = categories.some((c) => c.parent === category?.slug);
  const parents = categories.filter((c) => c.parent === null && c.slug !== category?.slug);
  const hex = normalizeHex(color);

  const iconKind = parents.find((c) => c.slug === parent)?.kind ?? kind;
  const suggested = suggestIcon({ slug: category?.slug, name, kind: iconKind, keywords: splitKeywords(keywords) });
  const icon = picked ?? suggested;
  const closeIcons = () => {
    setPickingIcon(false);
    changeIcon.current?.focus();
  };

  const patch = {
    name: name.trim(),
    description: description.trim(),
    color: hex ?? start.color,
    // Left out when unchanged: an icon this version doesn't know would be refused.
    ...(icon !== start.icon && isIconName(icon) ? { icon } : {}),
    kind,
    parent: parent || null,
    keywords: splitKeywords(keywords),
    showOnDashboard,
    suggest,
  };
  const dirty =
    patch.name !== start.name ||
    patch.description !== start.description.trim() ||
    (hex ?? "") !== start.color.toLowerCase() ||
    picked !== start.icon ||
    (!patch.parent && kind !== start.kind) ||
    patch.parent !== start.parent ||
    patch.keywords.join("\n") !== start.keywords.join("\n") ||
    showOnDashboard !== start.showOnDashboard ||
    suggest !== start.suggest;

  const requestClose = async () => {
    if (dirty && !(await confirmDialog({ title: "Discard your changes?", confirmLabel: "Discard", danger: true }))) return;
    onClose();
  };

  useBackLayer(true, () => void requestClose());
  useBackLayer(pickingIcon, closeIcons);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (category && !dirty) return onClose();
    if (!patch.name) return setError("A category needs a name.");
    if (!hex) return setError("Use a HEX color like #A88462.");
    setSaving(true);
    const refused = category ? await updateCategory(category.slug, patch) : await addCategory(patch);
    setSaving(false);
    if (refused) setError(refused);
    else onClose();
  };

  const input = "w-full rounded-lg border border-line bg-transparent px-3 py-2 text-sm text-title outline-none placeholder:text-faint focus:border-accent";

  return (
    <Dialog.Root open onOpenChange={(open) => !open && void requestClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="data-[state=open]:animate-overlay-show fixed inset-0 z-50 bg-(--overlay-bg) backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          onEscapeKeyDown={(e) => {
            if (!pickingIcon) return;
            e.preventDefault(); // Escape closes the icons first, then the dialog
            closeIcons();
          }}
          className="pop-shadow data-[state=open]:animate-content-show fixed inset-0 z-50 flex flex-col bg-surface max-md:bottom-(--keyboard,0px) max-md:pt-[env(safe-area-inset-top)] md:inset-auto md:top-1/2 md:left-1/2 md:max-h-[90vh] md:w-[calc(100vw-3rem)] md:max-w-xl md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl md:border md:border-line"
        >
          <form onSubmit={(e) => void save(e)} className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <Dialog.Title className="text-base font-semibold text-title">
                {category ? `Edit ${category.name}` : kind === "list" && !parent ? "Add list" : "Add category"}
              </Dialog.Title>
              <button
                type="button"
                aria-label="Close"
                onClick={() => void requestClose()}
                className="rounded-lg bg-line p-2 text-title max-md:flex max-md:size-11 max-md:items-center max-md:justify-center transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:brightness-125"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              <Field label="Name">
                <input value={name} maxLength={60} autoFocus={!category} onChange={(e) => setName(e.target.value)} className={input} />
              </Field>

              {category && (
                <Field label="ID" hint="Fixed, because item files and links use it.">
                  <p className="font-mono text-sm text-caption">{category.slug}</p>
                </Field>
              )}

              <Field label="Description" hint="JEV reads this when suggesting categories.">
                <textarea value={description} rows={3} onChange={(e) => setDescription(e.target.value)} className={`${input} resize-y`} />
              </Field>

              <div className="flex flex-wrap gap-x-10 gap-y-4">
                <Field label="Color">
                  <div className="flex items-center gap-3 max-md:flex-wrap">
                    <input
                      type="color"
                      aria-label="Color picker"
                      value={hex ?? start.color}
                      onChange={(e) => setColor(e.target.value)}
                      className="size-9 shrink-0 cursor-pointer max-md:size-11 rounded-lg border border-line bg-transparent p-0.5 [&::-webkit-color-swatch]:rounded-md [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
                    />
                    <input
                      aria-label="Color HEX code"
                      aria-invalid={!hex}
                      value={color}
                      maxLength={7}
                      spellCheck={false}
                      autoComplete="off"
                      onChange={(e) => setColor(e.target.value)}
                      onBlur={() => hex && setColor(hex)}
                      className={`w-28 rounded-lg border bg-transparent px-2.5 py-1.5 max-md:h-11 font-mono text-sm text-title uppercase outline-none ${
                        hex ? "border-line focus:border-accent" : "border-danger"
                      }`}
                    />
                  </div>
                </Field>

                <Field label="Icon">
                  <div className="flex h-9 items-center max-md:h-11 gap-3">
                    <CategoryIcon category={{ icon, color: hex ?? start.color, kind: iconKind }} size="lg" />
                    <Button
                      ref={changeIcon}
                      variant="outlined"
                      size="sm"
                      aria-label={pickingIcon ? "Close icons" : "Change icon"}
                      aria-expanded={pickingIcon}
                      onClick={() => setPickingIcon((open) => !open)}
                    >
                      {pickingIcon ? "Close" : "Change"}
                    </Button>
                  </div>
                </Field>
              </div>

              {pickingIcon && (
                <IconPicker
                  value={icon}
                  suggested={suggested}
                  onPick={(name) => {
                    setPicked(name);
                    closeIcons();
                  }}
                  onUseSuggested={() => {
                    setPicked(category ? suggested : null);
                    closeIcons();
                  }}
                />
              )}

              <Field label="Parent" hint={hasChildren ? "It has subcategories, so it stays top level." : undefined}>
                {hasChildren ? (
                  <p className="text-sm text-caption">None (top level)</p>
                ) : (
                  <Select
                    label="Parent"
                    value={parent}
                    onChange={setParent}
                    options={[{ value: "", label: "None (top level)" }, ...parents.map(categoryOption)]}
                  />
                )}
              </Field>

              {!parent && (
                <Field label="Shows under">
                  <Segmented
                    label="Shows under"
                    value={kind}
                    onChange={setKind}
                    options={[
                      { value: "category", label: "Categories" },
                      { value: "list", label: "Lists" },
                    ]}
                  />
                </Field>
              )}

              <Field label="Keywords" hint="Separate with commas. Text containing one suggests this category.">
                <textarea value={keywords} rows={2} onChange={(e) => setKeywords(e.target.value)} className={`${input} resize-y`} />
              </Field>

              <div className="space-y-3">
                <Switch checked={showOnDashboard} onChange={setShowOnDashboard}>
                  Show on the Dashboard
                </Switch>
                <Switch checked={suggest} onChange={setSuggest}>
                  Suggest automatically (off means you only file to it by hand)
                </Switch>
              </div>
            </div>

            <div className="border-t border-line px-5 py-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {error && (
                <p role="alert" className="mb-2 text-sm text-danger">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => void requestClose()}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" specular disabled={saving}>
                  {!category ? "Add" : dirty ? "Save" : "Done"}
                </Button>
              </div>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-caption">{label}</p>
      {children}
      {hint && <p className="mt-1 text-xs text-faint">{hint}</p>}
    </div>
  );
}
