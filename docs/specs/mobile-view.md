# Phone view

- **Status:** approved on 2026-12-31. Phase 1 is built and live since 2026-12-31. The user tried it and confirmed that it works. Phase 2 is live since 2026-12-31, and the user confirmed that it works too. Phase 3 is live since 2026-12-31, and the user confirmed that it works on their phone. Phase 4 is live since 2026-12-31, and the user confirmed that it works. Phase 5 is live since 2026-12-31. The user installed it on their phone and confirmed that it works there, also with the PC out of reach.
- **Written:** 2026-12-31, against Overplanner 0.25.3 (`c809ca7`).
- **Design:** `overplanner-mobile-screens.png` (not in the repository). Its tasks are demo data and its colours are the Midnight preset.
- **Ships as:** five releases, 0.26.0 to 0.30.0. Each works without the next.
- **Main phone:** Google Pixel 11 Pro with Firefox. Chrome on Android must work too.

## 1. Goal and limits

Opening Overplanner on a phone through Tailscale shows a view made for a phone, based on the Compact list. The PC stays on and keeps hosting the app.

**Must not change:** anything on wide screens, stored data, the API's existing behaviour, and the Capture app's files. Three exceptions reach wide screens: Undo, including for filing from the Inbox (asked for on every screen size), toasts, and the browser offering to install the app (section 9.1).

**Not in this version:** offline use of the full app (beyond a "can't reach your PC" page), reordering categories on a phone, notifications, and the other features in `ui-overhaul.md`.

## 2. Where the code or design differs from the request

The code wins in each case.

| Finding | What the spec does |
|---|---|
| Agenda and Browse need addresses, but routes must not change. | `/calendar` shows Agenda on a phone, and `/search` shows Browse. No new routes |
| A **phone in landscape** is often wider than 48rem (768px), so it crosses the breakpoint. Large phones, such as a Pixel Pro, get the wide layout. One that's 740px wide keeps the phone view. | Follow the breakpoint, as asked. Unsaved text survives the switch (section 4.3) |
| Settings > Appearance also has the Dashboard layout choice, and it writes `ui.dashboardLayout`. | Hidden on phones, like the picker in the top bar |
| Quick Add has no due date. The API already accepts one. | The Add sheet sends `dueDate`. No API change |
| Sections 7.1 and 7.2 of the overhaul aren't built, and neither are the toasts they need (its section 5.3). | Toasts come in phase 2 here, Undo and swipe in phase 3 |
| **Filing one category from the Inbox can teach the classifier something wrong.** With two categories pre-selected, saving only the first logs the second as a correction, which becomes a "not this category" example for JEV. | Section 5.4 |
| "Mark as done" in the editor silently drops unsaved edits, and closes even if saving fails. | On phones it saves the edits with it, and stays open on failure (section 5.6) |
| Requests have no time limit. With the PC off, one can hang for a long time, with nothing on screen. | Time limits on phones (section 8) |
| A failed background refresh is ignored, so old lists look current. | A message says so (section 8) |
| **If the phone opens the app while the PC is off, the browser shows its own error page.** None of our code runs, so Retry and the Capture link can't appear. | A small background script shows our own page instead (section 8.1) |
| **Firefox on Android doesn't support Capture's share menu entry or background sending.** Both need Chrome. | Section 9.3 recommends which browser to install each app from |
| Capture's icon is the same drawing as the app's. Installed side by side, they'd look identical. | The full app gets an inverted version (section 9.1) |
| Capture is only available offline if it has been opened before in that browser. | The phone view prepares it in the background (section 8) |
| The design's bottom-bar labels and some small text are under 13px. | 13px, as the request says |
| In the design, "This week" isn't in date order. | Uses the order in `src/lib/agenda.ts`: date, pinned, title |

## 3. Approach

**Chosen: separate phone components for the frame and main screens, sharing the logic.** They live in `src/phone/`. The store, API client, date and grouping code, `CategoryIcon` and `src/ui/` are shared. Pages that only need to be narrower (Category, Results, the contents of each Settings section) stay single components with responsive styles.

- The phone screens differ in structure, not only in size: a bottom bar, one open row, sheets, full-screen editing, swiping.
- A change for the phone can't break the PC layout, and phone code can load separately.
- **Cost:** two versions of a screen can drift apart. To limit that, saving, suggestion and editing rules move into shared hooks, and phone components hold only layout and touch behaviour.

**Alternative: make the current components responsive.** One version of everything and less code at first. But `Sidebar`, `TopSearch`, `ItemRow` and `ItemEditor` already mix two layouts through `md:` styles, and the Compact list is built around dragging. Every phone change would risk the PC layout, and all of it would be in the desktop download. Rejected.

### 3.1 Files

| Path | Holds |
|---|---|
| `src/phone/PhoneApp.tsx` | The phone frame: message area, scrolling page, bottom bar, open sheets |
| `src/phone/BottomBar.tsx`, `Home.tsx`, `Agenda.tsx`, `Inbox.tsx`, `Browse.tsx`, `Settings.tsx` | One per screen |
| `src/phone/AddSheet.tsx`, `EditScreen.tsx`, `CategorySheet.tsx`, `Sheet.tsx` | Things that open over a screen |
| `src/phone/PhoneItemRow.tsx` | A task or note row with swiping |
| `src/phone/useBackLayer.ts`, `useKeyboard.ts`, `useScrollMemory.ts` | Back, keyboard and scroll position |
| `src/lib/phoneHome.ts` | Pure rules for Home's filters and counts, with tests |
| `src/lib/useQuickAdd.ts` | Moved out of `QuickAdd`: Task/Note rules, suggestions, saving |
| `src/lib/useItemDraft.ts` | Moved out of `ItemEditor`: draft, what changed, saving |
| `src/lib/searchEverything.ts` | Moved out of `TopSearch`: matching categories, settings and pages |
| `src/pages/settings/*.tsx` | `SettingsPage` split into one file per section, used by both views |

