import type { CSSProperties } from "react";
import { fallbackIcon, isIconName } from "../../shared/categoryIcons";
import type { CategoryDef } from "../../shared/types";
import { ICONS } from "../lib/categoryIcons";
import type { SelectOption } from "../ui/Select";

// The two larger sizes sit on a soft tile of the category's colour. Below
// that a tile would only blur the icon.
const SIZES = {
  xs: { icon: "size-3" },
  sm: { icon: "size-4" },
  md: { icon: "size-4", tile: "size-7 rounded-lg" },
  lg: { icon: "size-5.5", tile: "size-10 rounded-xl" },
};

type Props = {
  category: Pick<CategoryDef, "icon" | "color" | "kind">;
  size?: keyof typeof SIZES;
  className?: string;
};

// The only place that draws a category's icon. It's decoration: the name must
// always be next to it, as text or a label.
export function CategoryIcon({ category, size = "sm", className = "" }: Props) {
  const Icon = ICONS[isIconName(category.icon) ? category.icon : fallbackIcon(category.kind)];
  const { icon, tile } = { tile: undefined, ...SIZES[size] };
  const color = { "--cat": category.color } as CSSProperties;

  if (!tile) return <Icon className={`cat-icon shrink-0 ${icon} ${className}`} style={color} aria-hidden />;
  return (
    <span className={`cat-icon cat-tile inline-flex shrink-0 items-center justify-center ${tile} ${className}`} style={color} aria-hidden>
      <Icon className={icon} />
    </span>
  );
}

// A category as an option of ui/Select, subcategories indented.
export const categoryOption = (c: CategoryDef): SelectOption => ({
  value: c.slug,
  label: c.name,
  marker: <CategoryIcon category={c} />,
  indent: c.parent !== null,
});
