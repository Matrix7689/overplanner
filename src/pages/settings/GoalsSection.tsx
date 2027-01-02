import { useId, useState } from "react";
import { useStore } from "../../store/useStore";
import { Switch } from "../../ui/Switch";
import { Section } from "./parts";

const MAX = 200;

export function GoalsSection() {
  const { weeklyGoal, celebrate } = useStore((s) => s.settings.ui);
  const updateSettings = useStore((s) => s.updateSettings);
  const hint = useId();

  // What's typed, while it isn't a goal that can be saved.
  const [draft, setDraft] = useState<string | null>(null);
  const change = (text: string) => {
    const n = Number(text);
    const valid = text === "" || (Number.isInteger(n) && n >= 1 && n <= MAX);
    setDraft(valid ? null : text);
    if (valid) updateSettings({ ui: { weeklyGoal: text === "" ? null : n } });
  };

  return (
    <Section title="Goals" description="Weeks start on Monday. Only completed tasks count, not notes.">
      <div className="space-y-1.5 text-sm">
        <label className="flex flex-wrap items-center gap-3">
          <span className="text-body">Tasks to complete per week</span>
          <input
            inputMode="numeric"
            autoComplete="off"
            value={draft ?? weeklyGoal ?? ""}
            onChange={(e) => change(e.target.value.trim())}
            placeholder="Off"
            aria-invalid={draft !== null}
            aria-describedby={hint}
            className="w-20 rounded-lg border border-line bg-transparent px-2 py-1 text-sm text-title outline-none placeholder:text-faint focus:border-accent aria-invalid:border-danger max-md:h-11 max-md:text-base"
          />
        </label>
        <p id={hint} role={draft === null ? undefined : "alert"} className={`text-xs max-md:text-sm ${draft === null ? "text-caption" : "text-danger"}`}>
          {draft === null ? "Leave it empty for no goal." : `Not saved. Use a whole number from 1 to ${MAX}.`}
        </p>
      </div>
      <Switch checked={celebrate} onChange={(on) => updateSettings({ ui: { celebrate: on } })}>
        Celebrate completed tasks with a small burst
      </Switch>
    </Section>
  );
}
