import { CurrentDate, CurrentTime } from "./Clock";
import { DashboardQuickAdd } from "./DashboardQuickAdd";

// The header of the Agenda and Compact list layouts: date and time with
// Quick Add beside them, or below on narrow screens.
export function SlimHeader() {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-8">
      <div className="shrink-0">
        <p className="mb-0.5 text-xs font-semibold tracking-wider text-link uppercase dark:text-accent">
          <CurrentDate />
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-title">
          <CurrentTime />
        </h1>
      </div>
      <div className="min-w-0 flex-1">
        <DashboardQuickAdd />
      </div>
    </div>
  );
}
