import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { useLocation, useNavigationType } from "react-router";

const RESTORE_MS = 2000;

// Each history entry keeps its scroll position: Back returns to the same place,
// and a new page starts at the top. `content` is what's inside the scroller.
export function useScrollMemory(scroller: RefObject<HTMLElement | null>, content: RefObject<HTMLElement | null>): void {
  const { key } = useLocation();
  const type = useNavigationType();
  const positions = useRef(new Map<string, number>());
  const current = useRef(key);
  const restoring = useRef(false);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const save = () => {
      if (!restoring.current) positions.current.set(current.current, el.scrollTop);
    };
    el.addEventListener("scroll", save, { passive: true });
    return () => el.removeEventListener("scroll", save);
  }, [scroller]);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || current.current === key) return;
    current.current = key;
    if (type === "REPLACE") {
      // Still the same page, such as another filter.
      positions.current.set(key, el.scrollTop);
      return;
    }
    const wanted = type === "POP" ? (positions.current.get(key) ?? 0) : 0;
    el.scrollTop = wanted;
    if (el.scrollTop >= wanted - 1 || !content.current) return;

    // The page is still filling up (search results): keep trying for a moment,
    // unless you scroll first.
    restoring.current = true;
    const observer = new ResizeObserver(() => {
      el.scrollTop = wanted;
      if (el.scrollTop >= wanted - 1) stop();
    });
    const stop = () => {
      restoring.current = false;
      observer.disconnect();
      clearTimeout(timer);
      el.removeEventListener("pointerdown", stop);
      el.removeEventListener("wheel", stop);
    };
    const timer = setTimeout(stop, RESTORE_MS);
    observer.observe(content.current);
    el.addEventListener("pointerdown", stop);
    el.addEventListener("wheel", stop, { passive: true });
    return stop;
  }, [key, type, scroller, content]);
}
