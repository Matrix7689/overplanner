import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useBackLayer } from "../lib/useBackLayer";
import { useReturnFocus } from "./useReturnFocus";

type Props = {
  title: string;
  onClose: () => void;
  // A selector for what gets the focus on opening. The sheet itself otherwise.
  focus?: string;
  children: ReactNode;
  footer?: ReactNode; // stays in view while the rest scrolls
};

const BOTTOM = "pb-[max(1rem,env(safe-area-inset-bottom))]";

// A panel at the bottom of the screen, above the keyboard. Back, Escape, the
// close button and a tap outside all close it.
export function Sheet({ title, onClose, focus, children, footer }: Props) {
  const returnFocus = useReturnFocus();
  useBackLayer(true, onClose);
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="data-[state=open]:animate-overlay-show fixed inset-0 z-50 bg-(--overlay-bg)" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            const sheet = e.currentTarget as HTMLElement;
            ((focus && sheet.querySelector<HTMLElement>(focus)) || sheet).focus();
          }}
          // Escape first closes a list that's open under a field.
          onEscapeKeyDown={(e) => (e.target as Element).matches?.("[aria-activedescendant]") && e.preventDefault()}
          onCloseAutoFocus={returnFocus}
          className="pop-shadow data-[state=open]:animate-sheet-up fixed inset-x-0 bottom-(--keyboard,0px) z-50 flex max-h-[calc(100dvh-var(--keyboard,0px)-1.5rem)] flex-col rounded-t-3xl border-t border-line bg-surface outline-none"
        >
          <div className="flex items-center justify-between pt-2 pr-2 pl-4">
            <Dialog.Title className="min-w-0 truncate text-base font-semibold text-title">{title}</Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-body active:bg-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
            >
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <div className={`min-h-0 overflow-y-auto overscroll-contain px-4 pt-1 ${footer ? "pb-3" : BOTTOM}`}>{children}</div>
          {footer && <div className={`px-4 pt-1 ${BOTTOM}`}>{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
