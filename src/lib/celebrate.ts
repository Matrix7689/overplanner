import type { Item } from "../../shared/types";
import { useStore } from "../store/useStore";

export type Point = { x: number; y: number };

export const centerOf = (el: Element): Point => {
  const r = el.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};

const LATE_MS = 800; // a burst this long after the tap would only confuse

// A download of its own, fetched a little after the app opens.
export const loadBurst = () => import("../ui/reactbits/ClickSpark");

// The colour as icons show it: readable in light and dark (index.css).
function resolve(color: string | undefined): string {
  const probe = document.body.appendChild(document.createElement("span"));
  if (color) {
    probe.className = "cat-icon";
    probe.style.setProperty("--cat", color);
  } else probe.style.color = "var(--accent-color)";
  const found = getComputedStyle(probe).color;
  probe.remove();
  return found;
}

// A small burst for a completed task, in its category's colour. Call it once
// the change is saved. Nothing with the setting off, or with reduced motion.
export function celebrate({ x, y }: Point, category?: string): void {
  const { settings, categories } = useStore.getState();
  if (!settings.ui.celebrate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const asked = performance.now();
  loadBurst().then(
    ({ burst }) => {
      if (performance.now() - asked < LATE_MS) burst(x, y, resolve(categories.find((c) => c.slug === category)?.color));
    },
    () => {}, // decoration only
  );
}

// `category` is the one whose list the task is in, or else its first.
export async function completeTask(item: Item, at: Point, category = item.categories[0]): Promise<boolean> {
  const saved = await useStore.getState().setStatus(item.id, "done");
  if (saved) celebrate(at, category);
  return saved;
}
