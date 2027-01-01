import { PaletteEditor } from "../../components/PaletteEditor";
import { Section } from "./parts";

export function ThemeColorsSection() {
  return (
    <Section
      title="Theme colors"
      description="Pick a preset or type your own HEX codes. The previews update as you go, and Apply changes the whole app. The phone capture app keeps the default colors."
    >
      <PaletteEditor />
    </Section>
  );
}
