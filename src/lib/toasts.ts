import { create } from "zustand";

export type Toast = {
  id: number;
  kind: "message" | "error" | "undo";
  text: string;
  key?: string; // undo: the item it's about
  undo?: () => void;
  onEnd?: () => void; // it left without Undo
};

const MAX = 3;
let nextId = 0;

// The newest is last. Over the limit the oldest message goes, or else the oldest
// Undo; an error only goes when it's dismissed, so with four of those the oldest
// waits its turn.
export function withToast(toasts: Toast[], toast: Toast): Toast[] {
  if (toast.kind === "error" && toasts.some((t) => t.kind === "error" && t.text === toast.text)) return toasts;
  const next = [...toasts, toast];
  if (next.length <= MAX) return next;
  const oldest = toasts.find((t) => t.kind === "message") ?? toasts.find((t) => t.kind === "undo");
  return oldest ? next.filter((t) => t !== oldest) : next;
}

export const shownToasts = (toasts: Toast[]) => toasts.slice(-MAX);

export const useToasts = create<{ toasts: Toast[] }>(() => ({ toasts: [] }));

// Every way out but Undo comes through here, so no `onEnd` is missed.
function change(update: (toasts: Toast[]) => Toast[]) {
  const before = useToasts.getState().toasts;
  const after = update(before);
  useToasts.setState({ toasts: after });
  for (const t of before) if (!after.includes(t)) t.onEnd?.();
}

const add = (toast: Omit<Toast, "id">) => change((toasts) => withToast(toasts, { ...toast, id: ++nextId }));

// Small messages at the bottom of the screen, drawn by ui/Toasts. A message
// leaves by itself; an error stays until dismissed.
export const toast = (text: string) => add({ kind: "message", text });
export const toastError = (text: string) => add({ kind: "error", text });
export const dismissToast = (id: number) => change((toasts) => toasts.filter((t) => t.id !== id));

// A message with an Undo button, one per item.
export function toastUndo(text: string, options: { key: string; undo: () => void; onEnd?: () => void }) {
  endUndo(options.key);
  add({ kind: "undo", text, ...options });
}

// Without a key: all of them, when the page is left.
export const endUndo = (key?: string) => change((toasts) => toasts.filter((t) => t.kind !== "undo" || (key !== undefined && t.key !== key)));

// The newest without an id. False when there's nothing to undo.
export function runUndo(id?: number): boolean {
  const { toasts } = useToasts.getState();
  const found = [...toasts].reverse().find((t) => t.kind === "undo" && (id === undefined || t.id === id));
  if (!found) return false;
  useToasts.setState({ toasts: toasts.filter((t) => t !== found) });
  found.undo?.();
  return true;
}