### 3.2 Choosing the view

- `usePhone()` is `useMediaQuery("not all and (min-width: 48rem)")`, the exact opposite of Tailwind's `md`.
- `Layout` keeps the theme, item refresh and dialogs, then renders either `PhoneApp` or today's layout.
- A narrow browser window on the PC also gets the phone view, as it gets the phone drawer today. Everything there works with a mouse and keyboard.

### 3.3 Loading

- `src/phone/` is one lazy download, requested in `main.tsx` before the first render when the screen is narrow. One download, not one per screen, so tapping Add never waits.
- If it fails to load, the "can't reach your PC" screen shows, with Retry.
- After an update, a page left open can ask for a file that no longer exists. The same screen offers Reload.
- **Size limits (gzip):** phone download 45 kB. The main file is 285 kB today and may grow by 3 kB, or 8 kB once Undo is in. These are estimates: if one is passed, stop and report it.

## 4. Frame

### 4.1 Bottom bar

| Tab | Goes to | Also current on |
|---|---|---|
| Home | `/` | |
| Agenda | `/calendar` | |
| Add | Opens the sheet over the current screen | |
| Inbox, with a count | `/inbox` | |
| Browse | `/search` | Category pages, Results, Dev, not found |

- 64px high plus the safe area. Labels are 13px. Add is a 58×52px button in the accent colour.
- The count is the number in the Inbox now, "99+" above 99, and nothing at 0. Its label reads "Inbox, 2 items".
- Tapping the current tab scrolls to the top. On a category page, Browse goes to Browse.
- **Hidden** on Settings, in the editor (both as in the design), and while the keyboard is open.
- The bar is a `nav`. Tabs are links with `aria-current`. Add is a button.
- It replaces the slide-out menu and the top bar. Everything they held is in Browse.

### 4.2 Keyboard

- `useKeyboard` compares `visualViewport` with the window's height, and counts the keyboard as open only while a text field has focus. A field can keep its focus after the keyboard is dismissed, so focus alone isn't enough.
- It sets `--keyboard`, the covered height. Sheets and toasts sit on top of it.
- The viewport tag in `index.html` stays as it is. Changing it would also change tablets, and Safari doesn't support the setting.

### 4.3 Back, and what stays open

- Opening a sheet, the editor, a picker, a dialog or a Settings section adds a history entry. Back closes the top one. Closing it on screen removes the entry, so Back never needs an extra press.
- With unsaved edits, Back asks "Discard your changes?". Back again while that question is open means "keep editing".
- **A limit in Chrome and Firefox:** pressing Back twice without touching the page in between can skip an entry the page added. The draft survives, unless that leaves the app.
- `CloseWatcher`, the browser's own feature for this, isn't used: it's new in both Firefox (149) and Chrome, I couldn't confirm Safari support, and it only acts on Back after a tap.
- Reloading closes sheets. From phase 2, an open editor reopens without its unsaved edits.
- **Screen size changes** (turning the phone, unfolding): Add's text and the editor's draft are kept outside the components, so they move to the other layout intact.
- Pages other than the four tabs have a Back arrow at the top, because an installed iPhone app has no Back button. With no earlier page it goes to Home.

### 4.4 Scrolling and refreshing

- Each history entry keeps its scroll position, so Back returns to the same place. A new page starts at the top.
- Items still refresh every 60 seconds and when the app returns to view. Rows keep their ids, so scroll position, the open category, an open swipe and typed text all stay.
- Pull-to-refresh is turned off with `overscroll-behavior`, because it would reload the page and lose typed text.

### 4.5 Background

**The moving fibers don't run on phones.** They redraw about 30 times a second during use, and for 20 seconds after each touch, which costs battery behind cards that cover most of the screen. Phones keep the still glow in the theme's colours that `src/index.css` already draws. The fiber code isn't downloaded either.

## 5. Screens

Sizes are from the design at 390px: 16px side margins, 8px between rows, about 14px corner radius. Everything also fits 360px. Heights are minimums, so larger system text makes rows taller instead of cutting text off.

### 5.1 Home (`/`)

Always this screen on phones. `ui.dashboardLayout`, `ui.dashboardExpanded` and `?undated=` are ignored and never written.

**Top row.** A 48px search field and a Settings gear. The field is a link: it opens Browse with its search focused. A hidden `h1` says "Home".

**Filters.** Overdue, Today and Pinned, 60px high, each with its count.

- Counts are open tasks, each counted once, in every category and the Inbox.
- One at a time. The choice is in the address (`/?show=overdue`, `today`, `pinned`), so it survives opening a page and coming back. Changing it replaces the entry, so Back doesn't step through filters.
- With a filter on, only categories with matching tasks show, already open, with only those tasks. Tapping one folds it until the filter changes.
- **So the list always adds up to the count,** categories hidden from the Dashboard also appear, after the others, and uncategorized tasks appear last under "Inbox". A task in two categories shows in both.
- When nothing matches, the count is 0 and the list says "Nothing overdue", "Nothing due today" or "Nothing pinned". Completing the last one keeps the filter on and shows that text.

**Category rows.** 64px: icon tile, name, next task, "1 late", open count, arrow.

