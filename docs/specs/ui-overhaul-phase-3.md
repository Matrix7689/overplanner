# UI overhaul, phase 3 plan: cards, numbers, loaders and Results (0.31.0)

**Goal:** Dashboard cards glow in their category's colour, numbers roll when they change, loading and progress marks match the rest, and the Results chart can be read day by day.

**Spec:** [ui-overhaul.md](ui-overhaul.md), sections 3, 4, 5.1, 5.2, 7.4 (chart only), 9 (phase 3) and 10.

**Limits:** no new dependencies, no API or data changes, `/capture/` untouched. Main download at most 290 kB gzip (it's 291.9 kB before this phase: the phone view's own limit was 294 kB). Phone download at most 45 kB.

**Already done:** sidebar lines (0.25.1) and toasts (0.27.0).

## Files

| Path | Holds |
|---|---|
| `src/ui/reactbits/SpotlightCard.tsx` | The glow, used by the cards in `GridLayout` |
| `src/ui/reactbits/Counter.tsx` | Rolling whole numbers: Dashboard totals, Results totals and the chart's readout |
| `src/ui/reactbits/StatusMark.tsx` | Running, done and failed mark. Replaces every spinner |
| `src/ui/reactbits/LatticeLoader.tsx`, `src/ui/Loading.tsx` | "Loading…", shown only after 300 ms |
| `src/ui/reactbits/ActivityRibbon.tsx` | The Results chart |
| `src/ui/GlowCard`, `RollingNumber`, `StatusMark`, `DayChart` | The names pages use for these copies |
| `src/components/useBackupMark.ts` | Turns the backup status into that mark |
| `src/components/LazyPages.tsx` | Results and Settings as downloads of their own |

## Rules decided here

- **The glow** follows a mouse only, not a finger, and turns off on every card during a drag. It also lights the card that holds keyboard focus. Agenda and Compact list rows have none.
- **Numbers** never roll when a page opens, only when a value changes while you look at it.
- **Backups:** the mark shows a tick or a cross for 2 seconds after a backup. The tick needs a new "last backed up" time, so a failed or unreachable backup never looks done.
- **The chart** opens on today. An empty period says "Nothing completed in the last 14 days". The 30 and 90 day choices and streaks stay in phase 4.
- **Lazy pages** are fetched a few seconds after the app opens, so visiting them doesn't wait, and a page left open during an update already has them. If one can't load, it says so and offers Reload.

## Tasks

- [x] **1. The five copies** and their wrappers.
- [x] **2. Use them** in the Dashboard, Results, backup, search, JEV and loading states.
- [x] **3. Lazy Results and Settings.**
- [x] **4. Check** with sections 9 (phase 3) and 10.3 of the spec.
- [x] **5. Documents and version.**

## Results

- Main file 284.9 kB gzip (limit 290, was 291.9 kB). CSS 20.3 kB (limit 22), phone download 15.8 kB (limit 45), Results 3.6 kB, Settings 1.5 kB and the theme colours section 8.5 kB.
- Mouse and long-press dragging work with no glow on any card, and lift and swap as fast as in 0.30.0.
- Left alone for 65 seconds, with a refresh in between: no animation replays and no repeated frames once the background has stopped (20 seconds). A refresh redraws the shiny buttons once, as before.
- Every day in the chart matches the saved items. Keyboard, mouse and finger all move it.
- Failed and successful backups, a page that can't be downloaded, a slow start, reduced motion, light, dark, custom colours and a system theme change while open were checked in Chrome. Phone pages at 360px have no sideways scrolling.
- Not tested: a real phone, and Firefox.

## Differences from the spec

- `StatusMark` uses CSS instead of Motion, and `Counter` handles whole numbers only. Both are smaller that way.
- The glow listens on each card, not on the whole window.
- The tick in Force Backup says "done"; the text beside it goes straight to the new time.
