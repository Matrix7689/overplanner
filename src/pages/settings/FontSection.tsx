import { FONTS } from "../../lib/fonts";
import { useStore } from "../../store/useStore";
import { Section } from "./parts";

export function FontSection() {
  return (
    <Section title="Font" description="Bundled with the app, so it works offline. Applies straight away.">
      <FontPicker />
    </Section>
  );
}

function FontPicker() {
  const font = useStore((s) => s.settings.ui.font);
  const updateSettings = useStore((s) => s.updateSettings);

  return (
    <div role="radiogroup" aria-label="Font" className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {FONTS.map((f) => (
        <button
          key={f.id}
          type="button"
          role="radio"
          aria-checked={font === f.id}
          aria-label={f.label}
          onClick={() => updateSettings({ ui: { font: f.id } })}
          style={{ fontFamily: f.stack }}
          className={`rounded-xl border p-3 text-left transition-colors hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
            font === f.id ? "border-accent bg-soft" : "border-line"
          }`}
        >
          <span className="block text-sm font-semibold text-title">{f.label}</span>
          <span className="mt-0.5 block text-xs text-caption">Order new beans by Friday, 12:30</span>
        </button>
      ))}
    </div>
  );
}
