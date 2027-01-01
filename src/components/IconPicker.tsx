import * as Dialog from "@radix-ui/react-dialog";
import { Search, Sparkles, X } from "lucide-react";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { iconLabel, searchIcons, suggestIcon, type IconName } from "../../shared/categoryIcons";
import type { CategoryDef } from "../../shared/types";
import { ICONS } from "../lib/categoryIcons";
import { useBackLayer } from "../lib/useBackLayer";
import { useStore } from "../store/useStore";
import { Button } from "../ui/Button";
import { CategoryIcon } from "./CategoryIcon";

type Props = {
  value: string; // may be blank or a name this version doesn't know
  suggested: IconName;
  onPick: (icon: IconName) => void;
  onUseSuggested: () => void;
  disabled?: boolean;
};

// Search and a grouped grid. The grid is one Tab stop: arrow keys move in it
// by position, so they work at any width and across groups.
export function IconPicker({ value, suggested, onPick, onUseSuggested, disabled }: Props) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState<IconName | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const groups = useMemo(() => searchIcons(query), [query]);
  const shown = groups.flatMap((g) => g.icons);
  const tabStop = [focused, value].find((name) => shown.some((s) => s === name)) ?? shown[0];
  const Suggested = ICONS[suggested];

  const move = (e: KeyboardEvent) => {
    const buttons = [...(grid.current?.querySelectorAll<HTMLButtonElement>("[role=option]") ?? [])];
    const at = buttons.indexOf(e.target as HTMLButtonElement);
    if (at < 0) return;
    let to: HTMLButtonElement | undefined;
    if (e.key === "ArrowRight") to = buttons[at + 1];
    else if (e.key === "ArrowLeft") to = buttons[at - 1];
    else if (e.key === "Home") to = buttons[0];
    else if (e.key === "End") to = buttons.at(-1);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") to = nextRow(buttons, at, e.key === "ArrowDown");
    else return;
    e.preventDefault(); // or the arrow would also scroll
    to?.focus();
  };

  return (
    <div className="rounded-xl border border-line">
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-2">
        <label className="flex min-w-40 flex-1 max-md:min-w-[min(100%,10rem)] items-center gap-2 rounded-lg border border-line px-2.5 focus-within:border-accent">
          <Search className="size-4 shrink-0 text-caption" aria-hidden />
          <input
            type="search"
            aria-label="Search icons"
            placeholder="Search icons"
            value={query}
            autoComplete="off"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault(); // it's inside the category's form
              if (e.key === "ArrowDown") {
                e.preventDefault();
                grid.current?.querySelector<HTMLButtonElement>("[tabindex='0']")?.focus();
              }
            }}
            className="w-full min-w-0 bg-transparent py-1.5 text-sm max-md:h-11 text-title outline-none placeholder:text-faint"
          />
        </label>
        <Button variant="soft" size="sm" onClick={onUseSuggested} disabled={disabled} className="max-md:h-auto max-md:min-h-11 max-md:max-w-full max-md:shrink max-md:whitespace-normal">
          <Sparkles className="size-3.5" />
          Use suggested
          <Suggested className="size-4" role="img" aria-label={iconLabel(suggested)} />
        </Button>
      </div>

      {groups.length === 0 ? (
        <p className="px-3 py-6 text-center text-sm text-caption" role="status">
          No icon matches “{query.trim()}”.{" "}
          <button type="button" onClick={() => setQuery("")} className="underline hover:text-title max-md:py-3">
            Clear search
          </button>
        </p>
      ) : (
        <div ref={grid} role="listbox" aria-label="Icons" onKeyDown={move} className="relative max-h-64 overflow-y-auto p-2">
          {groups.map((g) => (
            <div key={g.label} role="group" aria-label={g.label}>
              <p className="px-1 pt-1.5 pb-1 text-[11px] font-medium max-md:text-xs tracking-wide text-faint uppercase" aria-hidden>
                {g.label}
              </p>
              <div className="flex flex-wrap gap-0.5" role="presentation">
                {g.icons.map((name) => {
                  const Icon = ICONS[name];
                  return (
                    <button
                      key={name}
                      type="button"
                      role="option"
                      aria-selected={name === value}
                      aria-label={iconLabel(name)}
                      title={iconLabel(name)}
                      tabIndex={name === tabStop ? 0 : -1}
                      disabled={disabled}
                      onFocus={() => setFocused(name)}
                      onClick={() => onPick(name)}
                      className="flex size-11 items-center justify-center rounded-lg text-body transition-colors hover:bg-soft hover:text-title focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent aria-selected:bg-soft aria-selected:text-title aria-selected:ring-2 aria-selected:ring-accent aria-selected:ring-inset pointer-fine:size-9"
                    >
                      <Icon className="size-5" aria-hidden />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// The button nearest above or below, by where they are on screen.
function nextRow(buttons: HTMLButtonElement[], at: number, down: boolean): HTMLButtonElement | undefined {
  const { offsetTop: top, offsetLeft: left } = buttons[at];
  const beyond = buttons.filter((b) => (down ? b.offsetTop > top : b.offsetTop < top));
  const row = (down ? beyond[0] : beyond.at(-1))?.offsetTop;
  return beyond
    .filter((b) => b.offsetTop === row)
    .sort((a, b) => Math.abs(a.offsetLeft - left) - Math.abs(b.offsetLeft - left))[0];
}

// The same picker on its own, from a category's page. Picking saves at once.
export function IconPickerDialog({ category, onClose }: { category: CategoryDef; onClose: () => void }) {
  const updateCategory = useStore((s) => s.updateCategory);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const suggested = suggestIcon(category);
  const content = useRef<HTMLDivElement>(null);
  const [opener] = useState(() => document.activeElement);
  useBackLayer(true, onClose);

  const pick = async (icon: IconName) => {
    if (icon === category.icon) return onClose();
    setSaving(true);
    setError(null);
    const refused = await updateCategory(category.slug, { icon });
    setSaving(false);
    if (refused) setError(refused);
    else onClose();
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="data-[state=open]:animate-overlay-show fixed inset-0 z-50 bg-(--overlay-bg) backdrop-blur-sm" />
        <Dialog.Content
          ref={content}
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            if (opener instanceof HTMLElement) opener.focus();
          }}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            // Ready to type, except on touch, where that opens the keyboard over the icons.
            const typing = window.matchMedia("(pointer: fine)").matches;
            content.current?.querySelector<HTMLElement>(typing ? "input" : "[role=option][tabindex='0']")?.focus();
          }}
          className="pop-shadow data-[state=open]:animate-content-show fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-line bg-surface p-4"
        >
          <div className="mb-3 flex items-center gap-3">
            <CategoryIcon category={category} size="lg" />
            <Dialog.Title className="min-w-0 flex-1 truncate text-base font-semibold text-title">Icon for {category.name}</Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className="rounded-lg bg-line p-2 text-title max-md:flex max-md:size-11 max-md:items-center max-md:justify-center transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:hover:brightness-125"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <IconPicker value={category.icon} suggested={suggested} disabled={saving} onPick={(i) => void pick(i)} onUseSuggested={() => void pick(suggested)} />
          {error && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {error}
            </p>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
