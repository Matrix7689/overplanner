// "@adm" in Quick Add: finding it, what it matches, and taking it out. Pure.

export type Mention = { start: number; end: number; query: string };

// The "@…" the caret is in or right after, at the start or after a space. So
// not in "name@example.com".
export function findMention(text: string, caret: number): Mention | null {
  const before = /(?:^|\s)@([^\s@]*)$/.exec(text.slice(0, caret));
  if (!before) return null;
  const rest = /^[^\s@]*/.exec(text.slice(caret))![0];
  return { start: caret - before[1].length - 1, end: caret + rest.length, query: before[1] + rest };
}

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// By the start of any word in the name: "adm" finds Life Admin.
export function matchNames<T extends { name: string }>(list: T[], query: string): T[] {
  const q = plain(query);
  return list.filter((c) => plain(c.name).split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(q)));
}

// The text without it, and without the double space that would leave.
export function withoutMention(text: string, { start, end }: Mention): string {
  const after = text.slice(end);
  const spare = (start === 0 || /\s/.test(text[start - 1])) && after.startsWith(" ") ? 1 : 0;
  return text.slice(0, start) + after.slice(spare);
}