- Order: `inSavedOrder`, as on the PC. Counts include subcategories.
- The next task is the first by `compareNext`: pinned, then earliest date, then undated. With none: "Nothing open".
- An open row hides the next-task line, as in the design.
- **One open at a time.** Opening a row closes the other, and the page scrolls by the difference so the tapped row stays under the finger.
- The open category is kept in `sessionStorage` (`overplanner-phone-open`). It survives refreshing and switching apps. Starting the app again begins with everything closed.
- If that category is deleted or hidden, nothing is open.

**An open row** lists its tasks in the same order, with the due date under the title. Below them:

- "Add to Travel" opens Add with Travel picked.
- "Open page" goes to the category page. With notes it reads "Open page · 3 notes", because notes aren't listed here.

**No categories on the Dashboard:** "No categories on Home. Choose them in Settings", with a link.

### 5.2 Agenda (`/calendar`)

`groupByDue` gives the groups. Empty ones are left out.

1. **Overdue**, in the warning colour
2. **Today**
3. **This week**: tomorrow to Sunday, so it's empty on Sundays
4. **"Show 6 later tasks"**. Opened, later tasks are grouped under their dates, as on the Calendar page
5. **Pinned**: pinned tasks without a date
6. **Recently added**: the 10 newest others without a date
7. "34 more without a date are in their categories", linking to Home

Each row has the title, then category icon, name and date. Under Today the date is left out.

**Undated tasks** are therefore in Agenda (pinned and newest) and in full on Home. If most tasks have no date, an Agenda of dates alone would look nearly empty.

**The Calendar page** isn't shown separately on phones: Agenda has every task it has, with the same date groups under Later. On wide screens `/calendar` stays the Calendar page.

With no open tasks at all: "No open tasks", and an Add button.

### 5.3 Add

A sheet at the bottom of the screen, above the keyboard, with the text focused.

**Contents, in order:** Task/Note, the text, dates (tasks only), categories, one button ("Add task" or "Add note").

- **Same rules as Quick Add**, through `useQuickAdd`: Note is chosen for text with a line break, a link or over 140 characters, until Task or Note is tapped. The first line is the title. It becomes a list item when every category is a list. Saving never waits for JEV.
- **Dates:** Today, Tomorrow, Pick a date. Tapping the chosen one clears it. A picked date shows on its button, such as "Sat, Jan 9". The date is fixed when tapped, even if midnight passes.
- Picking a date counts as choosing Task, so typing a link afterwards doesn't switch to Note and drop the date. Switching to Note by hand hides the date, and switching back restores it.
- **Categories:** suggestions as chips, filled when selected and dashed when "maybe", then "Other", which opens the category picker. With none selected: "It will go to the Inbox."
- **From "Add to Travel", or Add on a category page:** that category is already selected and no suggestions are asked for, as on category pages today. It can be removed.
- **Enter** adds a task. In a note it starts a new line.
- **Closing** with Back or a tap outside keeps the text for next time, until the app is closed. So there's no "discard" question.
- **After saving** the sheet closes and a toast says "Added to Health".

**If saving fails,** the sheet stays with its text, date and categories, and the reason above the button. A request that timed out may still have reached the PC, so the sheet sends its own item `id`, which the API already supports, and reuses it on the next try. That can't create a duplicate. If the text was changed between tries, the server returns the first version, so the app compares it and saves the difference.

### 5.4 Inbox (`/inbox`)

One card per item: the text, "Shared" if it was, then the buttons. Tapping the text opens the editor.

- **"Move to Friends"** is the highest-scoring category at or above the "Maybe" threshold. One tap files the item in that category only.
- **"Other"** opens the category picker: suggestions first, then every category. Several can be chosen, then "Move to 2 categories". "Ask JEV" is here, if it's set up.
- **No suggestion:** one "Choose a category" button.
- While suggestions load, the space is held by a disabled button, so nothing moves under a finger. Suggestions are requested only for cards near the screen, because each needs its own request.
- **Wrong corrections:** when another category also passes the auto-select threshold, the request includes only the score of the category that was tapped. The server then sees no rejected suggestion. Choosing through "Other" sends all scores, since that is a real correction.
- If saving fails, the card stays and a message says why.
- A toast confirms "Moved to Friends", with **Undo** from phase 3 (section 6.1). Empty: "Inbox zero."
- The page has no text box of its own any more. Add does that job.

### 5.5 Browse (`/search`)

**Search** covers categories, tasks, notes, settings and pages, using the matching in `TopSearch` and the server's item search.

- Results appear while typing, after a 150 ms pause, as `/search` does today. They replace the tiles below. Clearing the text brings the tiles back.
- The text and filters are in the address (`?q=`), so Back from a result returns to the results.
- **Filters** opens a sheet with today's type, status, category, source and date filters. Links such as `/search?kind=task&status=open` still work. The button shows how many are on.
- Results use phone names: Home, Agenda, Browse. The Dashboard layout setting isn't mentioned.
- Focus: the keyboard opens when coming from Home's search field or with Ctrl+K, not from the Browse tab.

**Category tiles**, two columns, 56px, in Home's order, then those hidden from the Dashboard. Subcategories follow their parent, with its name in small text. Names wrap to two lines.

- **Counts are open tasks including subcategories, the same as on Home,** so a category never shows two different numbers. The PC's sidebar also counts notes and leaves out subcategories, so its numbers can differ, as they already do from the Dashboard's.
- A last tile, "New category or list", opens the category editor. The slide-out menu had this.

**Above the tiles:** Results (moved up from below them in 0.31.0, where it took a screen of scrolling to reach).

