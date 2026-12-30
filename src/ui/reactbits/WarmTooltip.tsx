// Adapted from ReactBits "WarmTooltip", (c) 2026 David Haz, MIT + Commons
// Clause: see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Micro/WarmTooltip/WarmTooltip.tsx
//
// Changes: attaches to its child directly instead of wrapping it in a span,
// which broke full-width links; ignores touch (theirs held the pointer and
// swallowed the next tap); a click closes it, from the keyboard too; long
// labels wrap; one look instead of options; no arrow, shortcut or fuse line;
// follows reduced motion as it changes.
import { AnimatePresence, animate, motion, useMotionValue, useSpring, useTransform, type Variants } from "motion/react";
import {
  cloneElement,
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "./environment";

export type WarmTooltipSide = "top" | "bottom" | "left" | "right";
type Mode = "cold" | "warm" | "instant";
type Swap = { dir: number; across: boolean };
type Timer = ReturnType<typeof setTimeout> | undefined;
type Shown = { id: string; trigger: HTMLElement; content: ReactNode; side: WarmTooltipSide };

type Group = {
  id: string;
  delay: number;
  activeId: string | null;
  isWarm: () => boolean;
  show: (tooltip: Shown, mode: Mode) => void;
  hide: (id: string, instant?: boolean) => void;
};

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const LEAN_SPRING = { stiffness: 320, damping: 22, mass: 0.62 };
const TRAVEL_SPRING = { type: "spring", stiffness: 350, damping: 33 } as const;
const LEAN = 8;
const SIGN: Record<WarmTooltipSide, number> = { top: 1, bottom: -1, left: -1, right: 1 };
const ORIGIN: Record<WarmTooltipSide, string> = {
  top: "center bottom",
  bottom: "center top",
  left: "right center",
  right: "left center",
};
const GAP = 8;
const MARGIN = 8;
const SWAP = 0.14;
const SWAP_SHIFT = 10;
const RISE = 4;
const POP_MS = 160;
const POP_SCALE = 0.94;
const POP_BLUR = 4;
const GRACE_MS = 80;
const WARM_MS = 300; // after one closes, the next opens without a delay

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const horizontal = (side: WarmTooltipSide) => side === "top" || side === "bottom";

const anchorOf = ({ trigger, side }: Shown): [number, number] => {
  const rect = trigger.getBoundingClientRect();
  if (side === "top") return [rect.left + rect.width / 2, rect.top - GAP];
  if (side === "bottom") return [rect.left + rect.width / 2, rect.bottom + GAP];
  if (side === "left") return [rect.left - GAP, rect.top + rect.height / 2];
  return [rect.right + GAP, rect.top + rect.height / 2];
};

const layoutOf = (x: number, y: number, width: number, height: number, side: WarmTooltipSide) => {
  if (horizontal(side)) {
    const X = clamp(x - width / 2, MARGIN, Math.max(MARGIN, window.innerWidth - MARGIN - width));
    return { X, Y: side === "top" ? y - height : y };
  }
  const Y = clamp(y - height / 2, MARGIN, Math.max(MARGIN, window.innerHeight - MARGIN - height));
  return { X: side === "left" ? x - width : x, Y };
};

// The old and new text slide past each other as the tooltip moves on.
const TEXT: Variants = {
  enter: ({ dir, across }: Swap) => ({
    opacity: dir === 0 ? 1 : 0,
    x: across ? 0 : SWAP_SHIFT * dir,
    y: across ? SWAP_SHIFT * dir : 0,
    filter: dir === 0 ? "blur(0px)" : "blur(3px)",
  }),
  show: { opacity: 1, x: 0, y: 0, filter: "blur(0px)" },
  exit: ({ dir, across }: Swap) => ({
    opacity: 0,
    x: across ? 0 : -SWAP_SHIFT * dir,
    y: across ? -SWAP_SHIFT * dir : 0,
    filter: "blur(3px)",
  }),
};

const GroupContext = createContext<Group | null>(null);

// One tooltip shared by everything inside, which moves from trigger to trigger.
export function WarmTooltipGroup({ delay, children }: { delay: number; children: ReactNode }) {
  const reduce = useReducedMotion();
  const id = useId();
  const [current, setCurrent] = useState<Shown | null>(null);
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed");
  const st = useRef({
    phase: "closed" as "closed" | "open" | "closing",
    current: null as Shown | null,
    mode: "cold" as Mode | "move",
    warmUntil: -Infinity,
    swap: { dir: 0, across: false } as Swap,
    closeTimer: undefined as Timer,
    leaveTimer: undefined as Timer,
  });
  const text = useRef<HTMLSpanElement | null>(null);

  const ax = useMotionValue(0);
  const ay = useMotionValue(0);
  const w = useMotionValue(0);
  const h = useMotionValue(0);
  const presence = useMotionValue(0);
  const destination = useMotionValue(0);
  const tilt = useTransform([ax, ay, destination], ([x, y, target]: number[]) => {
    const c = st.current.current;
    if (!c || reduce) return 0;
    return Math.tanh(((horizontal(c.side) ? x : y) - target) / 46);
  });
  const lean = useSpring(tilt, LEAN_SPRING);

  const place = useTransform([ax, ay, w, h], ([x, y, width, height]: number[]) => {
    const { X, Y } = layoutOf(x, y, width, height, st.current.current?.side ?? "top");
    return `translate(${X}px, ${Y}px)`;
  });
  const pop = useTransform([presence, lean], ([p, l]: number[]) => {
    const side = st.current.current?.side;
    if (reduce || !side) return "none";
    const rise = (1 - p) * RISE * SIGN[side] * (side === "left" ? -1 : 1);
    const [tx, ty] = horizontal(side) ? [0, rise] : [-rise, 0];
    return `translate(${tx}px, ${ty}px) scale(${POP_SCALE + (1 - POP_SCALE) * p}) rotate(${l * LEAN * SIGN[side]}deg)`;
  });
  const blur = useTransform(presence, (p) => (reduce || p === 1 ? "none" : `blur(${POP_BLUR * (1 - p)}px)`));

  const finishClose = () => {
    st.current.phase = "closed";
    st.current.current = null;
    setPhase("closed");
    setCurrent(null);
  };

  const beginClose = (instant: boolean) => {
    if (st.current.phase !== "open") return;
    st.current.warmUntil = performance.now() + WARM_MS;
    if (instant) {
      presence.jump(0);
      finishClose();
      return;
    }
    st.current.phase = "closing";
    setPhase("closing");
    const ms = POP_MS * 0.8;
    animate(presence, 0, { duration: ms / 1000, ease: EASE_OUT });
    st.current.closeTimer = setTimeout(finishClose, ms);
  };

  const show = (next: Shown, mode: Mode) => {
    clearTimeout(st.current.closeTimer);
    clearTimeout(st.current.leaveTimer);
    const prev = st.current.current;
    const across = !horizontal(next.side);
    if (prev && prev.id !== next.id && mode !== "instant" && !reduce) {
      const [px, py] = anchorOf(prev);
      const [nx, ny] = anchorOf(next);
      st.current.swap = { dir: Math.sign(across ? ny - py : nx - px) || 1, across };
    } else {
      st.current.swap = { dir: 0, across };
    }
    st.current.mode = st.current.phase === "closed" || mode === "instant" ? mode : "move";
    st.current.current = next;
    st.current.phase = "open";
    setCurrent(next);
    setPhase("open");
  };

  const hide = (tooltipId: string, instant?: boolean) => {
    if (st.current.current?.id !== tooltipId || st.current.phase !== "open") return;
    clearTimeout(st.current.leaveTimer);
    if (instant || reduce || st.current.mode === "instant") beginClose(true);
    else st.current.leaveTimer = setTimeout(() => beginClose(false), GRACE_MS);
  };

  const latest = useRef({ show, hide });
  latest.current = { show, hide };
  const activeId = current?.id ?? null;
  const group = useMemo<Group>(
    () => ({
      id,
      delay,
      activeId,
      isWarm: () => st.current.phase !== "closed" || performance.now() < st.current.warmUntil,
      show: (tooltip, mode) => latest.current.show(tooltip, mode),
      hide: (tooltipId, instant) => latest.current.hide(tooltipId, instant),
    }),
    [id, delay, activeId],
  );

  useLayoutEffect(() => {
    const c = st.current.current;
    if (!c || !text.current || phase !== "open") return;
    const [tx, ty] = anchorOf(c);
    const { offsetWidth, offsetHeight } = text.current;
    const mode = st.current.mode;
    destination.set(horizontal(c.side) ? tx : ty);
    if (mode === "move" && !reduce) {
      animate(ax, tx, TRAVEL_SPRING);
      animate(ay, ty, TRAVEL_SPRING);
      animate(w, offsetWidth, TRAVEL_SPRING);
      animate(h, offsetHeight, TRAVEL_SPRING);
      animate(presence, 1, { duration: 0.12, ease: EASE_OUT });
      return;
    }
    ax.jump(tx);
    ay.jump(ty);
    w.jump(offsetWidth);
    h.jump(offsetHeight);
    lean.jump(0);
    if (mode === "cold" && !reduce) {
      presence.jump(0);
      animate(presence, 1, { duration: POP_MS / 1000, ease: EASE_OUT });
    } else {
      presence.jump(1);
    }
  }, [current, phase, reduce, ax, ay, w, h, presence, destination, lean]);

  // While it shows: follow the trigger, and close on Escape or when the tab is
  // hidden.
  useEffect(() => {
    if (phase === "closed") return;
    let raf = 0;
    const follow = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const c = st.current.current;
        if (!c) return;
        const [tx, ty] = anchorOf(c);
        destination.jump(horizontal(c.side) ? tx : ty);
        ax.jump(tx);
        ay.jump(ty);
        lean.jump(0);
      });
    };
    const close = () => st.current.current && latest.current.hide(st.current.current.id, true);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onVisibility = () => document.hidden && close();
    window.addEventListener("scroll", follow, { capture: true, passive: true });
    window.addEventListener("resize", follow);
    document.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", follow, { capture: true });
      window.removeEventListener("resize", follow);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [phase, ax, ay, destination, lean]);

  useEffect(() => {
    const timers = st.current;
    return () => {
      clearTimeout(timers.closeTimer);
      clearTimeout(timers.leaveTimer);
    };
  }, []);

  return (
    <GroupContext.Provider value={group}>
      {children}
      {current &&
        createPortal(
          <motion.div
            id={id}
            role="tooltip"
            className="pointer-events-none fixed top-0 left-0 z-[70]"
            style={{ transform: place, width: w, height: h }}
          >
            <motion.div
              className="pop-shadow absolute inset-0 rounded-lg bg-surface text-title ring-1 ring-line"
              style={{ transform: pop, opacity: presence, filter: blur, transformOrigin: ORIGIN[current.side] }}
            >
              <AnimatePresence initial={false} custom={st.current.swap}>
                <motion.div
                  key={current.id}
                  className="absolute inset-0 flex items-center justify-center"
                  custom={st.current.swap}
                  variants={TEXT}
                  initial="enter"
                  animate="show"
                  exit="exit"
                  transition={{ duration: reduce || st.current.mode === "instant" ? 0 : SWAP, ease: EASE_OUT }}
                >
                  <span
                    ref={(el) => {
                      if (el) text.current = el;
                    }}
                    className="w-max max-w-64 shrink-0 px-2.5 py-1 text-xs font-medium wrap-break-word"
                  >
                    {current.content}
                  </span>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </motion.div>,
          document.body,
        )}
    </GroupContext.Provider>
  );
}

