import { create } from "zustand";
import { DEFAULT_SETTINGS, displayTitle, isCurrent, isNote } from "../../shared/types";
import type {
  BackupStatus,
  CategoryDef,
  Classification,
  CreateCategoryInput,
  ClassifierStatus,
  CreateItemInput,
  Item,
  ItemStatus,
  Settings,
  SettingsPatch,
  SidebarSection,
  Theme,
  UpdateCategoryInput,
  UpdateItemInput,
} from "../../shared/types";
import { api, onContact, UnconfirmedError } from "../lib/api";
import { putBack, withoutHidden } from "../lib/pendingDeletes";
import { mergeSettings } from "../lib/settings";
import { endUndo, toastError, toastUndo } from "../lib/toasts";

type LoadStatus = "loading" | "ready" | "error";

type OnError = (message: string) => void;

type State = {
  status: LoadStatus;
  loadError: string | null; // why loading failed, also between tries
  // Phones only: the last request didn't reach the PC, and when the items on
  // screen were read. Cleared by the next refresh that works.
  unreachable: boolean;
  itemsAt: number | null;

  categories: CategoryDef[];
  items: Item[]; // open and done items, newest first. Deleted items are never loaded.
  hidden: string[]; // ids deleted here. The server hears of it when Undo is over
  settings: Settings;
  classifier: ClassifierStatus | null; // null until loaded or if unavailable
  backup: BackupStatus | null;

  load: () => Promise<void>;
  refreshClassifier: () => Promise<void>;
  refreshBackup: () => Promise<void>;
  refreshItems: () => Promise<void>;
  forceBackup: () => Promise<void>;

  // The item open in the editor, if any.
  editingId: string | null;
  openEditor: (id: string) => void;
  closeEditor: () => void;

  // Mutations return null when the server rejects them. The reason goes to
  // `onError`, for a form that shows it itself, or else to a toast.
  addItem: (input: CreateItemInput, onError?: OnError) => Promise<Item | null>;
  updateItem: (id: string, patch: UpdateItemInput, onError?: OnError) => Promise<Item | null>;
  // Whether it was saved. Done and archived can be undone for a moment.
  setStatus: (id: string, status: Exclude<ItemStatus, "deleted">, onError?: OnError) => Promise<boolean>;
  // Files an Inbox item, with Undo.
  fileItem: (id: string, categories: string[], classification: Classification, onError?: OnError) => Promise<boolean>;
  deleteItem: (id: string) => void;
  setCategories: (id: string, categories: string[]) => Promise<void>;
  updateSettings: (patch: SettingsPatch) => void;
  setTheme: (theme: Theme) => void;
  toggleSidebar: () => void;
  toggleSection: (section: SidebarSection) => void;
  setDashboardOrder: (slugs: string[]) => void;
  // Returns the server's reason if the change was refused, otherwise null.
  addCategory: (input: CreateCategoryInput) => Promise<string | null>;
  updateCategory: (slug: string, patch: UpdateCategoryInput) => Promise<string | null>;
  deleteCategory: (slug: string) => Promise<void>;
};

const LOAD_ATTEMPTS = 5;
const SETTINGS_SAVE_DELAY_MS = 400;

let pendingSettings: SettingsPatch = {};
let settingsTimer: ReturnType<typeof setTimeout> | undefined;
let savingSettings = false;
let savedSettings = DEFAULT_SETTINGS; // the server's latest answer

// Two quick changes (say, fold a section then collapse the sidebar) are saved together.
const mergePatches = (a: SettingsPatch, b: SettingsPatch): SettingsPatch => ({ ...a, ...b, ...((a.ui || b.ui) && { ui: { ...a.ui, ...b.ui } }) });

