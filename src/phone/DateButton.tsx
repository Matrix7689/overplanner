import type { ReactNode } from "react";

type Props = {
  label: string;
  value: string; // "YYYY-MM-DD", or "" for none
  onChange: (value: string) => void;
  className?: string;
  children: ReactNode;
};

// Looks like a button, but it's the browser's own date field, unseen on top, so
// a tap opens the phone's calendar.
export function DateButton({ label, value, onChange, className = "", children }: Props) {
  return (
    <span className={`relative inline-flex min-h-11 items-center has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-accent ${className}`}>
      {children}
      <input
        type="date"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          // With a mouse, only the field's small icon opens it otherwise.
          try {
            e.currentTarget.showPicker();
          } catch {
            // Not supported, or already open.
          }
        }}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </span>
  );
}
