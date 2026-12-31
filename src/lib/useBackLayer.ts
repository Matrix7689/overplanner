import { useEffect, useRef } from "react";
import { BackLayers } from "./backLayers";
import { usePhone } from "./usePhone";

let shared: BackLayers | null = null;

// The extra entries copy the router's own state, so to the router they are the
// same page and nothing scrolls or reloads.
function backLayers(): BackLayers {
  if (shared) return shared;
  const layers = new BackLayers(
    {
      depth: () => (window.history.state as { layers?: number } | null)?.layers ?? 0,
      push: (depth) => window.history.pushState({ ...window.history.state, layers: depth }, ""),
      go: (delta) => window.history.go(delta),
    },
    (run) => setTimeout(run, 0),
  );
  window.addEventListener("popstate", () => layers.onPop());
  return (shared = layers);
}

// While `open`, Back calls `requestClose` instead of leaving the page. That may
// refuse, or ask first. On wide screens Back works as in any website.
export function useBackLayer(open: boolean, requestClose: () => void): void {
  const active = usePhone() && open;
  const latest = useRef(requestClose);
  useEffect(() => {
    latest.current = requestClose;
  });
  useEffect(() => {
    if (active) return backLayers().open({ requestClose: () => latest.current() });
  }, [active]);
}

// Once at start: drops an entry left over from before a reload.
export const dropStaleBackLayers = () => backLayers().schedule();
