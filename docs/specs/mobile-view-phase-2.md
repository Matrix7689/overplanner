# Phone view, phase 2 plan: Add, Edit, Inbox and Agenda (0.27.0)

**Goal:** on phones, Add is a proper sheet with due dates, the editor is full screen, the Inbox files with one tap, and Agenda replaces the Calendar page. Errors and confirmations become toasts on every screen size.

**Spec:** [mobile-view.md](mobile-view.md), sections 4.3, 5.2, 5.3, 5.4, 5.6, 7, 8, 11 (phase 2) and 13.

**Limits:** no new dependencies, no API or data changes, demo data only. Phone download 45 kB gzip, main file 289 kB (+3 kB on 0.25.3; 8 kB once Undo is in). Quick Add and the wide editor behave as before.

## Files

| Path | Holds |
|---|---|
| `src/lib/toasts.ts`, `src/ui/Toasts.tsx` | `toast(text)`, `toastError(text)`, and the region that shows them. Replace the store's `notice` and `Notice.tsx` |
| `src/lib/quickAdd.ts` | `looksLikeNote`, `splitNote`, `buildInput`, `retryPatch`. Pure |
| `src/lib/useQuickAdd.ts` | The Add draft, kept outside the components, and saving |
| `src/lib/itemDraft.ts` | `Draft`, `draftOf`, `patchFor`. Pure |
| `src/lib/useItemDraft.ts` | The editor's draft, kept outside the components |
| `src/lib/filing.ts` | `filingScores`: which scores one-tap filing sends. Pure |
| `src/lib/phoneAgenda.ts` | `phoneAgenda(items, today)`. Pure |
| `src/phone/` | `AddSheet`, `EditScreen`, `Inbox`, `Agenda`, `CategorySheet`, `DateButton`, `GrowingText`, `InlineError` |

## Rules decided here

- Store actions take an optional `onError`. A sheet or the editor shows the reason inside itself; everything else gets a toast. Never both.
- Add's own `id` is made on the first try and kept with the text. Emptying the text forgets it, so an unrelated new text can never overwrite an item whose first try did get through.
- Turning the phone moves Add's text, type, date and categories to the wide Quick Add. A date that came along shows there, with a button to remove it, because the wide Quick Add has no date field.
- After one tap files an Inbox card, taps are ignored for half a second, so a double tap can't file the card that moves up.
- "Deleted on another device" is only said when this device didn't delete it.

## Tasks

- [x] **1. Baseline** of every wide page, with Quick Add filled in and the editor open, at 768 and 1280px.
- [x] **2. Pure rules, tests first:** `quickAdd`, `itemDraft`, `filing`, `phoneAgenda`, and the toast list's limit.
- [x] **3. Shared logic:** the two hooks; `QuickAdd` and `ItemEditor` use them.
- [x] **4. Toasts** on every screen size.
- [x] **5. Add sheet and category picker.**
- [x] **6. Editor.**
- [x] **7. Inbox and Agenda.**
- [x] **8. Check** with the lists in sections 12 and 13 of the spec.
- [x] **9. Documents and version,** as in section 11 of the spec.

## Most likely to go wrong

- A retried Add creates two items, or keeps the first text. Task 2 and task 8.
- One-tap filing teaches the classifier a wrong "not this category". Task 2 and task 8.
- Clicking a toast closes the dialog behind it. Task 8.
- The editor puts back an old value over a change from the PC. Task 2.
- A dated task is missing from Agenda. Task 2.

## Result

- Phone download 14.0 kB gzip (limit 45). **Main file 290.0 kB, 1 kB over its limit of 289.** It's up 1.8 kB from 0.26.0, mostly the toasts, which Undo needs in phase 3 (when the limit becomes 294 kB).
- Wide pages match 0.26.0 at 768 and 1280px, also with Quick Add filled in and the editor open. The exceptions are the intended ones: errors are toasts instead of a banner.
- The category page's own Quick Add is already gone on phones. Its errors would have had nowhere to show.
- Task rows keep the small Pin, Copy and Delete buttons (24px) until phase 3.
- Not checked: Firefox, the on-screen keyboard, the phone's own date picker, switching reduced motion on, and answers from JEV, which is off in the demo.
