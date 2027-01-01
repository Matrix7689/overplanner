import type { Settings, SettingsPatch } from "../../shared/types";

// `ui` is merged key by key, so a patch only needs what changed.
export const mergeSettings = (settings: Settings, patch: SettingsPatch): Settings =>
  ({ ...settings, ...patch, ui: { ...settings.ui, ...patch.ui } }) as Settings;
