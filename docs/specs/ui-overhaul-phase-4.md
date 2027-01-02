# UI overhaul, phase 4 plan: burst, Results, goal, cards and `@` (0.32.0)

**Goal:** finishing a task feels good, Results shows streaks and a goal, the Inbox and old tasks can be gone through one card at a time, and `@` picks a category in Quick Add.

**Spec:** [ui-overhaul.md](ui-overhaul.md), sections 7.3 to 7.8, 8, 9 (phase 4) and 10. Undo and swiping shipped in 0.28.0.

**Limits:** no new dependencies, no new routes, `/capture/` untouched. Main download at most 295 kB gzip, CSS 22 kB, phone 45 kB. The only new stored data is `ui.celebrate` and `ui.weeklyGoal`.

## Files

| Path | Holds |
|---|---|
| `src/lib/progress.ts` | Completed per day and this week, and streaks. Pure |
| `src/lib/deck.ts` | The order of cards: skip, what's gone, what came back. Pure |
| `src/lib/review.ts` | Which old tasks to review, and the quick dates. Pure |
| `src/lib/mentions.ts` | Finding, matching and removing `@…`. Pure |
| `src/lib/celebrate.ts` | When a burst is shown, and in which colour |
| `src/ui/reactbits/ClickSpark.ts` | The burst. Its own download |
| `src/ui/reactbits/SloshGauge.tsx`, `src/ui/Gauge.tsx` | The goal gauge. Its own download |
| `src/ui/reactbits/MentionList.tsx`, `src/ui/MentionList.tsx` | The list under the field |
| `src/components/WeeklyGoal.tsx` | Gauge and "12 of 20 this week" |
| `src/components/cards/` | `CardDeck` (shared), `Triage` and `Review`. Their own download |
| `src/components/ReviewLink.tsx` | "Review old tasks" with its count |
| `src/pages/settings/GoalsSection.tsx` | Weekly goal and the burst's switch |

## Rules decided here

- **The burst** comes after the change is saved, never before, at the place that was tapped.
- **Phones** get both card views too. Browse shows "Review old tasks" under Results when there are any, and the Inbox has a Triage button. `@` works in the Add sheet.
- **The gauge** doesn't move when a page opens, only when the number changes.
- **Undo** brings a deleted or filed card back as the next one, not at the end.
- **Focus** goes to the card after every action, so keys keep working.
- **Scores and `@`:** the server learns from strong suggestions that weren't chosen. With `@` they were never turned down by hand, so they aren't sent.
- **Next week and next month** are 7 days and one month from today. The buttons show the date.

## Tasks

- [x] **1. Rules and tests:** streaks (empty, only today, only yesterday, a gap, a clock change), deck, review, `@`, settings.
- [x] **2. Burst**, with its switch.
- [x] **3. Results:** 14, 30 or 90 days, streaks. **Goal:** setting and gauge.
- [x] **4. Triage and review.**
- [x] **5. `@` in Quick Add.**
- [x] **6. Check** with sections 9 (phase 4) and 10.3 of the spec.
- [x] **7. Documents and version.**

## Result

Built and checked on the demo, 2027-01-02. Downloads (gzip): main 290.3 of 295 kB, CSS 21.5 of 22 kB, phone 16.4 of 45 kB. The cards, the burst and the gauge are separate downloads; the gauge only loads when there is a goal.

Differences from the spec and from ReactBits:

- **Gauge:** only the original's flat fill, without its WebGL water, so our colors work as they are.
- **Cards:** our own small version instead of ReactBits "Stack", which always drags from anywhere and has no buttons or keys.
- **Range switch:** shows 14, 30 and 90, without "days", so it fits phones with large text.
- **Delete** hides a card at once, also when the PC can't be reached. As everywhere, the real delete follows after the 6 seconds for Undo, and the item comes back if it fails.
