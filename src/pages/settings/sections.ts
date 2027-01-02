import { CloudUpload, Palette, Plug, Sparkles, SlidersHorizontal, SunMoon, Tags, Target, Type, type LucideIcon } from "lucide-react";

// The sections, in page order, for the navigation beside them and the phone's list. Each title's
// slug is its section's anchor; `label` shortens a long title in the nav.
export const SECTIONS: { title: string; label?: string; icon: LucideIcon }[] = [
  { title: "Appearance", icon: SunMoon },
  { title: "Font", icon: Type },
  { title: "Theme colors", icon: Palette },
  { title: "Classification thresholds", label: "Classification", icon: SlidersHorizontal },
  { title: "Goals", icon: Target },
  { title: "Backup", icon: CloudUpload },
  { title: "JEV", icon: Sparkles },
  { title: "Integrations", icon: Plug },
  { title: "Categories", icon: Tags },
];

export const sectionId = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
