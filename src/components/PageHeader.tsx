import type { ReactNode } from "react";

type Props = {
  title: ReactNode;
  // Beside the title, such as a category's icon.
  icon?: ReactNode;
  // A small line above the title, such as the date.
  eyebrow?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
};

export function PageHeader({ title, icon, eyebrow, subtitle, actions }: Props) {
  return (
    <div className="mb-7 flex max-md:mb-4 flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 max-md:max-w-full">
        {eyebrow && <p className="mb-1 text-xs font-semibold tracking-wider text-link uppercase dark:text-accent">{eyebrow}</p>}
        <div className="flex items-center gap-3">
          {icon}
          <h1 className="min-w-0 text-3xl font-bold max-md:text-2xl max-md:break-words tracking-tight text-title">{title}</h1>
        </div>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-caption">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
