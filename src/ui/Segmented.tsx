import type { ReactNode } from "react";
import { RubberSegment } from "./reactbits/RubberSegment";

export type Segment<T extends string> = { value: T; label: string; icon?: ReactNode };

type Props<T extends string> = {
  value: T;
  onChange: (value: T) => void;
  options: Segment<T>[];
  label: string;
  // Hide labels on small screens, leaving just the icons.
  compactLabels?: boolean;
  className?: string;
};

// A row of mutually exclusive choices, with a raised pill on the current one
// that can also be dragged. One Tab stop; arrow keys change the choice.
export function Segmented<T extends string>({ value, onChange, options, label, compactLabels, className }: Props<T>) {
  return (
    <RubberSegment
      label={label}
      value={value}
      onChange={(i) => onChange(options[i].value)}
      items={options.map((o) => ({
        value: o.value,
        name: o.label,
        content: (
          <>
            {o.icon}
            <span className={compactLabels ? "hidden sm:inline" : ""}>{o.label}</span>
          </>
        ),
      }))}
      trackColor="var(--ui-soft-bg)"
      thumbColor="var(--thumb-bg)"
      textColor="var(--caption-text-color)"
      activeTextColor="var(--title-text-color)"
      className={className}
    />
  );
}
