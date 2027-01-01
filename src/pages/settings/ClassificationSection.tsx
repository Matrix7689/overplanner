import { useStore } from "../../store/useStore";
import { Slider } from "../../ui/Slider";
import { Section } from "./parts";

export function ClassificationSection() {
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  return (
    <Section title="Classification thresholds" description="How confident a category score must be to show as a chip.">
      <ThresholdSlider
        label="Auto-select at or above"
        value={settings.autoSelectThreshold}
        min={settings.maybeThreshold}
        onChange={(v) => updateSettings({ autoSelectThreshold: v })}
      />
      <ThresholdSlider
        label="Show as “Maybe” at or above"
        value={settings.maybeThreshold}
        max={settings.autoSelectThreshold}
        onChange={(v) => updateSettings({ maybeThreshold: v })}
      />
      <p className="text-xs text-faint">
        Scores below {settings.maybeThreshold.toFixed(2)} are hidden. If no chip reaches it, the item goes to Inbox.
      </p>
    </Section>
  );
}

function ThresholdSlider({
  label,
  value,
  min = 0,
  max = 1,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <span className="w-full text-body sm:w-48 sm:shrink-0">{label}</span>
      <Slider label={label} value={value} min={min} max={max} step={0.05} onChange={onChange} />
      <span className="w-10 text-right font-semibold text-title tabular-nums">{value.toFixed(2)}</span>
    </div>
  );
}
