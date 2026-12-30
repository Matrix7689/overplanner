# Phase 2 record: controls (0.25.0)

**Goal:** the controls in `src/ui/` use adapted ReactBits components. Pages keep using the same wrappers.

**Spec:** [ui-overhaul.md](ui-overhaul.md), sections 3, 4, 8, 9 (phase 2) and 10.

## What is where

| Wrapper | Copy in `src/ui/reactbits/` | Note |
|---|---|---|
| `Checkbox` | `SpringCheck` | Box only. Enter still doesn't toggle it |
| `Switch` (new) | `SquishSwitch` | Used for the two on/off settings in the category editor |
| `Segmented` | `RubberSegment` | One Tab stop, then arrow keys, Home and End |
| `Slider` | `WakeSlider` | 20 bars. Page Up and Page Down move a fifth of the range |
| `Tooltip` | `WarmTooltip` | Attaches to its child. Ignores touch |
| `Select` | `GlideHighlight` | Still Radix Select; only the highlight and the menu's pop are ported |
| `Button` | `SpecularLayer` | Opt-in with `specular`. Loaded only for a mouse without reduced motion |

`environment.ts` holds our shared helpers: `useMediaQuery`, `useReducedMotion` and `useResolvedColors`.

## Differences from the spec

- `useResolvedColors` is in `environment.ts`, not `tokens.ts`, and takes CSS colours rather than token names, so mixes work too.
- `useReducedMotion` is ours. Motion's own reads the setting once and never updates.
- `RubberSegment` measures by layout, not on screen, because dialogs scale in.

## Reverting a control

The old Radix packages (`@radix-ui/react-checkbox`, `react-slider` and `react-tooltip`) are removed. To put an old wrapper back, install its package again and take the file from the 0.24.0 commit.
