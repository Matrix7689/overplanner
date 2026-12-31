import { create } from "zustand";

export type Toast = { id: number; kind: "message" | "error"; text: string };

const MAX = 3;
let nextId = 0;

// The newest is last. Over the limit the oldest message goes; an error only
// goes when it's dismissed, so with four of those the oldest waits its turn.
export function withToast(toasts: Toast[], toast: Toast): Toast[] {
  if (toast.kind === "error" && toasts.some((t) => t.kind === "error" && t.text === toast.text)) return toasts;
  const next = [...toasts, toast];
  const oldest = next.length > MAX ? next.find((t) => t.kind === "message" && t !== toast) : undefined;
  return oldest ? next.filter((t) => t !== oldest) : next;
}

export const shownToasts = (toasts: Toast[]) => toasts.slice(-MAX);

export const useToasts = create<{ toasts: Toast[] }>(() => ({ toasts: [] }));

const add = (kind: Toast["kind"], text: string) =>
  useToasts.setState((s) => ({ toasts: withToast(s.toasts, { id: ++nextId, kind, text }) }));

// Small messages at the bottom of the screen, drawn by ui/Toasts. A message
// leaves by itself; an error stays until dismissed.
export const toast = (text: string) => add("message", text);
export const toastError = (text: string) => add("error", text);
export const dismissToast = (id: number) => useToasts.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