type Handlers = Record<string, unknown>;

export function WarmTooltip({ content, side, children }: { content: ReactNode; side: WarmTooltipSide; children: ReactElement }) {
  const group = useContext(GroupContext);
  if (!group) throw new Error("A tooltip needs a WarmTooltipGroup around it");
  const id = useId();
  const timer = useRef<Timer>(undefined);

  const hide = (instant?: boolean) => {
    clearTimeout(timer.current);
    group.hide(id, instant);
  };
  const { hide: hideInGroup } = group;
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      hideInGroup(id, true);
    },
    // Only when the trigger goes away: `hideInGroup` always calls the latest.
    [id],
  );

  // The child's own handlers still run, first.
  const own = children.props as Handlers;
  const chain =
    <E extends SyntheticEvent>(name: string, handler: (e: E) => void) =>
    (e: E) => {
      (own[name] as ((e: E) => void) | undefined)?.(e);
      handler(e);
    };

  return cloneElement(children as ReactElement<Handlers>, {
    "aria-describedby": group.activeId === id ? group.id : own["aria-describedby"],
    onPointerEnter: chain("onPointerEnter", (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "touch" || e.buttons !== 0) return;
      const shown = { id, trigger: e.currentTarget, content, side };
      clearTimeout(timer.current);
      if (group.isWarm()) group.show(shown, "warm");
      else timer.current = setTimeout(() => group.show(shown, "cold"), group.delay);
    }),
    onPointerLeave: chain("onPointerLeave", () => hide()),
    onPointerDown: chain("onPointerDown", () => hide()),
    onClick: chain("onClick", () => hide(true)),
    onFocus: chain("onFocus", (e: FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.matches(":focus-visible")) return;
      clearTimeout(timer.current);
      group.show({ id, trigger: e.currentTarget, content, side }, "instant");
    }),
    onBlur: chain("onBlur", () => hide(true)),
  });
}
