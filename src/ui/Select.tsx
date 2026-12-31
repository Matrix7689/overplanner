import * as RadixSelect from "@radix-ui/react-select";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { tv } from "tailwind-variants";
import { useBackLayer } from "../lib/useBackLayer";
import { GlideHighlight } from "./reactbits/GlideHighlight";

// Radix doesn't allow an item with an empty value, so "" maps to this inside.
const EMPTY = "__empty__";

// `marker` is drawn before the label in the list, such as a category's icon.
export type SelectOption = { value: string; label: string; marker?: ReactNode; icon?: LucideIcon; indent?: boolean };

const trigger = tv({
  base: "group inline-flex max-w-full items-center justify-between gap-1.5 border border-line bg-surface text-body transition-colors hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent data-[placeholder]:text-caption",
  variants: {
    size: {
      xs: "h-7 rounded-full px-2.5 text-xs max-md:h-11 max-md:px-3.5",
      sm: "h-8 rounded-lg px-2.5 text-xs max-md:h-11 max-md:text-sm",
    },
  },
  defaultVariants: { size: "sm" },
});

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  label: string;
  // Shown when value is "" and no option has that value (a "+ Add" style picker).
  placeholder?: string;
  size?: "xs" | "sm";
  // Options with icons: show just the chosen one's icon where there's little room.
  iconOnlyOnPhones?: boolean;
  className?: string;
};

export function Select({ value, onChange, options, label, placeholder, size, iconOnlyOnPhones, className }: Props) {
  const Icon = options.find((o) => o.value === value)?.icon;
  const [open, setOpen] = useState(false);
  useBackLayer(open, () => setOpen(false));
  const hasEmptyOption = options.some((o) => o.value === "");
  return (
    <RadixSelect.Root
      open={open}
      onOpenChange={setOpen}
      value={value === "" ? (hasEmptyOption ? EMPTY : "") : value}
      onValueChange={(v) => onChange(v === EMPTY ? "" : v)}
    >
      <RadixSelect.Trigger aria-label={label} className={trigger({ size, className })}>
        {Icon && <Icon className="size-3.5 shrink-0 text-caption" aria-hidden />}
        <span className={`truncate ${iconOnlyOnPhones ? "hidden sm:inline sm:flex-1 sm:text-left" : ""}`}>
          <RadixSelect.Value placeholder={placeholder} />
        </span>
        <RadixSelect.Icon>
          <ChevronDown className="size-3.5 shrink-0 text-caption transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-data-[state=open]:rotate-180" />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={6}
          className="pop-shadow data-[state=open]:animate-menu-pop z-[60] origin-(--radix-select-content-transform-origin) max-h-72 min-w-(--radix-select-trigger-width) overflow-hidden rounded-xl border border-line bg-surface"
        >
          <RadixSelect.Viewport className="p-1">
            <GlideHighlight>
              {options.map((o) => (
                <RadixSelect.Item
                  key={o.value || EMPTY}
                  value={o.value || EMPTY}
                  className={`flex cursor-default items-center gap-2 rounded-lg py-1.5 pr-7 text-sm text-body max-md:min-h-11 outline-none select-none data-[highlighted]:text-title data-[state=checked]:font-medium ${
                    o.indent ? "pl-6" : "pl-2.5"
                  } relative`}
                >
                  {o.marker}
                  {o.icon && <o.icon className="size-4 shrink-0 text-caption" aria-hidden />}
                  <RadixSelect.ItemText>{o.label}</RadixSelect.ItemText>
                  <RadixSelect.ItemIndicator className="absolute right-2">
                    <Check className="size-3.5 text-accent" />
                  </RadixSelect.ItemIndicator>
                </RadixSelect.Item>
              ))}
            </GlideHighlight>
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}
