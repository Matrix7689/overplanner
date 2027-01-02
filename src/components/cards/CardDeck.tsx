import { animate, motion, useDragControls, useMotionValue, useTransform } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, type ReactNode, type Ref, type RefObject } from "react";
import { useNavigate } from "react-router";
import { displayTitle, isNote, type Item } from "../../../shared/types";
import { formatAddedLabel } from "../../lib/dates";
import { Button } from "../../ui/Button";
import { useReducedMotion } from "../../ui/reactbits/environment";

export type CardAction = {
  label: string;
  icon: LucideIcon;
  key: string; // lower case
  run: (from: Element) => unknown; // the button that was pressed, or the card for a key
  main?: boolean;
  danger?: boolean;
  disabled?: boolean;
  expanded?: boolean; // for one that opens something
};

// Where keys belong to what's typed or chosen there.
const FIELD = "input, textarea, select, [contenteditable], [role=combobox], [role=listbox], [role=dialog], [role=alertdialog]";

// Keys for the cards while the focus is in them, or nowhere, as after closing a
// toast. Not with a dialog or menu open, nor while typing.
function useKeys(root: RefObject<HTMLElement | null>, onKey: (key: string) => boolean) {
  const latest = useRef(onKey);
  useLayoutEffect(() => {
    latest.current = onKey;
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.isComposing || e.defaultPrevented) return;
      const target = e.target as Element;
      if (target !== document.body && !root.current?.contains(target)) return;
      if (target.closest(FIELD) || document.querySelector("[role=dialog], [role=alertdialog]")) return;
      if (latest.current(e.key.toLowerCase())) e.preventDefault();
    };
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, [root]);
}

// After a menu on the card has closed, which gives the focus to its own button.
export const focusCard = () => setTimeout(() => document.querySelector<HTMLElement>("[data-card]")?.focus({ preventScroll: true }), 50);

// Back to where it was opened from.
export function useLeave(home: string) {
  const navigate = useNavigate();
  return () => {
    const first = !((window.history.state as { idx?: number } | null)?.idx ?? 0);
    if (first) void navigate(home, { replace: true });
    else void navigate(-1);
  };
}

type Props = {
  title: string;
  at: number;
  of: number;
  item: Item;
  more: boolean; // another card is behind this one
  actions: CardAction[];
  onSkip: () => void;
  onLeave: () => void;
  onDigit?: (n: number) => void; // 1 to 9
  header?: ReactNode;
  children?: ReactNode; // under the text, on the card
};

// One card at a time, with its actions as buttons and as keys. Dragging the card
// sideways only ever skips it.
export function CardDeck({ title, at, of, item, more, actions, onSkip, onLeave, onDigit, header, children }: Props) {
  const root = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();

  // The next card gets the focus, which also reads out its title.
  useEffect(() => card.current?.focus({ preventScroll: true }), [item.id]);

  const run = (action: CardAction, button?: Element) => {
    if (action.disabled || !card.current) return;
    // The button may be gone or disabled afterwards, and keys would stop working.
    if (action.expanded === undefined) card.current.focus({ preventScroll: true });
    void action.run(button ?? card.current);
  };

  useKeys(root, (key) => {
    if (key === "escape") onLeave();
    else if (onDigit && /^[1-9]$/.test(key)) onDigit(Number(key));
    else {
      const action = actions.find((a) => a.key === key || (a.key === "s" && key === "arrowright"));
      if (!action) return false;
      run(action);
    }
    return true;
  });

  return (
    // Clipped at the page's sides, so a card dragged away doesn't scroll it.
    <section ref={root} aria-label={title} className="-mx-4 overflow-x-clip px-4 pb-4 *:mx-auto *:max-w-2xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-title">{title}</h1>
          <p className="text-sm text-caption tabular-nums">
            {at} of {of}
          </p>
        </div>
        <Button variant="outlined" size="sm" onClick={onLeave} aria-keyshortcuts="Escape">
          Leave
          <Key>Esc</Key>
        </Button>
      </div>
      {header}

      <div className="relative">
        {/* The next card, still blank. */}
        <div className={`card-shadow absolute inset-x-4 top-4 -bottom-2 rounded-2xl border border-line bg-surface ${more ? "" : "invisible"}`} aria-hidden />
        <Card key={item.id} ref={card} item={item} still={still} onSkip={onSkip}>
          {children}
        </Card>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 max-md:grid max-md:grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))]">
        {actions.map((a) => (
          <Button
            key={a.label}
            variant={a.main ? "solid" : "outlined"}
            className={`${a.danger ? "text-danger" : ""} ${a.main && actions.length % 2 === 1 ? "max-md:col-span-full" : ""}`}
            disabled={a.disabled}
            aria-expanded={a.expanded}
            aria-keyshortcuts={a.key.toUpperCase()}
            // The second click of a double click would be for the next card.
            onClick={(e) => (e.detail < 2 || a.key === "s") && run(a, e.currentTarget)}
          >
            <a.icon className="size-4" aria-hidden />
            {a.label}
            <Key>{a.key.toUpperCase()}</Key>
          </Button>
        ))}
      </div>
    </section>
  );
}