**Below:** Settings, and Backup with its status: "Today, 12:00 PM", "Backing up…", "Off", or "Failed" in the warning colour. Backup opens its Settings section, where "Back up now" is.

### 5.6 Edit

Full screen. Cancel and Save stay at the top, the actions at the bottom, and the fields scroll between them.

| Part | Contents |
|---|---|
| Top | Cancel, Save. Save is dimmed until something changes, and for a task without a title |
| Title | Large, wraps over several lines, no line breaks |
| Card | Due (tasks; can be cleared), Categories (opens the picker, several allowed), Tags, Type (Task or Note) |
| Text | Details for a task. Body with Write and Preview for a note |
| Checklist | Tick, edit, remove, "Add a step" |
| End | "Copy text", and the created date |
| Bottom | Mark as done, Pin, Delete. Hidden while the keyboard is open |

- Opening it doesn't focus a field, because the keyboard would cover half the screen.
- **Mark as done** saves any edits and the new status in one request. It reads "Mark as open" for a done task, and "Archive" or "Unarchive" for a note. It's hidden after switching type, as today.
- **Pin** is part of the edits and is saved with Save, as today. **Copy** copies what's on screen, including unsaved edits, as today.
- **Delete** asks first until Undo exists (phase 3). After that it closes the screen and shows Undo.
- If anything fails, the screen stays open with the edits and the reason.
- **Changes from another device while it's open:** the draft is compared with the item as it was when opened, so only fields edited here are sent. Today's editor compares with the newest version, which can put an old value back. The wide editor keeps its behaviour, and the hook takes the comparison item as an argument.
- If the item was deleted elsewhere, it closes, as today, and a toast says why.

### 5.7 Settings (`/settings`)

| Group | Rows |
|---|---|
| Look | System / Light / Dark, Theme colors ("Midnight", or "Custom"), Font ("Nunito") |
| Organize | Categories, Classification |
| Data and connections | Backup (last backup), JEV, Integrations |

- A row opens its section at the address it already has, such as `/settings#backup`. The contents are the same components as on wide screens.
- **Opened from a link,** a section gets the list put behind it: Back goes to the list, then to where you were. `#appearance` opens the list itself.
- An unknown `#` opens the list.

### 5.8 The other pages

| Page | Changes below 48rem |
|---|---|
| Category | Back arrow. Heading 24px. The inline Quick Add goes, because Add starts with this category (done in phase 2). Notes stay in one column as cards, with Pin and Archive at 44px. "Done" and "Show archived" become full-width rows |
| Results | Two number tiles, the 14-day chart, then pie above bars. Labels 13px, bar rows 44px |
| Dev, not found | Padding only. Dev stays reachable through search |
| Category editor, icon picker | Fields and buttons at the sizes in section 10 |

## 6. Rows and swiping

- **Until phase 3,** rows keep today's Pin, Copy and Delete buttons.
- **From phase 3,** `PhoneItemRow` has only the checkbox and text. Lists pick the row through a context that `PhoneApp` sets, so shared pages need no changes and swipe code stays out of the desktop download.
- Swiping follows sections 7.1 and 7.2 of `ui-overhaul.md`:
  - **Right:** completes a task, archives a note.
  - **Left:** shows Pin and Delete (72px each), which need a tap. Done tasks only offer Delete.
- **One change:** it also works in Home's open categories, since nothing there can be dragged. It stays off in the wide Grid and Compact layouts.
- Also on: Agenda, Inbox cards, Browse results and category pages. Not on note cards, which aren't rows.
- **Without swiping:** the checkbox completes. Tapping the row opens the editor, which has Pin, Copy and Delete. That covers mouse, keyboard and screen readers too.
- **Undo** and its toasts are built as written there, on every screen size, with Ctrl+Z. Tasks and notes no longer ask before deleting. Pending deletes also leave Home's counts, the Inbox count and search results.
- If the phone closes the app within the 6 seconds, the deleted item can come back. The overhaul spec accepts this: nothing is lost.

### 6.1 Undo after filing from the Inbox

An addition to section 7.1 of the overhaul, **on every screen size**: the phone's "Move to" and "Other", and the wide Inbox's File button.

- Filing is saved at once. A toast says "Moved to Friends", or "Moved to 2 categories", with Undo for 6 seconds. Ctrl+Z works too.
- Undo sends the item back to the Inbox, in its old place, because the Inbox is ordered by when items were added.
- The undo request also clears the item's saved suggestion scores. Without that, the server would log "not Friends" as a correction and teach JEV from a mis-tap.
- If filing itself was logged as a correction, because you chose something other than the suggestion, that entry stays. Removing it would need an API change.
- If Undo fails, the item stays in its category, with an error toast.
- Changing categories in the editor has no Undo. Save is already a deliberate step there.

## 7. Toasts

As section 5.3 of `ui-overhaul.md`, one phase earlier than Undo, with a third kind:

| Kind | Stays for | Phase |
|---|---|---|
| Message, such as "Added to Health" | 4 seconds, `role="status"` | 2 |
| Error | Until dismissed, `role="alert"` | 2 |
| Undo, including after filing | 6 seconds | 3 |

On phones they sit above the bottom bar, or above the keyboard. In phase 1, today's error banner is fixed above the bar on phones, because at the top of a scrolled page it can't be seen. Wide screens keep the banner until phase 2.

## 8. When the PC can't be reached

