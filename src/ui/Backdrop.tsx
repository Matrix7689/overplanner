import { lazy, Suspense, useEffect, useRef, useState, type ComponentProps, type ComponentType } from "react";
import type GhostFibersCopy from "./reactbits/GhostFibers";
import { useMediaQuery, useReducedMotion, useResolvedColors } from "./reactbits/environment";

// Decoration only, so a failed download leaves the plain page glow.
const GhostFibers = lazy<ComponentType<ComponentProps<typeof GhostFibersCopy>>>(() =>
  import("./reactbits/GhostFibers").catch(() => ({ default: () => null })),
);

const IDLE_MS = 20_000;
const ACTIVITY = ["pointermove", "pointerdown", "keydown", "wheel", "touchmove"] as const;

// False after a while without mouse, touch or keyboard input.
function useActive(): boolean {
  const [active, setActive] = useState(true);
  useEffect(() => {
    let seen = performance.now();
    let timer = 0;
    const check = () => {
      const left = IDLE_MS - (performance.now() - seen);
      timer = left > 0 ? window.setTimeout(check, left) : 0;
      if (!timer) setActive(false);
    };
    const onActivity = () => {
      seen = performance.now();
      if (timer) return;
      timer = window.setTimeout(check, IDLE_MS);
      setActive(true);
    };
    timer = window.setTimeout(check, IDLE_MS);
    for (const type of ACTIVITY) window.addEventListener(type, onActivity, { passive: true, capture: true });
    return () => {
      clearTimeout(timer);
      for (const type of ACTIVITY) window.removeEventListener(type, onActivity, { capture: true });
    };
  }, []);
  return active;
}

// Ribbons of fine fibers behind the page, in the theme's two accents. They
// drift slowly while the app is in use and hold still when it's idle, or always
// with reduced motion. The parent must be positioned and isolated.
export function Backdrop({ dark }: { dark: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const colors = useResolvedColors(ref, ["var(--accent-color)", "var(--accent-2-color)"]);
  const active = useActive();
  const still = useReducedMotion();
  const small = useMediaQuery("(max-width: 47.99rem)");

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-60 [mask-image:linear-gradient(to_bottom,black_35%,transparent)] dark:opacity-80"
    >
      {colors && (
        <Suspense fallback={null}>
          <GhostFibers
            glowColor={colors[0]}
            secondaryColor={colors[1]}
            gradient="along"
            lightMode={!dark}
            paused={!active || still}
            speed={0.35}
            flow={0.15}
            layers={small ? 2 : 3}
            threads={small ? 40 : 60}
            density={0.8}
            particles={0.3}
            sparkle={0.2}
            glow={0.7}
            brightness={1.15}
            vignette={0}
            grain={0}
            dpr={1}
          />
        </Suspense>
      )}
    </div>
  );
}
