import { Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { displayTitle, isNote, itemText, type Classification, type Item } from "../../shared/types";
import { JevLine } from "../components/CategoryChips";
import { TriageLink } from "../components/TriageLink";
import { filingScores } from "../lib/filing";
import { useSuggestions } from "../lib/useSuggestions";
import { inboxItems, useStore } from "../store/useStore";
import { Button } from "../ui/Button";
import { CategorySheet } from "./CategorySheet";
import { useSwipeActions } from "./PhoneItemRow";
import { SwipeRow } from "./SwipeRow";

const DOUBLE_TAP_MS = 500;

export function Inbox() {
  const items = useStore((s) => s.items);
  const inbox = useMemo(() => inboxItems(items), [items]);
  const heading = useRef<HTMLHeadingElement>(null);
  const movedAt = useRef(0);

  // The card that had the focus is gone, and the next one is now under the
  // finger: a double tap mustn't file that one too.
  const onMoved = () => {
    movedAt.current = Date.now();
    heading.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold tracking-tight text-title outline-none">
          Inbox
        </h1>
        {inbox.length > 0 && <TriageLink />}
      </div>
      {inbox.length === 0 ? (
        <p className="py-16 text-center text-sm text-caption">Inbox zero.</p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {inbox.map((it) => (
            <Card key={it.id} item={it} settled={() => Date.now() - movedAt.current > DOUBLE_TAP_MS} onMoved={onMoved} />
          ))}
        </ul>
      )}
    </>
  );
}

function Card({ item, settled, onMoved }: { item: Item; settled: () => boolean; onMoved: () => void }) {
  const categories = useStore((s) => s.categories);
  const threshold = useStore((s) => s.settings.autoSelectThreshold);
  const fileItem = useStore((s) => s.fileItem);
  const openEditor = useStore((s) => s.openEditor);
  const unreachable = useStore((s) => s.unreachable);
  const card = useRef<HTMLLIElement>(null);
  const near = useNear(card);
  const suggestions = useSuggestions(near ? itemText(item) : "", { autoJev: false, offline: unreachable });
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const name = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug;
  const best = suggestions.visible.find((slug) => categories.some((c) => c.slug === slug));
  const waiting = !best && !unreachable && (!near || suggestions.loading);
  const snippet = item.title && (isNote(item) ? item.body : item.notes);

  const move = async (slugs: string[], classification: Classification, onError?: (message: string) => void) => {
    const saved = await fileItem(item.id, slugs, classification, onError);
    setSaving(false);
    if (saved) onMoved();
  };

  const moveToBest = () => {
    if (!best || saving || !settled()) return;
    setSaving(true);
    void move([best], { method: suggestions.method, scores: filingScores(suggestions.scores, best, threshold) });
  };

  // Choosing another one is a real correction, so all scores go along.
  const moveTo = async (slugs: string[]) => {
    setSaving(true);
    setError(null);
    const { classification } = await suggestions.resolve();
    await move(slugs, classification, setError);
  };

  const openPicker = () => {
    if (!settled()) return;
    setError(null);
    setPicking(true);
  };

  return (
    <li ref={card}>
      <SwipeRow {...useSwipeActions(item)} className="rounded-2xl">
        <div className="card-shadow rounded-2xl border border-line bg-card p-3">
      <button
        type="button"
        onClick={() => settled() && openEditor(item.id)}
        className="block min-h-11 w-full rounded-lg px-1 pb-2 text-left focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className="block text-base break-words text-title">{displayTitle(item)}</span>
        {snippet && <span className="mt-0.5 line-clamp-2 text-sm break-words text-caption">{snippet}</span>}
        {item.source === "share" && <span className="mt-0.5 block text-xs text-caption">Shared</span>}
      </button>
      <div className="flex flex-wrap gap-2">
        {best || waiting ? (
          <>
            <Button className="min-w-0 flex-1 basis-40 max-md:h-auto max-md:min-h-11 max-md:py-2 max-md:whitespace-normal" disabled={waiting || saving} onClick={moveToBest}>
              {best ? `Move to ${name(best)}` : <span className="sr-only">Looking for a category</span>}
            </Button>
            <Button variant="outlined" disabled={saving} onClick={openPicker}>
              Other
            </Button>
          </>
        ) : (
          <Button variant="outlined" className="h-auto min-h-11 min-w-0 flex-1" disabled={saving} onClick={openPicker}>
            Choose a category
          </Button>
        )}
      </div>

        </div>
      </SwipeRow>

      {picking && (
        <CategorySheet
          title="Move to"
          selected={[]}
          suggested={suggestions.visible}
          busy={saving}
          error={error}
          action={(slugs) => (slugs.length === 0 ? "Choose a category" : slugs.length === 1 ? `Move to ${name(slugs[0])}` : `Move to ${slugs.length} categories`)}
          onDone={(slugs) => void moveTo(slugs)}
          onClose={() => setPicking(false)}
        >
          {suggestions.jevConfigured && (
            <div className="mb-2 flex flex-wrap items-center gap-3">
              <Button variant="outlined" disabled={suggestions.jevStatus === "pending" || suggestions.jevStatus === "ok"} onClick={suggestions.requestJev}>
                <Sparkles className="size-4" aria-hidden />
                Ask JEV
              </Button>
              <JevLine status={suggestions.jevStatus} error={suggestions.jevError} />
            </div>
          )}
        </CategorySheet>
      )}
    </li>
  );
}

// True once it has been on or near the screen. Each card asks for its own
// suggestions, so a long Inbox shouldn't ask for all of them at once.
function useNear(ref: RefObject<HTMLElement | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), {
      root: ref.current.closest("main"),
      rootMargin: "400px 0px",
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [near, ref]);
  return near;
}
