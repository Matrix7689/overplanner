import { useNow } from "../../lib/useNow";

// The Dashboard's date and time, in the device's own timezone and format.
// Each keeps its own clock, so a new minute doesn't redraw the task lists.

export function CurrentDate() {
  return useNow().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

export function CurrentTime() {
  return <span className="tabular-nums">{useNow().toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span>;
}
