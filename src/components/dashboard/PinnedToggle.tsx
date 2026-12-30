import { Pin } from "lucide-react";
import { Button } from "../../ui/Button";

// Shows only pinned tasks, and hides categories without any.
export function PinnedToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <Button variant={on ? "solid" : "glass"} size="xs" specular aria-pressed={on} onClick={onToggle}>
      <Pin className="size-3.5" aria-hidden />
      Pinned Tasks
    </Button>
  );
}
