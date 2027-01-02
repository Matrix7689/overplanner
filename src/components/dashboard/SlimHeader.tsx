import { useStore } from "../../store/useStore";
import { ReviewLink, useReviewCount } from "../ReviewLink";
import { WeeklyGoal } from "../WeeklyGoal";
import { CurrentDate, CurrentTime } from "./Clock";
import { DashboardQuickAdd } from "./DashboardQuickAdd";

// The header of the Agenda and Compact list layouts: date and time with
// Quick Add beside them, or below on narrow screens.
export function SlimHeader() {
  const goal = useStore((s) => s.settings.ui.weeklyGoal !== null);
  const review = useReviewCount() > 0;
  return (
    <div className="mb-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-8">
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
      {(goal || review) && (
        <div className="mt-3 flex min-h-8 flex-wrap items-center gap-x-5 gap-y-2">
          <WeeklyGoal size="sm" />
          <ReviewLink />
        </div>
      )}
    </div>
  );
}
