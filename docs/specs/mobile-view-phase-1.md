# Phone view, phase 1 plan: frame, Home and Browse (0.26.0)

**Goal:** below 48rem the app shows the phone frame with a bottom bar, Home and Browse. Wide screens don't change.

**Spec:** [mobile-view.md](mobile-view.md), sections 3, 4, 5.1, 5.5, 8, 10, 11 (phase 1) and 13.

**Limits:** no new dependencies, no API or data changes, demo data only. Phone download 45 kB gzip, main file +3 kB. The phone never writes `ui.dashboardLayout` or `ui.dashboardExpanded`.

## Files

| Path | Holds |
|---|---|
| `src/lib/usePhone.ts` | `PHONE_QUERY`, `isPhone()`, `usePhone()` |
| `src/lib/phoneHome.ts` | `matchesFilter`, `filterCounts`, `homeRows`, `browseTiles`, `backupLabel`. Pure |
| `src/lib/backLayers.ts` | `BackLayers`: keeps history entries in step with what's open. No React |
| `src/lib/useBackLayer.ts` | `useBackLayer(open, requestClose)`. Does nothing on wide screens |
| `src/lib/searchEverything.ts` | Settings and page lists, `searchCategories`, `searchPlaces`, `itemSubtitle`, out of `TopSearch` |
| `src/lib/useItemSearch.ts` | The server search, out of `SearchPage` |
| `src/components/Notice.tsx`, `Unreachable.tsx` | Out of `Layout`; the "can't reach your PC" screen |
| `src/phone/*` | `PhoneApp`, `BottomBar`, `Home`, `Browse`, `FilterSheet`, `AddSheet`, `Sheet`, `useKeyboard`, `useScrollMemory` |

## Tasks

- [x] **1. Baseline.** Record every element's size and colour on all wide pages at 768 and 1280px, to compare with afterwards.
- [x] **2. Pure rules, tests first.** `tests/phoneHome.test.ts`: every filter's count equals its distinct tasks, with hidden categories, subcategories and the Inbox. `tests/backLayers.test.ts`: open, close, Back, refused Back, and a leftover entry after a reload.
- [x] **3. Shared logic.** Move search and the notice out of their components. `setStatus` returns whether it saved.
- [x] **4. Reachability.** Time limits and the "unreachable" state in `api.ts` and the store, on phones only.
- [x] **5. Frame.** View switch in `Layout`, lazy loading from `main.tsx`, bottom bar, Back, scroll memory, keyboard. The drawer goes.
- [x] **6. Home, Browse, Add sheet.**
- [x] **7. Sizes** in `src/ui/` and `src/index.css`, below 48rem only.
- [x] **8. Check** with the lists in sections 12 and 13 of the spec.
- [x] **9. Documents and version,** as in section 11 of the spec.

## Most likely to go wrong

- A filter's count and its list disagree, for a task in two categories or in none. Task 2.
- Back needs two presses after closing something on screen. Task 2.
- A background refresh moves the page or folds the open category. Task 8.
- A change that failed looks saved. Task 8.
- Typing in Browse loses letters, because the text is also in the address. Task 8.

## Result

- Phone download 8.4 kB gzip. Main file 288.2 kB, up 2.2 kB.
- Wide pages match the baseline at 768 and 1280px: position, size, text and colours of every element.
- Not checked: Firefox, the on-screen keyboard and the safe areas. They need the real phone (section 13 of the spec).
- Pin, Copy and Delete in task rows are still 24px. Swiping and the new rows replace them in phase 3. Category links in rows, Settings, Results and category pages still have some small targets and 10 to 11px text, for phases 2 and 4.
