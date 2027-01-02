import { useLocation, useNavigate } from "react-router";
import type { DashboardLayout } from "../../shared/types";
import { DASHBOARD_LAYOUTS } from "../lib/dashboardLayouts";
import { useStore } from "../store/useStore";
import { Select } from "../ui/Select";

// Switches the Dashboard layout from the top bar, so it's only there on the
// Dashboard. The same setting is in Settings > Appearance.
export function LayoutPicker() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const ready = useStore((s) => s.status === "ready");
  const layout = useStore((s) => s.settings.ui.dashboardLayout);
  const updateSettings = useStore((s) => s.updateSettings);

  if (pathname !== "/" || !ready || new URLSearchParams(search).get("view") === "review") return null;

  const change = (value: string) => {
    updateSettings({ ui: { dashboardLayout: value as DashboardLayout } });
    // Drop the category picked in Agenda, which the other layouts don't use.
    if (search) navigate("/", { replace: true });
  };

  return (
    <Select
      label="Dashboard layout"
      value={layout}
      onChange={change}
      options={DASHBOARD_LAYOUTS}
      size="xs"
      iconOnlyOnPhones
      className="shrink-0 sm:w-34"
    />
  );
}