| Situation | What shows |
|---|---|
| Starting, page loaded but no data | "Can't reach your PC", Retry, and "Open Capture: it saves items until the PC is back". Shown after the first failure, while today's retries continue |
| Lists loaded, then a refresh fails | A strip at the top: "Can't reach your PC. Showing tasks from 3:40 PM", Retry, Capture. The lists stay. It goes away after the next success |
| Saving fails | The change isn't shown as saved. The sheet or editor stays open. A ticked checkbox goes back, with an error toast |
| Search or suggestions fail | Browse says so, with Retry. Add still works, without suggestions |
| Opening the app with the PC off | Before phase 5, the browser's own error page. From phase 5, our page (section 8.1) |

- **Time limits, on phones only:** 10 seconds for reading and saving, 15 for JEV, none for "Back up now", which can take longer.
- **After a timed-out save the phone can't know if it worked.** The message is "Couldn't confirm that this was saved", and the lists are reloaded at the next contact, so what's shown is what the PC has.
- An error from the server, such as a rejected value, shows its own message, not "can't reach".
- **Capture link:** a normal link to `/capture/`. To make sure it opens with the PC off, the phone view registers Capture's existing service worker (`/capture/sw.js`, scope `/capture/`) after loading. Its files don't change. This needs HTTPS, which `tailscale serve` provides.

### 8.1 Opening the app while the PC is off

`public/sw.js`, a service worker for `/`, added in phase 5. It does one thing: when a page can't be loaded, it answers with "Can't reach your PC", Retry and the Capture link.

- **It stores no tasks and no copy of the app.** The page is text inside the script itself, light or dark by the phone's setting.
- **No browser cache is used.** Capture's service worker deletes every cache but its own when it updates, so anything kept there could vanish.
- It only handles opening pages, and tries the PC first, for up to 6 seconds. It never touches `/api`, files or anything under `/capture/`, which has its own service worker.
- The page tries again by itself when it returns to view or the connection comes back.
- It's registered only from the phone view, so the PC's browser doesn't get it. In development it's off.
- It appears only after the app has been opened once with the PC on.
- **To remove it** in a later version, ship an `sw.js` that unregisters itself. Deleting the file isn't enough.

## 9. Installing on the home screen

### 9.1 What to add

- `public/manifest.webmanifest`: name "Overplanner", `id`, `start_url` and `scope` all `/`, `display: standalone`, background `#1a120e`, theme `#3a2418`. No `share_target`: that stays with Capture.
- Icons in `public/icons/`: 192, 512, maskable 512, and 180 for iPhones. Same drawing as `favicon.svg`, **with colours swapped** (dark calendar on cream), so it can be told apart from Capture.
- In `index.html`: links to the manifest and the iPhone icon. This also makes Chrome on the PC offer to install the app, in its address bar. Nothing in the page changes.
- The status bar: `applyTheme` already updates the page's theme colour. Firefox also takes a fixed colour from the manifest when it opens an installed app, so the bar may stay brown there. To check on the phone.

### 9.2 Two apps at one address

