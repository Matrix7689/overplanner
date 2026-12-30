import { WakeSlider } from "./reactbits/WakeSlider";

type Props = {
  value: number;
  min: number;
  max: number;
  step: number;
  label: string;
  onChange: (value: number) => void;
};

export function Slider(props: Props) {
  return (
    <WakeSlider
      {...props}
      bars={20}
      height={44}
      restHeight={10}
      fillColor="var(--accent-color)"
      trackColor="color-mix(in srgb, var(--faint-text-color) 40%, var(--ui-bg))"
    />
  );
}