export const useStore = create<State>()((set, get) => {
  const fail = (action: string, err: unknown, onError: OnError = toastError) =>
    onError(err instanceof UnconfirmedError ? err.message : `Couldn't ${action}: ${err instanceof Error ? err.message : String(err)}`);

  const replaceItem = (item: Item) => set((s) => ({ items: s.items.map((it) => (it.id === item.id ? item : it)) }));

  // What the server has, with any change since then that isn't sent yet.
  const showSaved = (settings: Settings) => {
    savedSettings = settings;
    set({ settings: mergeSettings(settings, pendingSettings) });
  };

  // One at a time, so an older answer can't replace a newer choice.
  const saveSettings = async () => {
    if (savingSettings) return;
    savingSettings = true;
    const toSave = pendingSettings;
    pendingSettings = {};
    try {
      showSaved(await api.updateSettings(toSave));
      // The backup folder and retention live in settings.
      if ("backupPath" in toSave || "backupKeep" in toSave) void get().refreshBackup();
    } catch (err) {
      fail("save settings", err);
      showSaved(savedSettings);
      // It may have been saved without the answer arriving.
      await api.settings().then(showSaved, () => {});
    }
    savingSettings = false;
    if (Object.keys(pendingSettings).length > 0) {
      clearTimeout(settingsTimer);
      settingsTimer = setTimeout(() => void saveSettings(), SETTINGS_SAVE_DELAY_MS);
    }
  };

  return {
    status: "loading",
    loadError: null,
    unreachable: false,
    itemsAt: null,
    categories: [],
    items: [],
    hidden: [],
    settings: DEFAULT_SETTINGS,
    classifier: null,
    backup: null,
    editingId: null,

    openEditor: (id) => set({ editingId: id }),
    closeEditor: () => set({ editingId: null }),

    load: async () => {
      set({ status: "loading", loadError: null });
      // The API can start a moment after the web app in dev, so retry briefly.
      for (let attempt = 1; ; attempt++) {
        try {
          const [categories, items, settings] = await Promise.all([api.categories(), api.items(), api.settings()]);
          showSaved(settings);
          set({ status: "ready", loadError: null, unreachable: false, itemsAt: Date.now(), categories, items: withoutHidden(items, get().hidden) });
          void get().refreshClassifier();
          void get().refreshBackup();
          return;
        } catch (err) {
          const last = attempt >= LOAD_ATTEMPTS;
          set({ status: last ? "error" : "loading", loadError: err instanceof Error ? err.message : String(err) });
          if (last) return;
          await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
        }
      }
    },

    // Optional: without it the app works with keyword suggestions only.
    refreshClassifier: async () => {
      try {
        set({ classifier: await api.classifierStatus() });
      } catch {
        // Leave the previous status in place.
      }
    },

    // Applies at once (useThemeSync reacts to the store) and saves to
    // settings.json under ui.theme.
    setTheme: (theme) => get().updateSettings({ ui: { theme } }),

    // Sidebar layout is saved with the other UI preferences.
    toggleSidebar: () => get().updateSettings({ ui: { sidebarCollapsed: !get().settings.ui.sidebarCollapsed } }),

    setDashboardOrder: (slugs) => get().updateSettings({ ui: { dashboardOrder: slugs } }),

    addCategory: async (input) => {
      try {
        set({ categories: await api.createCategory(input) });
        return null;
      } catch (err) {
        return err instanceof Error ? err.message : String(err);
      }
    },

    updateCategory: async (slug, patch) => {
      try {
        set({ categories: await api.updateCategory(slug, patch) });
        return null;
      } catch (err) {
        return err instanceof Error ? err.message : String(err);
      }
    },

    // The server moves the category's items, so they're read back afterwards.
    deleteCategory: async (slug) => {
      try {
        const { categories } = await api.deleteCategory(slug);
        set({ categories });
        await get().refreshItems();
      } catch (err) {
        fail("delete the category", err);
      }
    },

    toggleSection: (section) => {
      const folded = get().settings.ui.collapsedSections;
      get().updateSettings({
        ui: { collapsedSections: folded.includes(section) ? folded.filter((s) => s !== section) : [...folded, section] },
      });
    },

    // Items can arrive from elsewhere (the phone's capture app). Failures are
    // ignored: the next refresh tries again and what's on screen stays.
    refreshItems: async () => {
      try {
        const items = await api.items();
        set({ items: withoutHidden(items, get().hidden), itemsAt: Date.now(), unreachable: false });
      } catch {
        // Keep the current list.
      }
    },

    refreshBackup: async () => {
      try {
        set({ backup: await api.backupStatus() });
      } catch {
        // Leave the previous status in place.
      }
    },

    // Shows the run as in progress, then the result. A failed backup comes
    // back as a status with lastError, which the backup widgets display.
    forceBackup: async () => {
      set((s) => ({ backup: s.backup && { ...s.backup, running: true } }));
      try {
        set({ backup: await api.runBackup() });
      } catch (err) {
        fail("back up", err);
        await get().refreshBackup();
      }
    },

    addItem: async (input, onError) => {
      try {
        const item = await api.createItem(input);
        // Already there when an earlier try did reach the PC.
        set((s) => ({ items: [item, ...s.items.filter((it) => it.id !== item.id)] }));
        return item;
      } catch (err) {
        fail("add the item", err, onError);
        return null;
      }
    },

    updateItem: async (id, patch, onError) => {
      try {
        const item = await api.updateItem(id, patch);
        replaceItem(item);
        if (patch.status || patch.categories) endUndo(id);
        if (patch.status === "done" || patch.status === "archived") {
          toastUndo(`${patch.status === "done" ? "Completed" : "Archived"} “${displayTitle(item)}”`, {
            key: id,
            undo: () => void get().updateItem(id, { status: isNote(item) ? "active" : "open" }),
          });
        }
        return item;
      } catch (err) {
        fail("save the item", err, onError);
        return null;
      }
    },

    setStatus: async (id, status, onError) => (await get().updateItem(id, { status }, onError)) !== null,

    fileItem: async (id, slugs, classification, onError) => {
      if (!(await get().updateItem(id, { categories: slugs, classification }, onError))) return false;
      const name = get().categories.find((c) => c.slug === slugs[0])?.name ?? slugs[0];
      toastUndo(`Moved to ${slugs.length === 1 ? name : `${slugs.length} categories`}`, {
        key: id,
        // Without its scores, or the server would learn "not this category".
        undo: () => void get().updateItem(id, { categories: [], classification: { method: "manual", scores: {} } }),
      });
      return true;
    },

    // Gone from the screen at once. The server can't bring a deleted item back,
    // so it's only told when Undo is over.
    deleteItem: (id) => {
      const item = get().items.find((it) => it.id === id);
      if (!item) return;
      const restore = () => {
        set((s) => ({ hidden: s.hidden.filter((h) => h !== id), items: putBack(s.items, item) }));
        void get().refreshItems(); // it may have changed meanwhile
      };
      set((s) => ({
        hidden: [...s.hidden, id],
        items: s.items.filter((it) => it.id !== id),
        editingId: s.editingId === id ? null : s.editingId,
      }));
      toastUndo(`Deleted “${displayTitle(item)}”`, {
        key: id,
        undo: restore,
        onEnd: () =>
          void api.deleteItem(id).catch((err) => {
            restore();
            fail("delete the item", err);
          }),
      });
    },

    setCategories: async (id, categories) => {
      await get().updateItem(id, { categories });
    },

    // Applied locally at once and saved after a short pause, so dragging a
    // slider doesn't write settings.json on every step.
    updateSettings: (patch) => {
      set((s) => ({ settings: mergeSettings(s.settings, patch) }));
      pendingSettings = mergePatches(pendingSettings, patch);
      clearTimeout(settingsTimer);
      settingsTimer = setTimeout(() => void saveSettings(), SETTINGS_SAVE_DELAY_MS);
    },
  };
});

