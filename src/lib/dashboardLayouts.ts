import { CalendarDays, LayoutGrid, Rows3, type LucideIcon } from "lucide-react";
import type { DashboardLayout } from "../../shared/types";

// The Dashboard layouts, as offered in the top bar and in Settings > Appearance.
export const DASHBOARD_LAYOUTS: { value: DashboardLayout; label: string; icon: LucideIcon; description: string }[] = [
  {
    value: "grid",
    label: "Grid",
    icon: LayoutGrid,
    description: "A card per category that you can drag to reorder, with a chart and totals above.",
  },
  {
    value: "agenda",
    label: "Agenda",
    icon: CalendarDays,
    description: "Tasks with dates first, then pinned and recently added ones. Undated tasks are listed by category beside them.",
  },
  {
    value: "compact",
    label: "Compact list",
    icon: Rows3,
    description: "One row per category showing its next task. Click a row to see the rest, or drag it to reorder.",
  },
];
