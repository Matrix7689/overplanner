# Phone view, phase 3 plan: Undo and swipe (0.28.0)

**Goal:** completing, archiving, deleting and filing can be undone for 6 seconds on every screen size, and phone rows can be swiped.

**Spec:** [mobile-view.md](mobile-view.md), sections 6, 6.1, 7, 11 (phase 3) and 13; [ui-overhaul.md](ui-overhaul.md), sections 5.3, 7.1 and 7.2.

**Limits:** no new dependencies, no API or data changes, demo data only. Phone download 45 kB gzip, main file 294 kB (+8 kB on 0.25.3).

## Files

| Path | Holds |
|---|---|
| `src/lib/toasts.ts`, `src/ui/Toasts.tsx` | A third kind, `toastUndo(text, { key, undo, onEnd })`. Undo button, shrinking line, Ctrl+Z |
| `src/lib/pendingDeletes.ts` | `withoutHidden`, `putBack`. Pure |
| `src/store/useStore.ts` | `deleteItem`, `fileItem`, `hidden`. Undo for done and archived sits in `updateItem`, so every checkbox and editor has it |
| `src/components/ItemRow.tsx` | `RowMark` and `RowText`, shared with the phone's row, and the context that picks the row |
| `src/phone/SwipeRow.tsx`, `src/phone/PhoneItemRow.tsx` | The gesture, and the phone's row |
| `tests/undo.test.ts` | The store and toasts, with a fake server |

## Rules decided here

- The delete is sent when its toast ends: by time, Dismiss, Escape, a fourth toast, or leaving the page. So there's one place that decides.
- Deleted ids stay hidden after the delete is sent. A search answer from before it would show the item again.
- One Undo per item: a new status or new categories end the earlier one.
- A plain message makes room for a fourth toast before an Undo does.
- Ctrl+Z is left alone in text fields, but works from a checkbox.
- Toasts are dismissed with their button. Swiping them away isn't built.
- The gesture is our own small code instead of a copy of `SwipeRow`: nearly every part of the original would have changed (section 2 of the overhaul spec).
- A pinned phone row shows a small pin, because the button that showed it is gone.
- Completing by swipe needs 40% of the row's width. The panel changes colour when letting go would complete it.

## Tasks

- [x] **1. Undo rules,** tests first.
- [x] **2. Undo toasts** on every screen size; no more questions before deleting a task or note.
- [x] **3. Filing** with Undo, on the phone and in the wide Inbox.
- [x] **4. Swiping.**
- [x] **5. Check** with section 12 (phase 3) and 13 of the spec.
- [x] **6. Documents and version.**

## Most likely to go wrong

- A pending delete comes back through the 60-second refresh or a search.
- Leaving the page loses the delete, or sends it twice.
- Undoing a filed item teaches the classifier a correction.
- A swipe also opens the editor, or blocks scrolling.

## Result

- Phone download 15.3 kB gzip (limit 45), main file 291.0 kB (limit 294).
- Wide pages match 0.27.0 at 768 and 1280px, in all three Dashboard layouts and with the editor open.
- `tests/undo.test.ts` runs the store against a small fake server. Tests have their own `tsconfig.tests.json`, because it loads browser code.
- Swiping was tested with simulated touches only. How it feels beside scrolling, in Firefox, needs the real phone. So does closing the app during the countdown.
