// Adapted from ReactBits "LatticeLoader", (c) 2026 David Haz, MIT + Commons
// Clause: see LICENSE.md in this folder.
// https://github.com/DavidHDev/react-bits/blob/9dccc7e/src/ts-tailwind/Micro/LatticeLoader/LatticeLoader.tsx
//
// Changes: only the dots are left, in the "orbit" pattern and without the timer
// or done and failed states; the keyframes are in src/index.css; our colours.
const ORBIT = [0, 1, 2, 7, null, 3, 6, 5, 4];
const STEP_MS = 108;
const CYCLE_MS = ORBIT.length * STEP_MS - STEP_MS; // eight dots, one after another

export function LatticeLoader() {
  return (
    <span aria-hidden className="grid grid-cols-3 gap-0.5">
      {ORBIT.map((order, i) => (
        <span
          key={i}
          className={`size-1.5 rounded-full bg-accent ${order === null ? "opacity-10" : "opacity-15 motion-reduce:opacity-70 motion-safe:animate-[lattice-on_infinite_ease-in-out]"}`}
          style={order === null ? undefined : { animationDuration: `${CYCLE_MS}ms`, animationDelay: `${order * STEP_MS - CYCLE_MS * 2}ms` }}
        />
      ))}
    </span>
  );
}
