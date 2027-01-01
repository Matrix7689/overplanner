# Phone view, phase 4 plan: Settings and the remaining pages (0.29.0)

**Goal:** every setting except the Dashboard layout can be changed on a phone, one section per screen, and the shared pages fit small screens.

**Spec:** [mobile-view.md](mobile-view.md), sections 5.7, 5.8, 10, 11 (phase 4) and 13.

**Limits:** no new dependencies, no API or data changes, demo data only. Phone download 45 kB gzip, main file 294 kB. Nothing changes at 48rem and wider.

## Files

| Path | Holds |
|---|---|
| `src/pages/settings/*.tsx` | One file per section, plus `parts.tsx` (`Section`, `Status`) and `sections.ts` (order, names, addresses) |
| `src/pages/SettingsPage.tsx` | The wide page: the navigation and all sections |
| `src/phone/Settings.tsx` | The phone's list, and one section at a time |
| `src/phone/List.tsx` | `List` and `LinkRow`, moved out of `Browse.tsx` |
| `src/lib/settings.ts` | `mergeSettings`. Pure |
| `tests/settings.test.ts` | Saving settings with a slow, failing or unreachable server |

## Rules decided here

- A row adds a normal history entry for `/settings#backup`, marked as coming from the list. A section without that mark was opened from a link, so the list is put behind it first. Reloading keeps the mark, so the list is never added twice.
- `Section` shows its title as the page's `h1` on phones, because it's the only one there.
- The theme choice sits in the list itself, so `#appearance` and unknown addresses open the list.
- **Saving settings, on every screen size:** an answer from the server no longer overwrites what was changed while it was on its way, and a failed save goes back to the last saved values, even when the PC can't be reached.
- Shared pages change only with `max-md:` styles, so wide screens can't be affected.

## Tasks

- [x] **1. Saving settings,** tests first.
- [x] **2. Split Settings** into sections, with the wide page unchanged.
- [x] **3. The phone's Settings.**
- [x] **4. Category, Results, notes, category editor and icon picker** at phone sizes.
- [x] **5. Check** with sections 12 (phase 4) and 13 of the spec.
- [x] **6. Documents and version.**

## Result

- Phone download 15.9 kB gzip (limit 45), main file 291.9 kB (limit 294).
- Wide pages match 0.28.0 element by element: every page, all three Dashboard layouts and the open category editor with its icons at 1280px, and eight pages at 768px.
- On phones, a tap on a category's name inside a row opens the row's editor. The name alone was too small to hit reliably.
- Enter on a note card's own buttons no longer opens the note too. That was wrong on wide screens as well.
- **Needs the real phone:** Firefox can skip history entries that the page added without a tap in between. Back from a section opened by a link (Backup in Browse) may then go straight to Browse instead of the list. The Back arrow isn't affected.
