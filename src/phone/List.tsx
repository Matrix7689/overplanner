import { ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

export const List = ({ children }: { children: ReactNode }) => (
  <ul className="card-shadow divide-y divide-line rounded-2xl border border-line bg-card">{children}</ul>
);

export const Glyph = ({ icon: Icon }: { icon: LucideIcon }) => <Icon className="mx-1 size-5 shrink-0 text-caption" aria-hidden />;

type Props = { to: string; state?: object; icon?: ReactNode; title: string; detail?: string; end?: ReactNode };

export function LinkRow({ to, state, icon, title, detail, end }: Props) {
  return (
    <li>
      <Link to={to} state={state} className="flex min-h-13 items-center gap-3 rounded-2xl px-3 py-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
        {icon}
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
          <span className="min-w-0 flex-1 basis-auto">
            <span className="block text-base leading-5 text-title">{title}</span>
            {detail && <span className="block text-[0.8125rem] leading-4.5 text-caption">{detail}</span>}
          </span>
          {end && <span className="text-sm">{end}</span>}
        </span>
        <ChevronRight className="size-4.5 shrink-0 text-caption" aria-hidden />
      </Link>
    </li>
  );
}