// After the PC was out of reach, a save may have worked without the phone
// knowing, so the first answer from it reads the items again.
onContact((reached) => {
  const { unreachable, status, refreshItems } = useStore.getState();
  if (reached === !unreachable) return;
  useStore.setState({ unreachable: !reached });
  if (reached && status === "ready") void refreshItems();
});

// Helpers that operate on plain arrays. Components select `items` from the
// store and derive views with useMemo, so selectors never return new arrays.

// A category and all its subcategories (any depth).
export function withDescendants(categories: CategoryDef[], slug: string): Set<string> {
  const slugs = new Set([slug]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const c of categories) {
      if (c.parent && slugs.has(c.parent) && !slugs.has(c.slug)) {
        slugs.add(c.slug);
        grew = true;
      }
    }
  }
  return slugs;
}

// Items filed under any of the given slugs, each once.
export function inCategories<T extends Item>(items: T[], slugs: Set<string>): T[] {
  return items.filter((it) => it.status !== "deleted" && it.categories.some((s) => slugs.has(s)));
}

// Open tasks and active notes that have no category yet.
export function inboxItems(items: Item[]): Item[] {
  return items.filter((it) => isCurrent(it) && it.categories.length === 0);
}

// Open tasks plus active notes per category.
export function openCountBySlug(items: Item[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const it of items) {
    if (!isCurrent(it)) continue;
    for (const slug of it.categories) counts[slug] = (counts[slug] ?? 0) + 1;
  }
  return counts;
}
