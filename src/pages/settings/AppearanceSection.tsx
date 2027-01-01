import { DASHBOARD_LAYOUTS } from "../../lib/dashboardLayouts";
import { useStore } from "../../store/useStore";
import { Segmented } from "../../ui/Segmented";
import { Section } from "./parts";
import { ThemeChoice } from "./ThemeChoice";

// Wide screens only: phones always show their own Home, and have the theme in
// their list of settings.
export function AppearanceSection() {
  const layout = useStore((s) => s.settings.ui.dashboardLayout);
  const updateSettings = useStore((s) => s.updateSettings);
  return (
    <Section title="Appearance" description="Saved in settings.json, so it follows you across devices.">
      <ThemeChoice />
      <div>
        <p className="mb-1.5 text-sm text-body">Dashboard layout</p>
        <Segmented
          label="Dashboard layout"
          value={layout}
          onChange={(dashboardLayout) => updateSettings({ ui: { dashboardLayout } })}
          options={DASHBOARD_LAYOUTS.map(({ value, label }) => ({ value, label }))}
        />
      </div>
      <p className="text-xs text-faint">{DASHBOARD_LAYOUTS.find((l) => l.value === layout)?.description}</p>
    </Section>
  );
}
