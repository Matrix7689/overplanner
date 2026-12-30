import { RotateCcw } from "lucide-react";
import { useStore } from "../../store/useStore";
import { Button } from "../../ui/Button";

// Puts the categories back in their usual order. Only there after a drag.
export function ResetOrder() {
  const savedOrder = useStore((s) => s.settings.ui.dashboardOrder);
  const setDashboardOrder = useStore((s) => s.setDashboardOrder);
  if (savedOrder.length === 0) return null;
  return (
    <Button variant="glass" size="xs" specular onClick={() => setDashboardOrder([])}>
      <RotateCcw className="size-3.5" aria-hidden />
      Reset order
    </Button>
  );
}
