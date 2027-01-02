import { FolderInput, SkipForward, Sparkles, StickyNote, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { isNote, itemText, type Item } from "../../../shared/types";
import { againSkipped, position, skipCard, startDeck, syncDeck } from "../../lib/deck";
import { useSuggestions } from "../../lib/useSuggestions";
import { inboxItems, useStore } from "../../store/useStore";
import { Button } from "../../ui/Button";
import { CategoryChips } from "../CategoryChips";
import { CardDeck, DeckEnd, focusCard, useLeave, type CardAction } from "./CardDeck";

// The Inbox, one card at a time.
export function Triage() {
  const items = useStore((s) => s.items);
  const inbox = useMemo(() => inboxItems(items), [items]);
  const ids = useMemo(() => inbox.map((it) => it.id), [inbox]);
  const [deck, setDeck] = useState(() => startDeck(ids));
  const leave = useLeave("/inbox");

  const synced = syncDeck(deck, ids);
  if (synced !== deck) setDeck(synced);
  const item = inbox.find((it) => it.id === synced.queue[0]);

  if (!item) {
    const n = synced.skipped.length;
    return n > 0 ? (
      <DeckEnd title="That's all of them" text={`${n} skipped and still in the Inbox.`}>
        <Button onClick={() => setDeck(againSkipped(synced))}>Go through skipped</Button>
        <Button variant="outlined" onClick={leave}>
          Done
        </Button>
      </DeckEnd>
    ) : (
      <DeckEnd title="Inbox zero" text="Nothing left to file.">
        <Button onClick={leave}>Done</Button>
      </DeckEnd>
    );
  }
  // Keyed, so each card has its own suggestions and choices.
  return <TriageCard key={item.id} item={item} {...position(synced)} more={synced.queue.length > 1} onSkip={() => setDeck(skipCard)} onLeave={leave} />;
}

type Props = { item: Item; at: number; of: number; more: boolean; onSkip: () => void; onLeave: () => void };

function TriageCard({ item, onSkip, ...deck }: Props) {
  const fileItem = useStore((s) => s.fileItem);
  const updateItem = useStore((s) => s.updateItem);
  const deleteItem = useStore((s) => s.deleteItem);
  const suggestions = useSuggestions(itemText(item), { autoJev: false });
  const [busy, setBusy] = useState(false);

  // While one is being saved, nothing else runs. A failed one leaves the card,
  // with an error toast.
  const save = async (change: () => Promise<unknown>) => {
    setBusy(true);
    await change();
    setBusy(false);
  };
  const file = async () => {
    const { categories, classification } = await suggestions.resolve();
    if (categories.length > 0) await fileItem(item.id, categories, classification);
  };

  const actions: CardAction[] = [
    { label: "File", icon: FolderInput, key: "f", main: true, disabled: busy || !suggestions.visible.some(suggestions.isSelected), run: () => save(file) },
    ...(isNote(item) ? [] : [{ label: "Turn into a note", icon: StickyNote, key: "n", disabled: busy, run: () => save(() => updateItem(item.id, { kind: "note" })) }]),
    { label: "Skip", icon: SkipForward, key: "s", disabled: busy, run: onSkip },
    { label: "Delete", icon: Trash2, key: "d", danger: true, disabled: busy, run: () => deleteItem(item.id) },
  ];

  return (
    <CardDeck
      title="Triage"
      {...deck}
      item={item}
      actions={actions}
      onSkip={() => !busy && onSkip()}
      onDigit={(n) => !busy && suggestions.visible[n - 1] && suggestions.toggle(suggestions.visible[n - 1])}
    >
      <div className="mt-4 space-y-2 border-t border-line pt-4">
        <CategoryChips
          scores={suggestions.scores}
          visible={suggestions.visible}
          isSelected={suggestions.isSelected}
          onToggle={suggestions.toggle}
          onAdd={(slug) => {
            suggestions.add(slug);
            focusCard();
          }}
          jevStatus={suggestions.jevStatus}
          jevError={suggestions.jevError}
          numbered
          emptyHint={suggestions.loading ? undefined : "Choose a category to file it."}
        />
        {suggestions.jevConfigured && (
          <Button variant="outlined" size="xs" onClick={suggestions.requestJev} disabled={suggestions.jevStatus === "pending" || suggestions.jevStatus === "ok"}>
            <Sparkles className="size-3" aria-hidden />
            Ask JEV
          </Button>
        )}
      </div>
    </CardDeck>
  );
}
