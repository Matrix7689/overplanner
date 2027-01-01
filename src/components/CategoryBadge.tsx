import { Link } from "react-router";
import type { CategoryDef } from "../../shared/types";
import { CategoryIcon } from "./CategoryIcon";

// On phones it's too small to hit reliably, so a tap goes to the row around it.
export function CategoryBadge({ category }: { category: CategoryDef }) {
  return (
    <Link
      to={`/category/${category.slug}`}
      draggable={false}
      onClick={(e) => e.stopPropagation()}
      className="inline-flex items-center gap-1.5 rounded-full bg-soft px-2 py-0.5 text-xs font-medium text-body transition-colors hover:text-title max-md:pointer-events-none"
    >
      <CategoryIcon category={category} size="xs" />
      {category.name}
    </Link>
  );
}