Capture's scope (`/capture/`) is inside the full app's (`/`). From [web.dev's article on this](https://web.dev/articles/building-multiple-pwas-on-the-same-domain):

- Nesting is possible but "strongly not recommended".
- **The order matters.** With the outer app installed, visiting the inner one offers no install prompt. The ways round it are to install the inner app first, or to add it by hand from the browser's menu.
- With only the outer app installed, links to the inner one open in the outer one.
- Both share storage and permissions. **Removing one app can offer to clear the site's data, which would also delete Capture's unsent items.**

**Chrome.** In a [Chromium discussion](https://groups.google.com/a/chromium.org/g/pwa-dev/c/e_TLLm3ZR1E), a developer confirmed that a page inside an installed app's scope counts as belonging to that app, even with another `id`. Android's app template in [Chromium's source](https://chromium.googlesource.com/chromium/src/+/main/chrome/android/webapk/shell_apk/AndroidManifest.xml) registers each installed app for its own scope, so both apps match a `/capture/` link. I found nothing official on which one opens. That has to be tested.

**Firefox** handles this better. From [its source](https://github.com/mozilla-firefox/firefox/tree/main/mobile/android/android-components/components/feature/pwa), read on 2026-12-31:

- An installed app is a home screen shortcut that opens in its own window. Apps are told apart by `start_url`, so `/` and `/capture/` are separate. `id` is ignored.
- For a link inside two installed apps, it picks the longer scope, so `/capture/` links go to Capture.
- A page inside an installed app's scope counts as already installed, so installing Capture first is safer here too.
- It needs HTTPS, a `display` other than `browser`, and an icon of at least 192px. Section 9.1 has all three.
- **`share_target` has no effect,** according to [MDN's data](https://github.com/mdn/browser-compat-data/blob/main/manifests/webapp/share_target.json), and Mozilla's [bug for it](https://bugzilla.mozilla.org/show_bug.cgi?id=1476515) is still open. **Background sync isn't supported** either. So Capture installed from Firefox isn't in Android's share menu, and sends waiting items only while it's open.

**Decision:** nest them. An existing Capture install keeps working and needs no changes. Separate addresses would be cleaner, but would change Capture's address and strand installed copies.

**If both are installed from one browser and the test fails,** in this order:

1. Add Capture by hand: browser menu > Add to Home screen.
2. Serve the full app on a second port, for example `tailscale serve --bg --https=8443 3030`, and install it from there. That's a separate address to the browser, with its own storage. Not tested.

### 9.3 Which browser to install from

**Recommended for this phone: the full app from Firefox, and Capture from Chrome.**

- Capture keeps its share menu entry and background sending, which only Chrome has.
- The two are in different browsers, so they can't be mistaken for one app, and clearing one's data can't delete the other's. The order doesn't matter.
- **One thing to know:** the Capture link inside the full app opens Firefox's own copy of Capture, with its own waiting list. Items there are also sent to the PC, but only while that copy or its page is open.

Both from Firefox also works, without the share menu. Then install Capture first.

### 9.4 To test on a real phone

First on the Pixel with Firefox, set up as recommended:

- [x] Firefox offers to install `/`, it opens without an address bar, and its icon looks different from Capture's.
- [x] Capture from Chrome still opens as itself, keeps and sends its waiting items, and is in the share menu.
- [x] The Capture link in the full app opens with the PC off. An item added there reaches the PC later.
- [x] Opening the full app with the PC off shows our page, not Firefox's. Retry works once the PC is back.
- [x] The status bar and the area around the bottom bar look right in light and dark.

Then with both from one browser, in Firefox and in Chrome:

- [ ] With Capture already installed: `/` offers to install, and both icons are on the home screen.
- [ ] With neither installed: Capture, then the full app.
- [ ] With only the full app installed: can Capture still be added from the menu?
- [ ] Tapping a `/capture/` link from another app: which one opens?
- [ ] The Capture link inside the full app opens Capture, and there's a way back.
- [ ] Removing the full app, without clearing data, leaves Capture and its waiting items alone.
- [ ] The app list shows two separate apps when both are open.

## 10. Sizes, themes and accessibility

- **Tap targets** at least 44×44px. The checkbox keeps its 20px look with a larger touch area. Below 48rem, `Button`, `Select`, `Segmented`, `Switch`, `Slider` and the confirm dialog use 44px sizes. Wide sizes don't change.
- **Text** at least 13px: below 48rem, `--text-xs` becomes 13px, and the few fixed 10 and 11px sizes on shared pages are raised.
- **Text fields** at least 16px on phones, so they don't zoom in.
- **Colours** only from the tokens in `src/index.css`. Category colours go through `cat-icon` and `cat-tile`.
- **Reduced motion:** sheets and rows appear without sliding, and scrolling jumps. Swiped rows still follow the finger.
- **Large text:** at 200%, filters stack, Browse tiles become one column, and nothing is cut off.
- **Screen readers:** every screen has an `h1`. Category rows are headings with a button and `aria-expanded`. Filters are toggle buttons. Sheets and the editor are dialogs that hold focus and return it.
- **Keyboard:** everything works with Tab, Enter, Space and Escape. Focus is always visible.
- **No new dependencies.** Sheets use the Radix dialog, swiping uses `motion` and an adapted `SwipeRow`. Both libraries are already installed.

## 11. Document edits

`SPEC.md` is git-ignored, so its edits stay on this PC. Each edit is made in the phase shown.

### `SPEC.md`

| Phase | Now | Change to |
|---|---|---|
| 1 | Platform row: "Web app (React), installable as a PWA on mobile" | "Web app (React). Below 48rem it shows a separate phone view (`src/phone/`, see `docs/specs/mobile-view.md`)" |
| 1 | "The top bar shows "Last backed up at [time]" and a Force Backup button on every page." | Add: "On phones, Browse shows the status and links to Settings > Backup." |
| 1 | Search: "`/search` stays as Advanced search with filters." | Add: "On phones there's no top bar: `/search` is Browse, with one search for everything that updates while typing, the same filters, and all categories." |
| 1 | `/` route | Add: "On phones it's always Home: Overdue, Today and Pinned filters (`?show=`), then one row per category, one open at a time. The open row is kept in the browser. The phone never writes `ui.dashboardLayout` or `ui.dashboardExpanded`" |
| 2 | "`/calendar` Tasks by due date" | Add: ". On phones it's Agenda: Overdue, Today, This week, Later, then pinned and newest undated tasks" |
| 2 | "`/inbox` Uncategorized items and shared captures" | Add: ". On phones, one tap files an item in its top suggestion" |
| 2 | `/capture/` route: "Captures stay uncategorized and are filed from the Inbox on the PC" | "Captures stay uncategorized and are filed from the Inbox, on the PC or the phone" |
| 2 | Editing section | Add: "On phones the editor is full screen, and Done or Archive saves pending edits too." |
| 3 | Deleted items row: "Removed from storage after a 30-day holding period. No undo" | "Undo for 6 seconds, before the delete is sent. Then hidden, and removed from storage after a 30-day holding period" |
| 3 | "Hidden everywhere and removed from storage 30 days after `deletedAt`. There is no undo." | "Undo is offered for 6 seconds before the delete is sent. After that it's hidden everywhere, can't be restored in the app, and is removed from storage 30 days after `deletedAt`." |
| 3 | `/inbox` route, as changed in phase 2 | Add: ". Filing can be undone for 6 seconds" |
| 4 | `/settings` route: "with a section navigation" | "with a section navigation. On phones, a list where each row opens its section (`/settings#backup`)" |
| 5 | Platform row, as changed in phase 1 | Add: ". The full app (`/`) and Capture (`/capture/`) install separately. The full app isn't available offline: a service worker only shows a "can't reach your PC" page" |

### `README.md`

| Phase | Where | Change |
|---|---|---|
| 2 | Screenshots, "Mobile app" | Add Home and Add, taken with demo data, beside the Capture screenshot |
| 2 | Features: "A phone app for quick capture that works offline" | "A phone view for everyday use, and a separate capture app that works offline" |
| 5 | "Add from your phone", heading | "Use it on your phone" |
| 5 | Step 4 and the line after it | "4. On your phone, open `https://<pc-name>.<tailnet>.ts.net/capture/` in Chrome and choose **Add to Home screen**. This is Capture: quick adding that works offline. Use Chrome, because Firefox can't add it to Android's share menu.<br>5. Then open the same address without `/capture/`, in Chrome or Firefox, and add that too. This is the full app, and it needs your computer to be on.<br><br>If you use one browser for both, add Capture first, or it may not be offered. If you then remove one of them, don't clear the site's data, or items waiting in Capture are lost." |

### `docs/DETAILS.md`

| Phase | Where | Change |
|---|---|---|
| 1 | New section "Phone view", before "Phone capture" | "Screens narrower than 48rem get a phone view (`src/phone/`) at the same address: a bottom bar with Home, Agenda, Add, Inbox and Browse. It uses the same data, theme and category order. Which category is open is kept in the browser, so it never changes the Dashboard on the PC. If the PC can't be reached, it says so and links to Capture." |
| 1 | `settings.json` line, `ui.dashboardLayout` | "`grid`, `agenda` or `compact`, on wide screens only" |
| 1 | `settings.json` line, `ui.dashboardExpanded` | "category slugs open in the compact layout, on wide screens only" |
| 1 | Layout, after the `src/` line | "`src/phone/` the phone view, loaded only on narrow screens" |
| 2 | "Quick Add on the Dashboard and Inbox asks JEV after a short pause in typing." | "Quick Add, and Add on phones, ask JEV after a short pause in typing." |
| 3 | API, `DELETE /api/items/:id` | "Soft delete; purged 30 days later. The app waits 6 seconds before calling it, so it can be undone" |
| 5 | Phone capture, "in the background on Android" | "in the background on Android (Chrome only)" |
| 5 | Phone capture, step 4 and the paragraph after it | Same browsers, order and warning as in the README. "The full app is at the same address without `/capture/`" becomes "Install the full app the same way, after Capture, from the address without `/capture/`" |

### `docs/specs/ui-overhaul.md`

| Phase | Where | Change |
|---|---|---|
| 1 | "Ships as" at the top | "0.24.0 and 0.25.0 have shipped. Phases 3 and 4 follow the phone view (`mobile-view.md`), as 0.31.0 and 0.32.0" |
| 1 | Titles of phases 3 and 4 in section 9, and their entries in section 8 | 0.26.0 becomes 0.31.0, 0.27.0 becomes 0.32.0 |
| 2 | 5.3 Toasts, and phase 3's list | "Built with the phone view, in 0.27.0." Remove "error toasts" from phase 3 |
| 3 | 7.1 and 7.2 | Add under each heading: "Built with the phone view, in 0.28.0." |
| 3 | 7.1, table | New row: "File from the Inbox", "Saved at once", "Sends it back to the Inbox. See `mobile-view.md`, section 6.1" |
| 3 | 7.2, "Where" | "`ItemRow` on category pages, Inbox, Agenda, Search and the phone's Home. Not in the wide Grid or Compact layouts, whose cards are draggable. Done tasks only offer Delete." |
| 3 | 7.2, "The existing buttons do the same jobs." | "The checkbox and the edit screen do the same jobs." |
| 3 | Phase 4: its list, its first three checks, and its `CHANGELOG` lines | Remove undo and swipe |
| 3 | Section 8, `SPEC.md` "Deleted items" and "no undo" rows, and the `DELETE` row for `docs/DETAILS.md` | Remove. They're in this spec |

### `CHANGELOG.md`

> **0.26.0**
> - Phones have their own view. Home has one row per category, with Overdue, Today and Pinned filters
> - A bottom bar replaces the slide-out menu. Browse has search, every category and list, Results, Settings and backup status
> - If your PC can't be reached, the phone says so and links to Capture
> - The moving background no longer runs on phones, to save battery
>
> **0.27.0**
> - Phones: a new Add sheet with due dates, a full-screen editor, an Agenda, and one-tap filing in the Inbox
> - Errors and confirmations appear as small messages at the bottom of the screen
>
> **0.28.0**
> - Undo after completing, archiving, deleting, or filing from the Inbox, with a button or Ctrl+Z. Deleting a task or note no longer asks first
> - Phones: swipe right to complete, left to pin or delete
>
> **0.29.0**
> - Phones: Settings is a list with a page per section. Category pages and Results fit small screens
>
> **0.30.0**
> - Install Overplanner on your phone's home screen, beside Capture
> - Opening it while your PC is off shows a page with Retry and a link to Capture

## 12. Phases

Every phase ends with: checks in section 13 passed, documents updated, version bumped, and your approval before it goes live. **Until a phase replaces something, the current version stays reachable on the phone.**

### Phase 1: frame, Home and Browse (0.26.0)

View switch, loading, bottom bar, Back, scroll memory, Home, Browse, unreachable messages, time limits, sizes in `src/ui/`.

**Kept meanwhile:** Agenda opens today's Calendar page. Add opens a plain sheet with today's Quick Add. Inbox, Settings and the editor are today's. Rows keep their buttons.

- [x] Wide screens look and behave the same, compared by screenshot on every page and layout.
- [x] Using the phone never changes `ui.dashboardLayout` or `ui.dashboardExpanded` in the demo's `settings.json`.
- [x] Everything from the slide-out menu and top bar can be reached.
- [x] Each filter's count matches its tasks, including hidden categories and the Inbox.
- [x] Opening a category closes the other without the tapped row moving.
- [x] A refresh keeps the scroll position and the open category.
- [x] With the server stopped: the strip, Retry and Capture work, and nothing shows as saved.
- [x] The phone download isn't requested on a wide screen.

### Phase 2: Add, Edit, Inbox and Agenda (0.27.0)

`useQuickAdd`, `useItemDraft`, toasts for messages and errors, the four screens.

- [x] Quick Add and the wide editor behave as before, after their logic moves.
- [x] A failed Add keeps text, date and categories. Retrying after a timed-out success creates one item, with the latest text.
- [x] Every field in the current editor can be changed on the phone.
- [x] Unsaved edits: Cancel and Back both ask. Turning the phone keeps them.
- [x] "Mark as done" keeps unsaved edits.
- [x] One-tap filing with two strong suggestions adds nothing to `feedback.json`.
- [x] Every task on the Calendar page is in Agenda.

### Phase 3: Undo and swipe (0.28.0)

- [x] The checks for undo and swipe in phase 4 of `ui-overhaul.md` pass, except that swiping works on the phone's Home.
- [x] Pin, Copy and Delete can be reached without swiping.
- [x] Swiping and vertical scrolling don't disturb each other.
- [x] Undo works on wide screens in all three layouts.
- [x] Undoing a filed item returns it to the Inbox, on the phone and on wide screens, and adds nothing to `feedback.json`.

### Phase 4: Settings and the remaining pages (0.29.0)

- [x] Every setting except the Dashboard layout can be changed on the phone.
- [x] Each `/settings#…` link opens its section, and Back goes to the list, then the page before.
- [x] The wide Settings page is unchanged after the split.
- [x] Notes show on the category page, and can be pinned and archived.

### Phase 5: home screen install (0.30.0)

- [x] Chrome reports the manifest as valid and installable, with no errors.
- [x] With the server stopped, opening the app shows our page. `/capture/` still opens its own.
- [x] The service worker stores nothing, and isn't registered on wide screens.
- [x] `public/capture/` has no changes.
- [ ] The list in 9.4 is done on a real phone.

## 13. How to verify

Only with demo data, never `data/`. The live app changes only after approval.

1. `npm run typecheck` and `npm test`. New tests cover filters, counts, what a retried Add sends, and pending deletes.
2. `npm run build:demo`, then compare sizes with 3.3.
3. Reseed `demo-data/` if its dates are old, then use the `overplanner-demo` server on port 3031.

| In the browser | Check |
|---|---|
| 360, 390 and 767px wide | All phone screens, no sideways scrolling |
| 768 and 1280px wide | Unchanged |
| Light, dark, one custom palette | Home, Add, Edit, Inbox, Settings |
| Text at 200%, reduced motion, keyboard only | Every phone screen |
| Long names, 0 and 100+ items, an empty Inbox | Home, Browse, Inbox |
| Server stopped, and started again | Section 8 |

### On a real phone

On the Pixel, in Firefox first, then a shorter pass in Chrome. The built-in browser used for the checks above is Chromium, so **nothing before this step tests Firefox**. Do it at the end of every phase, not only the last. Use the demo server through a temporary `tailscale serve --bg --https=8443 3031`, and turn it off afterwards.

- [ ] **Swiping:** both directions, slowly and fast, while scrolling, and from the screen's edge (which must stay Back).
- [ ] **Firefox's own toolbar,** at the top and at the bottom: it doesn't cover the bar or a sheet, also when it hides while scrolling.
- [ ] **Keyboard:** Add stays above it. The bar hides, and returns when the keyboard is dismissed with Back. No zooming into fields.
- [ ] **Back:** button and gesture close a sheet, the editor, the question and a Settings section, one at a time. From Home, it leaves the app.
- [ ] **Safe area:** the bar clears the gesture line, and nothing is under the camera.
- [ ] **Turning the phone** with text in Add and in the editor.
- [ ] **Coming back** after 10 minutes in another app: same place, same open category, fresh lists.
- [ ] **PC asleep or Tailscale off:** messages within about 10 seconds, and Capture opens.
- [ ] **Closing the app** during a delete countdown.
- [ ] **Installing beside Capture:** the list in 9.4, on the live address after phase 5 goes live, since that's where Capture is installed.

### Going back

Each phase is its own commit. Revert it, then rebuild. Nothing here changes stored data or settings, so nothing has to be rolled back with it. The exception is phase 5: replace `sw.js` with one that unregisters itself (section 8.1), because phones keep the old one otherwise.

## 14. Decisions and questions

### Decided here

Say so if any of these is wrong.

- `/calendar` is Agenda and `/search` is Browse on phones. The Calendar page isn't shown there.
- Undated tasks: pinned and the 10 newest in Agenda, all of them on Home.
- A phone in landscape gets the wide layout if it's 768px or wider. Unsaved text survives.
- The open category is forgotten when the app is started again.
- Filters also show categories hidden from the Dashboard, and the Inbox.
- Browse's counts match Home's, not the PC sidebar's.
- No moving background on phones.
- Adding closes the sheet. Closing it early keeps the text.
- One tap in the Inbox files in one category only.
- "Mark as done" saves pending edits.
- The full app's icon has swapped colours.

### Questions, answered 2026-12-31

1. **Order of work:** the phone view comes before the rest of the UI overhaul, which becomes 0.31.0 and 0.32.0.
2. **Opening the app while the PC is off:** show our own page, through a small service worker (section 8.1).
3. **Phone and browser:** Google Pixel 11 Pro with Firefox. Sections 9.2 to 9.4 and the phone checks in section 13 follow from that.
4. **Undo after filing from the Inbox:** yes, on every screen size (section 6.1).
