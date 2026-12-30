import type { ReactNode } from "react";
import { BranchLines } from "./reactbits/BranchLines";

type Props = {
  // Where the trunk runs and where the lines to the rows end, from the left.
  trunkX: number;
  endX: number;
  lineClassName?: string;
  children: ReactNode;
};

// Lines from a heading or parent to its rows, with the way to the current one
// in the accent colour. Mark each row's link or icon with data-branch, and the
// parent, if it's inside, with data-branch-root.
export function Branches(props: Props) {
  return (
    <BranchLines
      {...props}
      lineColor="color-mix(in srgb, var(--caption-text-color) 40%, transparent)"
      accentColor="var(--accent-color)"
    />
  );
}
