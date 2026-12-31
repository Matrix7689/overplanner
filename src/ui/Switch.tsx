import type { ReactNode } from "react";
import { SquishSwitch } from "./reactbits/SquishSwitch";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode; // the label, which toggles it too
};

// An on/off setting.
export function Switch({ checked, onChange, children }: Props) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm text-body max-md:min-h-11">
      <SquishSwitch
        checked={checked}
        onChange={onChange}
        width={40}
        height={22}
        trackColor="color-mix(in srgb, var(--faint-text-color) 70%, var(--ui-bg))"
        trackOnColor="var(--accent-color)"
        thumbColor="var(--ui-bg)"
        thumbOnColor="var(--on-action-color)"
      />
      <span className="min-w-0">{children}</span>
    </label>
  );
}
