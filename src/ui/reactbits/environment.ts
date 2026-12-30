// Ours, not from ReactBits: what the copies here need to know about the page.
import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

// Whether a media query matches, kept up to date. (Motion's own
// useReducedMotion reads the setting once and never again.)
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
  );
}

export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");

// CSS colours such as "var(--accent-color)" as plain ones, for code that draws
// on a canvas. Read inside the element, so a part of the page with its own
// theme gets its own colours, and again when the theme or palette changes:
// both are applied as a class or style on <html>.
export function useResolvedColors(ref: RefObject<HTMLElement | null>, colors: string[]): string[] | null {
  const [resolved, setResolved] = useState<string[] | null>(null);
  const key = colors.join("|");
  useEffect(() => {
    const read = () => {
      if (!ref.current) return;
      const probe = ref.current.appendChild(document.createElement("span"));
      probe.hidden = true;
      const next = key.split("|").map((color) => {
        probe.style.color = color;
        return getComputedStyle(probe).color;
      });
      probe.remove();
      setResolved((prev) => (prev?.join("|") === next.join("|") ? prev : next));
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    return () => observer.disconnect();
  }, [ref, key]);
  return resolved;
}
