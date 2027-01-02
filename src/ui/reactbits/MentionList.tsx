// Adapted from ReactBits "MentionDeck", (c) 2026 David Haz, MIT + Commons
// Clause: see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Micro/MentionDeck/MentionDeck.tsx
//
// Changes: only the list and its gliding highlight; the field stays ours (Quick
// Add's text area), which keeps the focus and handles the keys. The highlight is
// CSS, so reduced motion is the page's own rule. Opens below, over the page, or
// pushes what follows down on phones.
import { useLayoutEffect, useRef, type ReactNode } from "react";

export type MentionOption = { value: string; label: string; marker?: ReactNode };

type Props = {
  id: string;
  label: string;
  options: MentionOption[];
  index: number;
  onIndex: (index: number) => void;
  onPick: (index: number) => void;
};

export const optionId = (id: string, index: number) => `${id}-${index}`;

export function MentionList({ id, label, options, index, onIndex, onPick }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);

  // By hand, not scrollIntoView, which would also scroll the page.
  useLayoutEffect(() => {
    const panel = list.current;
    const row = panel?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!panel || !row || !pill.current) return;
    pill.current.style.transform = `translateY(${row.offsetTop}px)`;
    pill.current.style.height = `${row.offsetHeight}px`;
    if (row.offsetTop < panel.scrollTop) panel.scrollTop = row.offsetTop - 4;
    else if (row.offsetTop + row.offsetHeight > panel.scrollTop + panel.clientHeight) panel.scrollTop = row.offsetTop + row.offsetHeight - panel.clientHeight + 4;
  }, [index, options]);

  return (
    <div
      ref={list}
      id={id}
      role="listbox"
      aria-label={label}
      // The field keeps the focus, and a phone its keyboard.
      onMouseDown={(e) => e.preventDefault()}
      className="pop-shadow animate-pop relative z-[60] max-h-60 overflow-y-auto overscroll-contain rounded-xl border border-line bg-surface p-1 max-md:max-h-48 md:absolute md:top-full md:left-0 md:mt-1.5 md:w-72"
    >
      <span
        ref={pill}
        className="pointer-events-none absolute inset-x-1 top-0 rounded-lg bg-soft transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
        aria-hidden
      />
      {options.map((o, i) => (
        <div
          key={o.value}
          id={optionId(id, i)}
          role="option"
          aria-selected={i === index}
          onPointerMove={(e) => e.pointerType === "mouse" && i !== index && onIndex(i)}
          onClick={() => onPick(i)}
          className={`relative flex h-9 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-sm select-none max-md:h-11 max-md:text-base ${i === index ? "text-title" : "text-body"}`}
        >
          {o.marker}
          <span className="min-w-0 truncate">{o.label}</span>
        </div>
      ))}
    </div>
  );
}