// Only where there's likely a keyboard.
export const Key = ({ children }: { children: ReactNode }) => (
  <kbd className="hidden rounded border border-current/30 px-1 font-sans text-[10px] leading-4 opacity-75 hoverable:inline" aria-hidden>
    {children}
  </kbd>
);

const FLING = 500; // px per second
const FAR = 0.3; // of the card's width

type CardProps = { ref: Ref<HTMLDivElement>; item: Item; still: boolean; onSkip: () => void; children: ReactNode };

function Card({ ref, item, still, onSkip, children }: CardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-400, 400], still ? [0, 0] : [-5, 5]);
  const opacity = useTransform(x, [-500, -200, 200, 500], [0, 1, 1, 0]);
  const drag = useDragControls();
  const box = useRef<HTMLDivElement>(null);
  const details = isNote(item) ? item.body : item.notes;
  const title = displayTitle(item);

  const onDragEnd = (offset: number, velocity: number) => {
    const away = Math.abs(offset) > box.current!.offsetWidth * FAR || (Math.abs(velocity) > FLING && offset * velocity > 0);
    if (!away) return void animate(x, 0, still ? { duration: 0 } : { type: "spring", duration: 0.35, bounce: 0.15 });
    void animate(x, Math.sign(offset) * 600, { duration: still ? 0 : 0.16, ease: "easeOut" }).then(() => {
      onSkip();
      x.set(0); // for a card that stays, because something is being saved
    });
  };

  return (
    <motion.div
      ref={ref}
      tabIndex={-1}
      data-card
      role="group"
      aria-label={title}
      initial={still ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.16, ease: "easeOut" }}
      className="relative outline-none focus-visible:[&>div]:border-accent/60"
    >
      <motion.div
        ref={box}
        style={{ x, rotate, opacity }}
        drag="x"
        dragControls={drag}
        dragListener={false}
        dragMomentum={false}
        onDragEnd={(_, info) => onDragEnd(info.offset.x, info.velocity.x)}
        className="card-shadow rounded-2xl border border-line bg-surface p-5 max-md:p-4"
      >
        {/* Only the text moves the card: chips and buttons stay easy to press. */}
        <div className="min-h-28 cursor-grab touch-pan-y select-none active:cursor-grabbing" onPointerDown={(e) => drag.start(e)}>
          <p className="text-lg font-semibold break-words text-title">{title}</p>
          {details && details !== title && <p className="mt-2 max-h-[45vh] overflow-y-auto text-sm break-words whitespace-pre-wrap text-body">{details}</p>}
          {item.checklist.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-sm text-body">
              {item.checklist.map((entry) => (
                <li key={entry.id} className={entry.checked ? "text-caption line-through" : ""}>
                  • {entry.text}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-caption max-md:text-[0.8125rem]">
            {isNote(item) ? "Note" : "Task"} added {formatAddedLabel(item.createdAt).replace(/^(Today|Yesterday)$/, (day) => day.toLowerCase())}
            {item.source === "share" && " · Shared"}
          </p>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}

// What's shown when the cards are gone. Its first button gets the focus.
export function DeckEnd({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => root.current?.querySelector("button")?.focus({ preventScroll: true }), []);
  return (
    <div ref={root} className="mx-auto max-w-2xl py-14 text-center">
      <h1 className="text-xl font-bold text-title">{title}</h1>
      {text && (
        <p role="status" className="mt-1.5 text-sm text-caption">
          {text}
        </p>
      )}
      <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>
    </div>
  );
}
