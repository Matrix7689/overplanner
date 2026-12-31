import { useState } from "react";

// For onCloseAutoFocus: gives the focus back to what had it before the dialog
// opened. Radix only does that for its own trigger buttons.
export function useReturnFocus() {
  const [opener] = useState(() => document.activeElement);
  return (e: Event) => {
    e.preventDefault();
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
  };
}
