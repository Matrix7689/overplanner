import { useCallback, useEffect, useMemo, useState } from "react";
import type { Item, ItemQuery } from "../../shared/types";
import { useStore } from "../store/useStore";
import { api } from "./api";
import { withoutHidden } from "./pendingDeletes";

export const FILTER_KEYS = ["kind", "status", "category", "source", "dueFrom", "dueTo"] as const;

export const SOURCES: { value: string; label: string }[] = [
  { value: "manual", label: "Manual" },
  { value: "share", label: "Shared" },
  { value: "keep-import", label: "Google Keep" },
  { value: "whatsapp-import", label: "WhatsApp" },
];

// Local search on the server (Fuse.js). Filters narrow the set before the
// text match. `params` is the page's address, which holds the query. Results
// are null until the first answer, and stay while a new search runs.
export function useItemSearch(params: URLSearchParams, delay = 150) {
  // Re-run the search when items change (for example, one is marked done).
  const items = useStore((s) => s.items);
  const hidden = useStore((s) => s.hidden);
  const [found, setResults] = useState<Item[] | null>(null);
  const results = useMemo(() => found && withoutHidden(found, hidden), [found, hidden]);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const query = Object.fromEntries(["q", ...FILTER_KEYS].flatMap((k) => (params.get(k) ? [[k, params.get(k)!]] : [])));
  const hasFilters = FILTER_KEYS.some((k) => query[k]);
  const active = (query.q ?? "").trim() !== "" || hasFilters;
  const key = JSON.stringify(query);

  useEffect(() => {
    if (!active) {
      setResults(null);
      setError(null);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api
        .items(JSON.parse(key) as ItemQuery, controller.signal)
        .then((found) => {
          setResults(found);
          setError(null);
        })
        .catch((err) => {
          if (!controller.signal.aborted) setError(err instanceof Error ? err.message : String(err));
        });
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, active, items, attempt, delay]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { results, error, active, hasFilters, retry };
}
