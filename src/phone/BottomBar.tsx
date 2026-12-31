import { CalendarDays, House, Inbox, LayoutGrid, Plus, type LucideIcon } from "lucide-react";
import { useMemo } from "react";
import { Link, useLocation } from "react-router";
import { inboxItems, useStore } from "../store/useStore";

const FOCUS = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";

type Props = {
  onAdd: () => void;
  onCurrent: () => void; // the current tab was tapped again
};

export function BottomBar({ onAdd, onCurrent }: Props) {
  const { pathname } = useLocation();
  const items = useStore((s) => s.items);
  const inbox = useMemo(() => inboxItems(items).length, [items]);

  const tab = (to: string, label: string, icon: LucideIcon, count = 0) => {
    // Pages without a tab of their own belong to Browse.
    const own = ["/", "/calendar", "/inbox"].includes(pathname) ? pathname : "/search";
    return <Tab to={to} label={label} icon={icon} count={count} current={own === to} here={pathname === to} onCurrent={onCurrent} />;
  };

  return (
    <nav aria-label="Main" className="border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex h-16 max-w-lg items-stretch px-1">
        {tab("/", "Home", House)}
        {tab("/calendar", "Agenda", CalendarDays)}
        <li className="flex flex-1 items-center justify-center">
          <button
            type="button"
            onClick={onAdd}
            aria-label="Add"
            className="flex h-13 w-14.5 items-center justify-center rounded-2xl bg-linear-to-br from-(--action-from) to-(--action-to) text-on-action transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Plus className="size-6" strokeWidth={2.5} aria-hidden />
          </button>
        </li>
        {tab("/inbox", "Inbox", Inbox, inbox)}
        {tab("/search", "Browse", LayoutGrid)}
      </ul>
    </nav>
  );
}

function Tab(props: { to: string; label: string; icon: LucideIcon; count: number; current: boolean; here: boolean; onCurrent: () => void }) {
  const { to, label, icon: Icon, count, current, here, onCurrent } = props;
  return (
    <li className="min-w-0 flex-1">
      <Link
        to={to}
        aria-current={here ? "page" : current ? "true" : undefined}
        aria-label={count > 0 ? `${label}, ${count} item${count === 1 ? "" : "s"}` : label}
        onClick={(e) => {
          if (!here) return;
          e.preventDefault();
          onCurrent();
        }}
        className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl ${FOCUS} ${current ? "font-semibold text-title" : "text-caption"}`}
      >
        <span className="relative">
          <Icon className={`size-5.5 ${current ? "text-accent" : ""}`} aria-hidden />
          {count > 0 && (
            <span className="absolute -top-2 left-3 min-w-5 rounded-full bg-danger px-1 text-center text-[0.8125rem] leading-5 font-semibold text-page tabular-nums">
              {count > 99 ? "99+" : count}
            </span>
          )}
        </span>
        <span className="max-w-full truncate text-[min(0.8125rem,14px)] leading-4">{label}</span>
      </Link>
    </li>
  );
}
