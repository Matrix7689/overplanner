import type { Item } from "../../shared/types";

// Items deleted here are hidden by id, also from lists the server sent before
// it knew.
export function withoutHidden(items: Item[], hidden: string[]): Item[] {
  return hidden.length === 0 ? items : items.filter((it) => !hidden.includes(it.id));
}

// Back in its old place: the list is newest first.
export function putBack(items: Item[], item: Item): Item[] {
  if (items.some((it) => it.id === item.id)) return items;
  const at = items.findIndex((it) => it.createdAt <= item.createdAt);
  return at === -1 ? [...items, item] : [...items.slice(0, at), item, ...items.slice(at)];
}
