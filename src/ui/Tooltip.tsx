import type { ReactElement, ReactNode } from "react";
import { WarmTooltip, WarmTooltipGroup, type WarmTooltipSide } from "./reactbits/WarmTooltip";

// One around the app: tooltips inside share a delay, and once one has shown,
// the next follows the pointer without waiting.
export function TooltipProvider({ delayDuration = 200, children }: { delayDuration?: number; children: ReactNode }) {
  return <WarmTooltipGroup delay={delayDuration}>{children}</WarmTooltipGroup>;
}

type Props = {
  label: string;
  side?: WarmTooltipSide;
  // With this off the child renders on its own, with no tooltip.
  enabled?: boolean;
  children: ReactElement;
};

export function Tooltip({ label, side = "right", enabled = true, children }: Props) {
  if (!enabled) return children;
  return (
    <WarmTooltip content={label} side={side}>
      {children}
    </WarmTooltip>
  );
}
