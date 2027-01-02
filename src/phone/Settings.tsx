import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { FONTS } from "../lib/fonts";
import { DEFAULT_PALETTE, presetFor } from "../lib/palette";
import { backupLabel } from "../lib/phoneHome";
import { BackupSection } from "../pages/settings/BackupSection";
import { CategoriesSection } from "../pages/settings/CategoriesSection";
import { ClassificationSection } from "../pages/settings/ClassificationSection";
import { FontSection } from "../pages/settings/FontSection";
import { GoalsSection } from "../pages/settings/GoalsSection";
import { IntegrationsSection } from "../pages/settings/IntegrationsSection";
import { JevSection } from "../pages/settings/JevSection";
import { SECTIONS, sectionId } from "../pages/settings/sections";
import { ThemeChoice } from "../pages/settings/ThemeChoice";
import { ThemeColorsSection } from "../pages/settings/ThemeColorsSection";
import { useStore } from "../store/useStore";
import { Glyph, LinkRow, List } from "./List";

// By title, like SECTIONS. Appearance isn't here: the theme is in the list.
const SCREENS: Record<string, ComponentType> = {
  "Theme colors": ThemeColorsSection,
  Font: FontSection,
  Categories: CategoriesSection,
  "Classification thresholds": ClassificationSection,
  Goals: GoalsSection,
  Backup: BackupSection,
  JEV: JevSection,
  Integrations: IntegrationsSection,
};

const screenFor = (hash: string) => Object.keys(SCREENS).find((title) => `#${sectionId(title)}` === hash);

// On a section's history entry, when the list is the entry before it.
const FROM_LIST = { fromList: true };

// A list, and one section at a time at the address it has on wide screens.
export function Settings() {
  const { hash, state, key } = useLocation();
  const navigate = useNavigate();
  const title = screenFor(hash);
  const fromList = (state as { fromList?: boolean } | null)?.fromList === true;

  // Opened from a link: put the list behind it, so Back goes there first. The
  // section stays on screen while that happens.
  const linked = title !== undefined && !fromList;
  const [opening, setOpening] = useState<string | null>(null);
  const handled = useRef("");
  useEffect(() => {
    if (!linked || handled.current === key) return;
    handled.current = key;
    setOpening(title);
    void (async () => {
      await navigate("/settings", { replace: true });
      await navigate(`/settings${hash}`, { state: FROM_LIST });
      setOpening(null);
    })();
  }, [linked, key, title, hash, navigate]);

  const Screen = SCREENS[opening ?? title ?? ""];
  return Screen ? <Screen /> : <SettingsList />;
}

function SettingsList() {
  const ui = useStore((s) => s.settings.ui);
  const categories = useStore((s) => s.categories);
  const classifier = useStore((s) => s.classifier);
  const backup = useStore((s) => s.backup);
  const refreshBackup = useStore((s) => s.refreshBackup);
  useEffect(() => void refreshBackup(), [refreshBackup]);

  const status = backup && backupLabel(backup);
  const row = (title: string, value?: ReactNode) => {
    const { label, icon } = SECTIONS.find((s) => s.title === title)!;
    return (
      <LinkRow
        to={`/settings#${sectionId(title)}`}
        state={FROM_LIST}
        icon={<Glyph icon={icon} />}
        title={label ?? title}
        end={value && <span className="text-caption">{value}</span>}
      />
    );
  };

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight text-title">Settings</h1>
      <div className="mt-4 space-y-5">
        <Group title="Look">
          <div className="mb-3 space-y-1.5">
            <ThemeChoice />
          </div>
          <List>
            {row("Theme colors", presetFor(ui.customPalette ?? DEFAULT_PALETTE)?.name ?? "Custom")}
            {row("Font", FONTS.find((f) => f.id === ui.font)?.label)}
          </List>
        </Group>
        <Group title="Organize">
          <List>
            {row("Categories", categories.length)}
            {row("Classification thresholds")}
            {row("Goals", ui.weeklyGoal === null ? "Off" : `${ui.weeklyGoal} a week`)}
          </List>
        </Group>
        <Group title="Data and connections">
          <List>
            {row("Backup", status && <span className={status.failed ? "font-medium text-warn" : ""}>{status.text}</span>)}
            {row("JEV", classifier && (classifier.jev.configured ? "On" : "Not set up"))}
            {row("Integrations")}
          </List>
        </Group>
      </div>
    </>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-1.5 px-1 text-sm font-semibold text-caption">{title}</h2>
      {children}
    </section>
  );
}
