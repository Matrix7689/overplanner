import { DEFAULT_SETTINGS } from "../../shared/types";
import type {
  BackupStatus,
  CategoryDef,
  CreateCategoryInput,
  ClassifierStatus,
  ClassifyRequest,
  ClassifyResult,
  CreateItemInput,
  Item,
  ItemQuery,
  Settings,
  SettingsPatch,
  UpdateCategoryInput,
  UpdateItemInput,
} from "../../shared/types";
import { isPhone } from "./usePhone";

// The PC didn't answer. The message completes "Couldn't save the item: …".
export class UnreachableError extends Error {
  constructor(message = "your PC can't be reached") {
    super(message);
  }
}

// A change was sent, but no answer came in time: it may have been saved.
export class UnconfirmedError extends UnreachableError {
  constructor() {
    super("Couldn't confirm that this was saved. The lists update once your PC can be reached.");
  }
}

let report: (reached: boolean) => void = () => {};
// Tells whether each request on a phone reached the PC.
export const onContact = (listener: typeof report) => void (report = listener);

const TIME_LIMIT_MS = 10_000;
const KEYWORD_LIMIT_MS = 5_000; // Add waits for these before it saves

// A phone can lose the PC at any time (asleep, Tailscale off), and a request
// could then hang for minutes, so there it gets a time limit.
async function reach(path: string, init: RequestInit, limit: number | null): Promise<Response> {
  if (!isPhone()) return fetch(path, init);
  const controller = new AbortController();
  const cancel = () => controller.abort();
  let timedOut = false;
  const timer = limit === null ? undefined : setTimeout(() => ((timedOut = true), cancel()), limit);
  if (init.signal?.aborted) cancel();
  init.signal?.addEventListener("abort", cancel);
  try {
    const res = await fetch(path, { ...init, signal: controller.signal });
    // What `tailscale serve` answers when the app isn't running.
    if (res.status === 502 || res.status === 503 || res.status === 504) throw new UnreachableError();
    report(true);
    return res;
  } catch (err) {
    if (init.signal?.aborted) throw err;
    report(false);
    throw timedOut && (init.method ?? "GET") !== "GET" ? new UnconfirmedError() : new UnreachableError();
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener("abort", cancel);
  }
}

// `limit` is in milliseconds, and null for none.
async function request<T>(path: string, init?: RequestInit, limit: number | null = TIME_LIMIT_MS): Promise<T> {
  const res = await reach(
    `/api${path}`,
    { ...init, headers: { "Content-Type": "application/json", ...init?.headers } },
    limit,
  );
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      if (typeof body?.error === "string") message = body.error;
    } catch {
      // Not JSON; keep the status line.
    }
    throw new Error(message);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

function json(method: string, body: unknown): RequestInit {
  return { method, body: JSON.stringify(body) };
}

// A server still running an older version than the page (after an update, before
// its restart) leaves out newer settings, so fill those in with the defaults.
async function requestSettings(init?: RequestInit): Promise<Settings> {
  const settings = await request<Settings>("/settings", init);
  return { ...DEFAULT_SETTINGS, ...settings, ui: { ...DEFAULT_SETTINGS.ui, ...settings.ui } };
}

export const api = {
  categories: () => request<CategoryDef[]>("/categories"),

  createCategory: (input: CreateCategoryInput) => request<CategoryDef[]>("/categories", json("POST", input)),

  updateCategory: (slug: string, patch: UpdateCategoryInput) =>
    request<CategoryDef[]>(`/categories/${encodeURIComponent(slug)}`, json("PATCH", patch)),

  deleteCategory: (slug: string) =>
    request<{ categories: CategoryDef[]; kept: number; toInbox: number }>(`/categories/${encodeURIComponent(slug)}`, { method: "DELETE" }),

  items: (query: ItemQuery = {}, signal?: AbortSignal) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
    const qs = params.toString();
    return request<Item[]>(`/items${qs ? `?${qs}` : ""}`, { signal });
  },

  createItem: (input: CreateItemInput) => request<Item>("/items", json("POST", input)),

  updateItem: (id: string, patch: UpdateItemInput) =>
    request<Item>(`/items/${encodeURIComponent(id)}`, json("PATCH", patch)),

  // keepalive: it may be sent while the page is closing.
  deleteItem: (id: string) => request<void>(`/items/${encodeURIComponent(id)}`, { method: "DELETE", keepalive: true }),

  classify: (input: ClassifyRequest, signal?: AbortSignal) =>
    request<ClassifyResult>("/classify", { ...json("POST", input), signal }, input.jev === false ? KEYWORD_LIMIT_MS : 15_000),

  classifierStatus: () => request<ClassifierStatus>("/classify/status"),

  backupStatus: () => request<BackupStatus>("/backup"),

  runBackup: () => request<BackupStatus>("/backup", { method: "POST" }, null),

  settings: () => requestSettings(),

  updateSettings: (patch: SettingsPatch) => requestSettings(json("PATCH", patch)),
};
