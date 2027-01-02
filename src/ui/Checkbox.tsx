import { SpringCheck } from "./reactbits/SpringCheck";

type Props = {
  checked: boolean;
  onChange: (checked: boolean, box: Element) => void;
  round?: boolean;
  label: string;
  className?: string;
};

export function Checkbox({ checked, onChange, round, label, className }: Props) {
  return (
    <SpringCheck
      checked={checked}
      onChange={onChange}
      label={label}
      size={round ? 20 : 18}
      radius={round ? 10 : 6}
      ringColor="var(--faint-text-color)"
      fillColor="var(--accent-color)"
      checkColor="var(--on-action-color)"
      className={className}
    />
  );
}
