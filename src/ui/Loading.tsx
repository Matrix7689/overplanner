import { useEffect, useState } from "react";
import { LatticeLoader } from "./reactbits/LatticeLoader";

const DELAY_MS = 300;

// Shown only when loading takes a moment, so quick loads don't flash it.
export function Loading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-20 text-sm text-caption">
      {slow && (
        <>
          <LatticeLoader /> Loading…
        </>
      )}
    </div>
  );
}
