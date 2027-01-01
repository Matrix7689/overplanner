import type { Theme } from "../../../shared/types";
import { useStore } from "../../store/useStore";
import { Segmented } from "../../ui/Segmented";

const THEMES: { value: Theme; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function ThemeChoice() {
  const theme = useStore((s) => s.settings.ui.theme);
  const setTheme = useStore((s) => s.setTheme);
  return (
    <>
      <div>
        <Segmented label="Theme" value={theme} onChange={setTheme} options={THEMES} />
      </div>
      {theme === "system" && <p className="text-xs text-faint">Follows your device's light or dark setting.</p>}
    </>
  );
}
