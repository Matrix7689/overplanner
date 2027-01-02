import { History } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router";
import { tasksToReview } from "../lib/review";
import { useStore } from "../store/useStore";
import { button } from "../ui/Button";

export function useReviewCount(): number {
  const items = useStore((s) => s.items);
  const categories = useStore((s) => s.categories);
  return useMemo(() => tasksToReview(items, categories, new Date()).length, [items, categories]);
}

// Opens the weekly review. Not there when nothing is old.
export function ReviewLink() {
  const count = useReviewCount();
  if (count === 0) return null;
  return (
    <Link to="/?view=review" className={button({ variant: "outlined", size: "xs" })}>
      <History className="size-3.5" aria-hidden />
      Review old tasks
      <span className="text-caption tabular-nums">{count}</span>
    </Link>
  );
}
