# UI overhaul: ReactBits, category icons and new features

- **Status:** approved 2026-12-29. The license and size questions in section 12 are answered; the one about imported tasks is open and matters only for phase 4.
- **Written:** 2026-12-29, against Overplanner 0.23.0 (`07adfc5`) and ReactBits `9dccc7e`.
- **Ships as:** four releases. 0.24.0 and 0.25.0 have shipped. Phases 3 and 4 follow the phone view (`mobile-view.md`), as 0.31.0 and 0.32.0. Each one works without the next.

## 1. Goals and limits

1. Rebuild the UI on [ReactBits](https://github.com/DavidHDev/react-bits), so the app feels lively and still works as a fast everyday to-do list.
2. Give every category and list an icon that can be changed. Existing ones get one automatically.
3. Add eight features: undo, swipe, completion burst, better Results, weekly goal, Inbox triage, weekly review and `@` in Quick Add.

**Must not change:** stored data (beyond filling blank icons), routes, keyboard use, palettes and fonts, the three Dashboard layouts, drag to reorder.

**Not in this version:** animated backgrounds (added later, in 0.25.2, on request: one, `GhostFibers`, that stops when idle), custom cursors, 3D cards, image galleries, reminders, voice capture.

## 2. Where the code differs from the request

I read all 19 ReactBits components and checked them against the app. The code wins in each case below.

| Finding | What the spec does |
|---|---|
| `SloshGauge` also uses WebGL, accepts only HEX colours, and keeps moving for as long as it's visible. | Loaded lazily, given resolved colours, and changed to stop when the level settles. |
| `SwipeRow` captures the pointer as soon as a row is pressed. That would swallow clicks on the checkbox, title and buttons inside it. It also adds an extra "actions" tab stop to every row. | The copy captures only after a sideways touch movement. The extra button is removed. |
| `WarmTooltip` wraps its child in an inline `span`, which breaks full-width sidebar links. Its touch long-press captures the pointer and blocks the next click. | The copy attaches to the child directly and ignores touch, as today. |
| `BranchedMenu` draws buttons, not links. It has no counts, icons-only mode or link to the current page. | Port only the branch lines. Done early, in 0.25.1. |
| `Stack` treats every drag direction as "send to back", identifies cards by position, and leaves hidden cards reachable by Tab. | The copy uses item ids and makes hidden cards inert. Dragging only ever means Skip. |
| `ClickSpark` draws on a 2D canvas, and category colours are already HEX. | No token lookup needed, except the accent for uncategorized tasks. |
| `SpringCheck` toggles on Enter. Today's checkbox only toggles on Space. | The copy ignores Enter. |
| `RubberSegment` is one Tab stop with arrow keys. Today each choice is its own Tab stop. | Accept it: this is the standard pattern for radio groups. It's the one change to existing keyboard use. |
| The only on/off checkboxes are the two in the category editor. Settings has none. | `SquishSwitch` replaces those two, and is used for the new Settings switch. |
| Solid `Button`s also appear in Inbox rows ("File") and in the palette previews. | `SpecularButton` is opt-in per button, not the new solid style. |
| Streaks were removed from Results in 0.16.0. | They return with a definition (section 7.4). |
| `README.md` has no license section. The repo's `LICENSE` file is MIT. | Add a License section to the README. |
| `npm run build` replaces the `dist/` that the live app is serving. | Add a separate demo build (section 10). |

**License risk.** The Commons Clause allows using, changing and publishing ReactBits as part of an application. It forbids redistributing the components "alone, in a bundle, or as a ported version". This repo is public, so the copied source would be publicly readable. My reading is that it stays part of an application, but that is a reading, not legal advice. See question 1.

## 3. Approach

**Chosen: keep our wrappers and swap what's inside.** Files in `src/ui/` keep their names and props. Each uses an adapted copy from `src/ui/reactbits/`, or keeps Radix and takes only the ReactBits look where the original can't do the job.

- Pages need few edits, and any one control can be reverted alone.
- Cost: some copies are changed enough that later ReactBits updates must be merged by hand.

**Alternative: use ReactBits components directly in pages and drop the wrappers.** There would be less code between the page and the control, and updates would be easier to copy in. But every page would change at once, nothing could be reverted alone, and the gaps in section 2 would have to be solved in each place. Rejected.

### 3.1 Files

| Path | Holds |
|---|---|
| `src/ui/reactbits/*.tsx` | Adapted copies, one per component. A header gives the source path, commit and list of changes |
| `src/ui/reactbits/LICENSE.md` | ReactBits' full license text |
| `src/ui/reactbits/tokens.ts` | `useResolvedColors(ref, names)` |
| `shared/categoryIcons.ts` | Icon names, groups, search words, `suggestIcon`. No Zod, so it can be in the web bundle |
| `src/components/CategoryIcon.tsx`, `IconPicker.tsx` | Drawing and choosing icons |
| `tests/*.test.ts` | Unit tests (section 10.1) |

### 3.2 Rules for every copy

- **Colours.** Colour props take our tokens, such as `var(--ui-bg)`. Remove the `dark`/`light` presets. ReactBits' `light-dark()` values already follow the app, because `src/index.css` sets `color-scheme` on the page, the sidebar and both palette previews.
- **Colours read in JavaScript** (`SpecularButton`, `SloshGauge`, the accent in `ClickSpark`). `useResolvedColors` reads the computed value from the element itself, not from `<html>`, so the always-dark sidebar and the previews are right. It re-reads when `class` or `style` changes on `<html>`, which is how themes and palettes are applied.
- **Dependencies.** Add `motion` only, starting from the `^12.23.12` that ReactBits is built with (npm's latest is 15). Replace `@hugeicons` with `lucide-react` in the six copies that use it. None of the 19 needs `gsap`, `three` or `ogl`.
- **Styles.** Move `<style>` tags inside components to `src/index.css`, so they aren't repeated per instance. Remove `'use client'`.
- **Accessibility.** Full keyboard use, a visible focus ring in the accent colour, correct roles and names.
- **Reduced motion.** Our CSS rule doesn't reach `motion`, canvas or WebGL. Each copy must check the setting itself and react if it changes. `SpecularButton`, `SpotlightCard` and `ClickSpark` read it only once today, so change those.
- **Dragging.** No tilt, magnet or pointer capture on anything `@dnd-kit` drags. `SortableCardGrid` shares an "is dragging" flag that turns hover glow off.
- **Performance.** Nothing animates while idle. The 60-second refresh replaces the items array, so rows and cards keep their id as `key`, and entrance animations run only when something is really new.
- **Layers.** Replace built-in z-index values with ours: header 20, drawer 30/40, search 40, dialogs 50, select 60, tooltip 70, confirm 80/90. Toasts get 75.

### 3.3 Size budget

Baseline, built from `07adfc5` into a temporary folder and gzipped at level 9:

| File | Raw | Gzip |
|---|---|---|
| Main JS | 683.1 kB | 217.9 kB |
| Main CSS | 69.2 kB | 16.2 kB |
| Markdown (lazy) | 166.2 kB | 50.6 kB |

| After phase | Main JS limit (gzip) | Why |
|---|---|---|
| 1 | 237 kB | The 145 icons measured 15.2 kB, plus names, words and picker |
| 2 | 285 kB | `motion` is about 33 kB by its own docs, and five controls about 15 kB, less three Radix packages |
| 3 | 290 kB | About 16 kB of new components, offset by loading Results and Settings lazily |
| 4 | 295 kB | Undo, swipe hooks and the `@` list. Everything else is lazy |

- CSS limit: 22 kB gzip.
- **Lazy:** `SpecularButton`'s WebGL layer, `ClickSpark`, `SloshGauge`, `SwipeRow` (touch screens only), Results with `ActivityRibbon`, Settings, and the card view with `Stack`.
- The limits after phase 1 are estimates, because `motion` hasn't been installed or measured. If a phase goes over, stop and report it instead of raising the limit.

## 4. Component table

**Replaced** uses an adapted ReactBits copy. **Ported** keeps ours and takes the look or one part. **Kept** may still be restyled with the same tokens.

### `src/ui/`

| Component | Outcome | Notes |
|---|---|---|
| `Checkbox` | Replaced: `SpringCheck` | Its label strike is one line and it has a 44px minimum height, both confirmed. The copy drops the label, strike, gap and minimum height. Sizes stay 20px round and 18px square. Keeps `stopPropagation` and ignores Enter. On touch, an invisible hit area reaches 32px or more without changing row height |
| `Segmented` | Replaced: `RubberSegment` | Keeps icons and `compactLabels`, applied to both label layers. Height 28px. Keeps `onChange` and option types |
| `Select` | Ported: `GlideSelect` look on Radix Select | Confirmed: no scrolling and no portal. Radix already has both, plus typeahead, collision handling and use inside dialogs. Adding them to the copy would mean rewriting most of it. Port the menu shape, pop animation, turning chevron, and one highlight that glides between items. Scrolling moves the highlight without animation |
| `Slider` | Replaced: `WakeSlider` | 20 bars, one per 0.05 step. Keeps min, max, step and label. Height 44px |
| `Tooltip` | Replaced: `WarmTooltip` | One group in `Layout`, 200 ms delay. Keeps `side` and `enabled` (off renders the child alone). No fuse line. Long labels get a maximum width |
| `Button` | Kept, plus opt-in `SpecularButton` | New optional prop `specular`, used by four buttons only: Quick Add's Add, Save in the item editor, Add/Save in the category editor, Apply in Theme colors. Falls back to the plain button with no WebGL, on touch and with reduced motion |
| `Confirm` | Kept (Radix AlertDialog) | ReactBits has none |
| New `Switch` | `SquishSwitch` | 40×22px, with a visible text label that also toggles it |
| New `Toast` | `SwipeToast` | Section 5.3 |
| New `Spinner` | `StatusMark` | Decorative inside buttons, so it isn't announced twice |

After phase 2 is accepted, remove `@radix-ui/react-checkbox`, `react-slider` and `react-tooltip`.

### `src/components/`

| Component | Outcome | Notes |
|---|---|---|
| `BackupStatus` | Spinner replaced: `StatusMark` | Running, done, failed. "Done" fades back to the usual text |
| `CategoryBadge`, `CategoryChips` | Kept | Icons replace dots. JEV progress uses `StatusMark` |
| `CategoryEditor` | Kept | Radix Dialog and native inputs. Icon picker, two `Switch`es, `specular` Save |
| `CategoryPie` | Kept | ReactBits has no pie chart |
| `ItemEditor` | Kept | Icons in chips, `specular` Save, Undo |
| `ItemRow` | Kept | New checkbox, Undo, swipe (section 7.2) |
| `Layout` | Kept | `Notice` becomes toasts. "Loading…" becomes `LatticeLoader`, without its timer, shown only after 300 ms. The load error page stays |
| `LayoutPicker` | Kept | Uses `Select` |
| `LazyMarkdown`, `Markdown` | Kept | Text rendering |
| `NoteCard` | Kept | Undo when archiving |
| `PageHeader` | Kept | New optional icon |
| `PaletteEditor` | Kept | Its previews show the new checkbox and the plain button |
| `QuickAdd` | Kept | `specular` Add, and `@` (section 7.8) |
| `Sidebar` | Ported: `BranchedMenu` lines | Lines join each section heading to its entries and a parent to its subcategories, and the line to the current page is drawn in the accent colour. Links, counts, `aria-current`, folding, icons-only mode and Add are unchanged. No lines in icons-only mode |
| `SortableCardGrid` | Kept (`@dnd-kit`) | Shares the "is dragging" flag |
| `TopSearch` | Kept | Icons in results, `StatusMark` spinner |

### `src/components/dashboard/`

| Component | Outcome | Notes |
|---|---|---|
| `GridLayout` | Cards replaced: `SpotlightCard`; numbers: `Counter` | Section 5.1 |
| `AgendaLayout`, `CompactLayout` | Kept | Icons replace dots. No spotlight on slim rows |
| `Clock` | Kept | It updates every minute, so rolling digits would be a constant distraction |
| `DashboardQuickAdd`, `PinnedToggle`, `types.ts` | Kept | |
| `SlimHeader` | Kept | Small weekly goal gauge |

### `src/pages/`

| Page | Outcome | Notes |
|---|---|---|
| `DashboardPage` | Kept | Opens weekly review |
| `CategoryPage` | Kept | Icon in the header, icons on subcategory links |
| `InboxPage` | Kept | "File" stays a plain button. Triage button |
| `ResultsPage` | Chart replaced: `ActivityRibbon`; numbers: `Counter` | Range, streaks, goal. Pie and bars stay |
| `SettingsPage` | Kept | New Goals section, icons, `StatusMark` |
| `CalendarPage`, `SearchPage` | Kept | Changes come through `ItemRow` |
| `DevPage`, `NotFoundPage` | Kept | |

The phone capture app at `/capture/` is separate and isn't touched.

## 5. Behaviour of the main pieces

### 5.1 Category cards

`SpotlightCard` glows in the category's colour. Changes to the copy:

- No built-in padding, corner radius, shadow or surface. The card keeps its own.
- `proximity` 0. The original wakes every card on each mouse move within 80px of it.
- A `disabled` prop, on during any drag. `grain` and `ambient` are removed.
- Keyboard focus inside a card lights it too.

### 5.2 Counter

Set `intro={false}`, or every number would spin on each visit to the page. It rolls only when a value changes. The real number is there as text for screen readers.

### 5.3 Toasts

One region, bottom right on desktop and bottom centre on phones, above the safe area. Up to three toasts.

| Kind | Stays for | Announced as |
|---|---|---|
| Undo | 6 seconds, with a shrinking line | `role="status"` |
| Error (today's notice) | Until dismissed | `role="alert"` |

- The countdown pauses on hover, keyboard focus and while held. It keeps running if the tab is hidden.
- Our own timer decides when time is up. The copy's line only displays it, so reduced motion can hide the line without changing the timing.
- The same error twice shows once.
- A fourth Undo toast ends the oldest one early. Errors aren't removed this way.
- The region works while a dialog is open: clicking a toast must not close the dialog behind it.

## 6. Category icons

### 6.1 Storage and API

- `CategoryDefSchema.icon` stays a plain string. The file always loads, whatever it says.
- `CreateCategorySchema` and `UpdateCategorySchema` gain `icon: z.enum(ICON_NAMES).optional()`. An unknown name returns 400.
- Creating without an icon saves `suggestIcon(...)`, not `""`.
- An unknown name in the file shows the fallback icon and is left as it is. It isn't blank, so it's never overwritten.
- Restarting the server is required. Until then, the old server rejects `icon` and the editor shows its error.

### 6.2 The set

145 icons, imported by name. All exist in the installed `lucide-react` 0.511. The web map is typed so that a missing import fails the typecheck.

| Group | Icons |
|---|---|
| People | `user` `users` `baby` `heart` `heart-handshake` `hand-heart` `handshake` `party-popper` `gift` `cake` `paw-print` `dog` `cat` |
| Food and drink | `utensils` `coffee` `cup-soda` `wine` `beer` `pizza` `apple` `carrot` `cookie` `soup` `chef-hat` `ice-cream-cone` |
| Home and places | `house` `building` `store` `school` `landmark` `church` `map-pin` `map` `bed` `sofa` `lamp` `key` `hammer` `wrench` `washing-machine` |
| Nature | `leaf` `sprout` `flower` `tree-pine` `sun` `moon` `cloud` `umbrella` `mountain` `waves` `flame` |
| Travel | `plane` `car` `bus` `train-front` `bike` `ship` `tent` `luggage` `compass` `globe` `fuel` |
| Shopping and money | `shopping-bag` `shopping-cart` `shirt` `gem` `watch` `glasses` `package` `truck` `wallet` `credit-card` `piggy-bank` `receipt` `banknote` `chart-line` |
| Work and study | `briefcase` `file-text` `folder` `clipboard-list` `calendar` `clock` `mail` `phone` `megaphone` `presentation` `graduation-cap` `book-open` `languages` `microscope` `calculator` `scale` `factory` |
| Media and fun | `tv` `film` `clapperboard` `camera` `image` `music` `disc-3` `headphones` `mic` `podcast` `gamepad-2` `dices` `puzzle` `ticket` `palette` `notebook-pen` `newspaper` |
| Health and sport | `heart-pulse` `stethoscope` `pill` `brain` `dumbbell` `footprints` `volleyball` `trophy` `medal` `target` `scissors` |
| Tech | `laptop` `smartphone` `code` `terminal` `server` `bot` `cpu` `wifi` `printer` `lock` |
| General | `tag` `list` `list-checks` `shapes` `star` `flag` `bookmark` `archive` `lightbulb` `sparkles` `rocket` `zap` `bell` `recycle` |

Each also has a few search words, so "gym" finds `dumbbell`.

### 6.3 `suggestIcon({ slug?, name, kind, keywords })`

The first step that matches wins:

1. **Slug**, for the categories in `defaults/`:

   | Slug | Icon | Slug | Icon | Slug | Icon |
   |---|---|---|---|---|---|
   | friends | `users` | personal | `user` | family | `heart-handshake` |
   | miscellaneous | `shapes` | shopping | `shopping-bag` | shopping-list | `shopping-cart` |
   | local-activities | `map-pin` | watch-list | `tv` | food | `utensils` |
   | entertainment-list | `ticket` | wisdom | `lightbulb` | education-list | `graduation-cap` |
   | workout | `dumbbell` | wardrobe | `shirt` | health | `heart-pulse` |
   | car | `car` | finances | `wallet` | home | `house` |
   | life-admin | `file-text` | career | `briefcase` | travel | `plane` |

2. **Words in the name**, left to right. Case, accents and simple plurals are ignored.

   | Words | Icon | Words | Icon |
   |---|---|---|---|
   | rave, dj, vinyl | `disc-3` | reel, movie, film, cinema | `film` |
   | content, video, youtube, filming | `clapperboard` | blog, vlog, writing, journal, diary | `notebook-pen` |
   | coffee, cafe, tea, espresso | `coffee` | trip, itinerary, roadtrip | `map` |
   | activity, place, neighborhood, local, nearby | `map-pin` | travel, flight, vacation, holiday, airport | `plane` |
   | food, recipe, restaurant, meal, cooking, dinner, lunch | `utensils` | grocery, supermarket | `shopping-cart` |
   | shopping, wishlist, deal | `shopping-bag` | clothes, outfit, wardrobe, fashion | `shirt` |
   | gym, workout, fitness, exercise | `dumbbell` | health, doctor, medical, dentist | `heart-pulse` |
   | home, house, apartment | `house` | garden, plant, seedling | `sprout` |
   | repair, diy, maintenance | `wrench` | car, vehicle, auto | `car` |
   | money, finance, budget, bill, bank, tax | `wallet` | work, job, career, office, client | `briefcase` |
   | project, startup, launch | `rocket` | code, coding, programming, software, dev, app | `code` |
   | ai, robot, chatbot, automation | `bot` | course, class, study, school, learning, education | `graduation-cap` |
   | book, reading, novel | `book-open` | watch, series, show | `tv` |
   | music, song, playlist, concert | `music` | game, gaming | `gamepad-2` |
   | photo, photography | `camera` | art, design, drawing, craft | `palette` |
   | pet, dog, cat, vet | `paw-print` | baby, kid, child | `baby` |
   | gift, present | `gift` | party, event, birthday, wedding | `party-popper` |
   | friend, team, people | `users` | family, parent | `heart-handshake` |
   | admin, document, paperwork, legal, visa, insurance | `file-text` | idea, wisdom, quote, insight | `lightbulb` |
   | calendar, schedule | `calendar` | goal, achievement | `trophy` |

3. **Keywords**, using the same words. An icon needs at least two matching keywords, and the most matches wins. One is too weak a signal.
4. **Fallback:** `tag` for categories, `list` for lists.

A throwaway version of these rules gave all 21 default categories the icons above, and gave sensible icons to the two extra demo categories. A category that no rule fits gets the fallback. Set those through the API once phase 1 is live.

### 6.4 Filling blank icons on start

Runs in `server/index.ts` right after `categories.load()`:

1. If no icon is blank, do nothing. A new install never gets past this step, because `defaults/categories.json` will have icons.
2. Copy `categories.json` to `categories.before-icons-YYYY-MM-DD_HHMMSS.json` in the same folder. Never overwrite an existing copy.
3. Fill only the blank icons, then save once with the existing lock and atomic write.
4. Log one line with the number filled and the copy's name.

If the copy fails, fill nothing, log it and start normally. If the save fails, the original file is untouched, blank icons show the fallback, and the next start tries again. Restoring an old backup simply fills it again.

### 6.5 Changing an icon

**In the category editor,** an Icon field sits beside Color, showing a preview tile in the chosen colour. "Change" opens the picker inside the form, not in a popover, so the dialog can't cut it off.

- Search box, then a grouped grid that scrolls. Search checks names, words and group names. No match says so and offers to clear the search.
- "Use suggested" shows the suggested icon and picks it.
- **New category:** the preview follows the name and keywords until an icon is picked. "Use suggested" turns following back on.
- **Existing category:** renaming never changes the icon.
- **Unsaved changes:** an icon that differs from the saved one counts. For a new category, only a picked icon counts, not a live suggestion.

**On a category's page,** the header icon is a button ("Change icon"). It opens the same picker in a small dialog. Picking saves at once and closes it. If saving fails, the dialog stays open with the error.

**Keyboard:** Tab goes from search to the grid, which is one Tab stop. Arrows move in two directions, Home and End go to the first and last icon, Enter or Space picks. Escape closes the picker first, then the dialog. **Touch:** targets are 44px on phones and 36px with a mouse. Every icon has a spoken name.

### 6.6 Showing icons

`<CategoryIcon category size tile />` is the only thing that draws them.

| Size | Look | Where |
|---|---|---|
| `lg`, 40px tile | Tile | Category page header |
| `md`, 28px tile | Tile | Dashboard cards, compact rows, icons-only sidebar, Settings |
| `sm`, 16px | Icon only | Sidebar, Agenda counts, search results, pickers, subcategory links |
| `xs`, 12px | Icon only | Badges and chips |

- **Tile:** the category colour at 14% over the surface in light mode, 22% in dark.
- **Icon:** the category colour with its lightness limited, using CSS `oklch(from …)`: at most 0.50 in light mode, at least 0.75 in dark. I calculated contrast for every default colour plus black, white, yellow and very dark brown, on cards and the sidebar, in all five presets. The lowest was 3.1:1, above the 3:1 target for icons. Custom palettes aren't guaranteed, as with text today.
- Browsers without `oklch(from …)` get the plain category colour.
- The icon is always `aria-hidden`, and the name is always there as text or a label.
- Pies, bars and JEV test bars keep plain colours. They show amounts, not identity.

## 7. Features

New settings go in both `UiSchema` and `UiPatchSchema`, and in `DEFAULT_SETTINGS`: `ui.celebrate` (true or false, default true) and `ui.weeklyGoal` (whole number from 1 to 200, or `null` for off, the default). No other stored data changes.

### 7.1 Undo

| Action | What happens | Undo |
|---|---|---|
| Complete a task | Saved at once | Sets it back to open |
| Archive a note | Saved at once | Sets it back to active |
| Delete either | Hidden at once. Sent to the server after 6 seconds | Shows it again. Nothing was sent |
| Untick, or unarchive | As today, no toast | Not offered: the server would write a new completion time |

- **Why delete waits:** the server refuses to edit a deleted item, so there's nothing to undo once it's sent.
- **Pending deletes** are a list of ids in the store. Everything that shows items filters by it, including the 60-second refresh and both searches, which read from the server.
- **Dismissing the toast** (swipe, close or Escape) sends the delete at once.
- **Closing the page** sends pending deletes with `fetch(..., { keepalive: true })` on `pagehide`. If a phone kills the app before that, the task comes back. Nothing is lost.
- **If the delete fails,** the item returns with an error toast.
- **Ctrl+Z** (Cmd+Z) undoes the newest toast, except while typing in a field. Without it, keyboard users would have to reach the toast within 6 seconds.
- **From the editor,** deleting closes it and shows the toast.
- **Delete confirmation:** removed for tasks and notes, because Undo does the same job with less friction. It stays for deleting a category and for discarding changes.
- After 6 seconds there's still no way to restore a deleted item in the app. The 30-day hold stays as it is.

### 7.2 Swipe on phones

- **Right:** a full swipe completes the task. On a note, it archives.
- **Left:** reveals Pin and Delete, which need a tap. A full left swipe does not delete.
- **Where:** `ItemRow` on category pages, Inbox, Calendar, Search and the Agenda layout. Not in Grid or Compact, whose cards are draggable. Done tasks only offer Delete.
- **Changes to the copy:** height follows the content, both directions, touch only, and pointer capture only after 10px of mostly sideways movement. Vertical scrolling always wins.
- Swipes starting within 24px of the screen's edge are ignored, because phones use them for Back.
- One row is open at a time. Scrolling, or tapping elsewhere, closes it.
- Revealed buttons can't be reached by Tab or a screen reader. The existing buttons do the same jobs.
- Reduced motion: the row follows the finger, then moves without a spring.

### 7.3 Celebrate completion

- A burst of 8 short lines from the checkbox, about half a second, in the category's colour adjusted as in 6.6. In a category's list, use that category; elsewhere use the task's first one. Uncategorized tasks use the accent.
- One app-wide canvas layer with a `celebrate(x, y, color)` function. The original's wrapper fires on every click, so it isn't used.
- Runs on ticking a row, "done" in the editor, a full right swipe, and "Done" in weekly review. Not on unticking, archiving, checklist entries or Undo.
- Never runs with reduced motion. Off switch: Settings > Goals > "Celebrate completed tasks".

### 7.4 Better Results

- **Chart:** `ActivityRibbon` with a 14 / 30 / 90 day choice, kept in the URL as `?days=30`. Drag, hover or use the arrow keys to read one day.
- Changes to the copy: full width, our card and tokens, whole numbers on the scale, and no "% change" badge, which means little for daily counts.
- An empty range shows "Nothing completed in this period".
- **A streak is days in a row with at least one completed task**, by the device's local calendar.
- **Today:** an empty today doesn't break the streak. The current streak counts up to yesterday and says "Complete one today to keep it going". It drops to 0 only after a whole day with nothing.
- **Best streak** is the longest run ever, including the current one.
- Notes don't count. Reopening or deleting a task can shorten a past streak, because its completion is no longer there.
- Tasks imported as already done count on their import's completion date, as they do in today's chart. See question 3.
- Days are counted by calendar date, so clock changes don't break a streak.

### 7.5 Weekly goal

- Set in Settings > Goals. Empty means off, and then nothing shows anywhere.
- Counts tasks completed since Monday, the same as "Completed this week".
- **Grid:** one more tile beside the four numbers. **Agenda and Compact:** a small gauge in the header. **Results:** a larger one.
- `SloshGauge` is read-only (`role="meter"`), with our text beside it: "12 of 20 this week". Past the goal, the gauge stays full and the text says "24 of 20".
- Changes to the copy: the water moves only while the level changes, then stops. Resolved colours instead of HEX props. At most one on a page. Without WebGL, its built-in flat fill is used.

### 7.6 Inbox triage

An optional view at `/inbox?view=triage`, opened by a "Triage" button when the Inbox isn't empty. The normal list stays the default.

One card shows the full text, its date, the category chips with suggestions, and these actions:

| Action | Key | Result |
|---|---|---|
| File | `F` | Saves the selected categories. Disabled with none selected |
| Turn into a note | `N` | Converts it and keeps the card, so it can still be filed. Hidden for notes |
| Skip | `S` or Right arrow | Moves it to the back. Changes nothing |
| Delete | `D` | As in 7.1, with Undo |
| Leave | `Escape` | Back to the list |

- `1` to `9` toggle the first nine chips.
- Keys work only while focus is in the card view and not in a field.
- Dragging a card away in any direction means Skip, never File or Delete.
- "3 of 12" shows progress. New items join at the back. An item filed on another device disappears.
- When only skipped cards are left: "Go through skipped" or "Done".
- If saving fails, the card stays with an error toast.
- Focus moves to the next card, and its title is announced.
- Reduced motion: cards change with a short fade.

### 7.7 Weekly review

The same card view at `/?view=review`, opened from the Dashboard ("Review old tasks", with a count) and from the top search. The button is hidden when there's nothing to review.

- **Shows** open tasks whose `updatedAt` is more than 30 days ago, oldest first.
- **Leaves out** tasks with a due date of today or later, since they're already planned. Items that are only in lists, such as things to watch, are left out too, with an "Include lists" switch in the view.
- **Batches of 20.** Then "Next 20" or "Done for now". The first review can be long, and it shouldn't have to be finished in one go.

| Action | Key | Result |
|---|---|---|
| Keep | `K` | An empty `PATCH`, which already updates `updatedAt`. It won't return for 30 days |
| Set a date | `T` | Tomorrow, Next week, Next month or a date field |
| Done | `X` | Completes it, with Undo |
| Delete | `D` | As in 7.1 |
| Skip | `S` or Right arrow | Stays for next time |

Any edit counts as touching a task, including a category being deleted, which updates its items. Nothing reminds you to do this weekly: reminders are out of scope.

### 7.8 `@` in Quick Add

`MentionDeck` has its own one-line input, so only its list and gliding highlight are ported. Quick Add keeps its text area.

- `@` at the start or after a space opens a list below the field, with icons. `name@example.com` doesn't trigger it.
- Typing filters by the start of any word in the name, so `@adm` finds Life Admin.
- Up and Down move. Enter or Tab picks. Escape closes the list and leaves the text as typed. With no matches, Enter saves as usual.
- Picking removes the `@…` text and adds a selected chip. More than one can be picked.
- **Override:** once a category is picked this way, only picked and hand-selected categories are saved. Suggestions still show, unselected.
- The `@…` text isn't sent for suggestions while it's being typed.
- Not on category pages, where the category is already set.
- Categories with "Suggest automatically" off can still be picked.
- Screen readers hear the number of matches and the highlighted name.

## 8. Document edits

`SPEC.md` is git-ignored, so its edits stay on this PC. Each edit is made in the phase shown.

### `SPEC.md`

| Phase | Now | Change to |
|---|---|---|
| 1 | `icon: string;` | `icon: string;            // Lucide icon name from shared/categoryIcons.ts, e.g. "dumbbell"` |
| 2 | Styling row: "Tailwind CSS v4, with Radix UI components and recipes ported from Tailus UI (`src/ui/`), in a warm coffee palette" | "Tailwind CSS v4. Controls in `src/ui/` wrap adapted ReactBits components (`src/ui/reactbits/`) or Radix UI, with recipes ported from Tailus UI, in a warm coffee palette" |
| 2 | "Tailwind CSS, Radix UI." in the Frontend line | "Tailwind CSS, Radix UI, ReactBits (copied source), Motion." |
| 4 | Deleted items row: "Removed from storage after a 30-day holding period. No undo" | "Undo for 6 seconds, before the delete is sent. Then hidden, and removed from storage after a 30-day holding period" |
| 4 | "Hidden everywhere and removed from storage 30 days after `deletedAt`. There is no undo." | "Undo is offered for 6 seconds before the delete is sent. After that it's hidden everywhere, can't be restored in the app, and is removed from storage 30 days after `deletedAt`." |
| 4 | `/` route | Add: "`?view=review` opens the weekly review. Shows weekly goal progress when `ui.weeklyGoal` is set" |
| 4 | "`/results` Progress from done items: completed this week, streaks, charts" | "`/results` Progress from done items: completed this week, weekly goal, current and best streak, a 14, 30 or 90 day chart (`?days=`), and completed tasks per category" |
| 4 | "`/inbox` Uncategorized items and shared captures" | Add: "`?view=triage` goes through them one at a time" |
| 4 | `/settings` route | Add "goals" after "thresholds" |
| 4 | Open item: "Results metrics: definition of a "streak" and the weekly progress chart." | Remove. Add under Decisions: "Streak: Days in a row, in local time, with at least one completed task. An empty today doesn't break it" |
| 4 | Open item, extras: "weekly review," | Remove those words |
| 1 | Open item: "Testing: whether to add Vitest…" | "Testing: Node's built-in test runner through `tsx` (`npm test`), for pure functions" |

### `docs/DETAILS.md`

| Phase | Where | Change |
|---|---|---|
| 1 | `categories.json` line | Add: "Each has an `icon`, a name from `shared/categoryIcons.ts`. Blank icons are filled when the server starts, after saving a copy as `categories.before-icons-….json`" |
| 1 | API, `POST /api/categories` | "Add a category or list; the ID comes from its name. `icon` is optional and suggested if left out" |
| 1 | API, new row | "PATCH `/api/categories/:slug`: Update any fields except the ID, including `icon`" |
| 4 | `settings.json` line | Add after `ui.dashboardExpanded`: "`ui.celebrate`: the burst when a task is completed; `ui.weeklyGoal`: tasks per week, or `null` for off" |
| 4 | API, `DELETE /api/items/:id` | "Soft delete; purged 30 days later. The app waits 6 seconds before calling it, so it can be undone" |

### `src/ui/README.md` (phase 2)

Change "Small components built on Radix UI primitives. Their styling is adapted from Tailus UI React" to "Small components built on Radix UI primitives or on adapted ReactBits components. The Radix ones' styling is adapted from Tailus UI React". Add at the end:

> ## ReactBits
>
> `reactbits/` holds adapted copies from [ReactBits](https://github.com/DavidHDev/react-bits). They are under MIT + Commons Clause, not this repo's MIT license: see `reactbits/LICENSE.md`. Each file's header lists its source and our changes.
>
> Use the wrappers in this folder, not the copies. Pass tokens, not raw colours. Anything that draws on a canvas gets its colours from `useResolvedColors`. Every copy must respect reduced motion by itself, because the rule in `src/index.css` only covers CSS.

### `README.md` (phase 2)

> ## License
>
> [MIT](LICENSE), except `src/ui/reactbits/`, which holds components from [ReactBits](https://reactbits.dev) under [MIT + Commons Clause](src/ui/reactbits/LICENSE.md).

### `CHANGELOG.md`

> **0.24.0**
> - Categories and lists have icons. Existing ones get a matching icon automatically
> - Change an icon in the category editor or by clicking it on the category's page. New categories get a suggestion as you type
>
> **0.25.0**
> - New checkboxes, switches, segmented controls, sliders, menus and tooltips, based on ReactBits. Arrow keys now move between segmented choices
>
> **0.31.0**
> - Dashboard cards glow in their category's color, and numbers roll when they change
> - Results: a chart you can scrub through, day by day
> - Sidebar: lines connect a category to its subcategories. Errors appear as toasts
>
> **0.32.0**
> - Undo after completing, archiving or deleting, with a button or Ctrl+Z. Deleting a task or note no longer asks first
> - Swipe a row on a phone to complete, pin or delete
> - Results: 14, 30 or 90 days, plus your current and best streak. Set a weekly goal in Settings
> - Go through the Inbox or old tasks one card at a time
> - Type @ in Quick Add to pick a category
> - A small burst when you complete a task, with an off switch in Settings

## 9. Phases

Every phase ends with: typecheck and tests pass, size within budget, the matrix in 10.3 checked, documents updated, version bumped.

### Phase 1: icons (0.24.0)

`shared/categoryIcons.ts`, schemas, server fill, `defaults/categories.json`, `CategoryIcon`, `IconPicker`, tests, and the demo build setup from section 10.

- [ ] Starting on demo data with blank icons fills them once and leaves one backup copy. A second start changes nothing.
- [ ] An icon already set, or an unknown name, keeps its exact value after a start. The unknown one shows the fallback.
- [ ] The API accepts a listed icon and rejects any other with 400.
- [ ] No colour dot or first-letter tile is left where a category is identified.
- [ ] The picker works with only a keyboard, and by touch at 375px.
- [ ] Changing only the icon triggers the "Discard your changes?" question. A live suggestion alone doesn't.
- [ ] A very dark and a very light category colour are both readable in light and dark.

### Phase 2: controls (0.25.0)

`motion`, `src/ui/reactbits/`, the seven wrappers, `Switch`, licenses.

- [ ] Existing uses of the wrappers compile without changes. New props are optional.
- [ ] Compact rows are the same height as in 0.23.0, measured.
- [ ] Ticking a task in a draggable card doesn't start a drag, open the editor or fold the row.
- [ ] The category picker inside the item editor scrolls to its last entry at 375×667.
- [ ] Both palette previews show their own colours, not the page's.
- [ ] Changing theme or palette recolours `SpecularButton` without a reload.
- [ ] Replacing one wrapper with its 0.24.0 version still builds.

### Phase 3: cards, sidebar and Results (0.31.0)

`SpotlightCard`, `Counter`, `LatticeLoader`, `StatusMark`, error toasts, `ActivityRibbon` at 14 days, lazy pages.

- [ ] Dragging cards works by mouse and long-press, with no glow during the drag.
- [ ] With the page left alone for over 60 seconds, a refresh replays no animation, and a performance recording shows no repeated animation frames.
- [ ] Sidebar links, counts, current page, folding, icons-only mode and Add behave as before.
- [ ] An error toast stays until dismissed and is announced.

### Phase 4: features (0.32.0)

In this order, so that each builds on the last: undo, swipe, burst, Results range and streaks, goal, triage, review, `@`.

- [ ] Undo restores a completed, archived and deleted item. `GET /api/items/:id` still returns a deleted item until the countdown ends.
- [ ] A pending delete stays hidden through a refresh and in search, and is sent when the tab is closed.
- [ ] Swiping doesn't block taps or vertical scrolling, and does nothing in Grid or Compact.
- [ ] Streaks are right for: empty history, only today, only yesterday, a gap, and a clock change.
- [ ] With no goal set, no gauge appears and its code isn't loaded.
- [ ] Triage and review can be completed with only a keyboard, and with only buttons.
- [ ] "Keep" removes a task from the review and changes nothing but `updatedAt`.
- [ ] A category picked with `@` is the only one saved, even when keywords suggest others.
- [ ] No burst with the switch off, with reduced motion, or on unticking.

## 10. How to verify

### 10.1 Tests: Node's own runner, not Vitest

Tests are worth adding for `suggestIcon`, the icon fill, streaks and the pending-delete list. These are rules with many edge cases that are hard to see in a browser. They don't need Vitest: Node has a test runner and the repo already has `tsx`. I tried it here with one of the app's own functions, and it worked.

```json
"test": "node --import tsx --test \"tests/*.test.ts\""
```

If component tests are wanted later, that's when Vitest would pay off. The icon fill test uses a temporary folder, never `data/`. Add `tests` to `tsconfig.server.json`, and keep the streak and pending-delete rules in files that don't use the browser, so both can be typechecked and tested there.

### 10.2 Never touching the live app

The live app serves `dist/`, and so does the demo. Building to check something would change the live app straight away. In phase 1:

- Add `DIST_DIR` to `server/config.ts`, defaulting to `dist`.
- Add `"build:demo": "tsc -b && vite build --outDir dist-demo"`, and git-ignore `dist-demo/`.
- Point the `overplanner-demo` launch entry at `dist-demo`. It already uses `DATA_DIR=demo-data`.

Then, for each phase:

1. `npm run typecheck`, `npm test`, `npm run build:demo`, and compare sizes with 3.3.
2. Reseed the demo data if its dates are old, then check it in the browser on port 3031.
3. After your approval: `npm run build`, then restart the live server. Do both together, because new pages need the new API.

### 10.3 What to check in the browser

| | Light | Dark | Custom palette |
|---|---|---|---|
| Desktop, 1280px | All pages, all three layouts | All pages, all three layouts | Dashboard, Settings, a category |
| Phone, 375px | All pages, drawer, dialogs | Dashboard, a category, Results | Dashboard |

Also: "system" theme changing while the app is open, sidebar in both widths, keyboard only on every new control, reduced motion on every animated one, and the console with no errors.

**Needs a real phone:** swiping, long-press drag beside swipe, toasts above the browser's bar, and closing the app during a delete countdown. Browser emulation doesn't show these reliably.

### 10.4 Going back

One control: restore its wrapper from the previous version. A whole phase: revert its commit, then rebuild and restart. Older versions read `categories.json` with icons and `settings.json` with the new keys without changes, so data never has to be rolled back.

## 11. Decisions made here

Say so if any of these is wrong.

- Port `GlideSelect` onto Radix Select instead of extending the copy.
- No confirmation when deleting a task or note. Undo lasts 6 seconds.
- Ctrl+Z undoes the last action outside text fields.
- A full right swipe completes. Deleting always needs a tap.
- An empty today doesn't break a streak.
- Weeks start on Monday, as Results already does.
- Triage and review use `?view=` on existing routes, not new ones.
- The review skips planned tasks and list-only items, and comes in batches of 20.
- Icons are filled on the live server's first start after phase 1.

## 12. Open questions

1. **License.** Is it fine to have adapted ReactBits source in this public repo? Alternatives are making the repo private or asking the author. Only phases 2 to 4 depend on this. **Answered 2026-12-29:** fine, with credit in the README.
2. **Size.** Is about a third more JavaScript on first load (218 kB to at most 295 kB, gzipped) acceptable? Most of it is `motion`, which ten of the 19 components need. **Answered 2026-12-29:** acceptable.
3. **Imported tasks.** Should tasks that were already done when imported count towards streaks? Their dates come from the old app, so they could set a "best streak" you never had here. They can't be told apart reliably from imported tasks completed later. The simple fix is a start date: count streaks only from a day you choose. The spec counts everything for now.
