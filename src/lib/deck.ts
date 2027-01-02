// The order of cards in Triage and Review. Pure.

export type Deck = {
  seen: string[]; // every card of this round, for "3 of 12"
  queue: string[]; // the first one is on screen
  skipped: string[];
};

export const startDeck = (ids: string[]): Deck => ({ seen: ids, queue: ids, skipped: [] });

export const position = (deck: Deck) => ({ at: deck.seen.length - deck.queue.length + 1, of: deck.seen.length });

// Follows the list behind it. What's gone leaves (filed, done, deleted, here or
// on another device). What's new joins at the back, unless `join` is off. What
// was here before, and came back through Undo, is next. Returns the same deck
// when nothing changed.
export function syncDeck(deck: Deck, ids: string[], join = true): Deck {
  const here = new Set(ids);
  const known = new Set([...deck.queue, ...deck.skipped]);
  const queue = deck.queue.filter((id) => here.has(id));
  const skipped = deck.skipped.filter((id) => here.has(id));
  const missing = ids.filter((id) => !known.has(id));
  const back = missing.filter((id) => deck.seen.includes(id));
  const fresh = join ? missing.filter((id) => !deck.seen.includes(id)) : [];
  if (queue.length === deck.queue.length && skipped.length === deck.skipped.length && back.length + fresh.length === 0) return deck;
  return { seen: [...deck.seen, ...fresh], queue: [...back, ...queue, ...fresh], skipped };
}

export const skipCard = (deck: Deck): Deck => ({ ...deck, queue: deck.queue.slice(1), skipped: [...deck.skipped, ...deck.queue.slice(0, 1)] });

export const againSkipped = (deck: Deck): Deck => startDeck(deck.skipped);
