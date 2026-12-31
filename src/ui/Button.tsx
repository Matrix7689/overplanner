import { lazy, Suspense, type ComponentProps, type ComponentType } from "react";
import { tv, type VariantProps } from "tailwind-variants";
import { useMediaQuery } from "./reactbits/environment";

// Decoration only, so a failed download leaves the button as it is.
const SpecularLayer = lazy<ComponentType>(() => import("./reactbits/SpecularLayer").catch(() => ({ default: () => null })));

// The solid button is a view's one main action: a gradient between the palette's
// two accents, with a lit top edge and a soft glow. The rest stay neutral. When
// disabled it drops its colour, rather than showing a murky version of it.
export const button = tv({
  base: "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl font-medium whitespace-nowrap transition-[filter,background-color,color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98] disabled:pointer-events-none",
  variants: {
    variant: {
      solid:
        "bg-linear-to-br from-(--action-from) to-(--action-to) font-semibold text-on-action [box-shadow:rgb(255_255_255/0.35)_0_1px_0_0_inset,var(--action-border)_0_0_0_1px,0_8px_20px_-8px_color-mix(in_srgb,var(--action-to)_65%,transparent)] hover:brightness-110 disabled:bg-soft disabled:bg-none disabled:text-faint disabled:[box-shadow:inset_0_0_0_1px_var(--ui-border-color)]",
      outlined: "border border-line bg-surface text-title card-shadow hover:border-accent/50 hover:bg-soft disabled:opacity-45",
      // For a small control that sits straight on the page, so its background is
      // solid. The ring is a shadow, not a border, for `specular` to line up.
      glass:
        "bg-surface text-title [--specular-line:var(--accent-color)] [--specular-rim:color-mix(in_srgb,var(--title-text-color)_22%,var(--ui-bg))] [box-shadow:inset_0_0_0_1px_var(--ui-border-color),var(--card-shadow)] hover:bg-[color-mix(in_srgb,var(--accent-color)_12%,var(--ui-bg))] disabled:opacity-45",
      soft: "bg-soft text-title hover:brightness-95 dark:hover:brightness-110 disabled:opacity-45",
      ghost: "text-body hover:bg-soft hover:text-title disabled:opacity-45",
      danger:
        "bg-danger text-page [box-shadow:rgb(255_255_255/0.18)_0_1px_0_0_inset] hover:brightness-110 disabled:opacity-45",
    },
    size: {
      xs: "h-7 px-2.5 text-xs max-md:h-11 max-md:px-3.5",
      sm: "h-8 px-3 text-sm max-md:h-11 max-md:px-4",
      md: "h-9.5 px-4 text-sm max-md:h-11",
    },
    icon: {
      true: "aspect-square px-0",
    },
  },
  defaultVariants: { variant: "solid", size: "md" },
});

type Props = ComponentProps<"button"> &
  VariantProps<typeof button> & {
    // Light that follows the mouse around the edge, for solid and glass. Each
    // uses a WebGL canvas, so only for a few on a page, never in repeated rows.
    specular?: boolean;
  };

export function Button({ variant, size, icon, className, type = "button", specular, children, ...props }: Props) {
  return (
    <button type={type} className={button({ variant, size, icon, className: specular ? ["relative", className] : className })} {...props}>
      {children}
      {/* The key: a new variant has its own light colours, read when it loads. */}
      {specular && !props.disabled && <Specular key={variant} />}
    </button>
  );
}

function Specular() {
  const wanted = useMediaQuery("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  return (
    wanted && (
      <Suspense fallback={null}>
        <SpecularLayer />
      </Suspense>
    )
  );
}
