# Technical details

How Overplanner works, for anyone changing it or setting it up in detail. To install it, start with the [README](../README.md).

## Phone view

Screens narrower than 48rem get a phone view (`src/phone/`) at the same address: a bottom bar with Home, Agenda, Add, Inbox and Browse. It uses the same data, theme and category order. Which category is open is kept in the browser, so it never changes the Dashboard on the PC.

- **Home:** Overdue, Today and Pinned filters, then one row per category that opens in place
- **Agenda:** what `/calendar` shows on phones. Tasks by due date, then pinned and the 10 newest without a date
- **Inbox:** one tap files an item in its best suggested category. Triage goes through them one at a time
- **Browse:** what `/search` shows on phones. Search, filters, Results, old tasks to review, every category and list, Settings and backup status
- **Swiping:** right completes a task or archives a note, left pins or deletes. The same actions are in the editor

If the PC can't be reached, it says so and links to Capture.

It can be installed on the home screen ([Phone capture](#phone-capture) has the steps). A service worker (`public/sw.js`) shows a "Can't reach your PC" page when the app is opened with the PC off. It stores nothing, so the full app itself doesn't work offline.

## Phone capture

`/capture/` is a small separate app for the phone: a text box, a Task/Note switch and a list of what's waiting. It only ever sends items to the PC's Inbox (uncategorized, to be filed later on the PC or the phone) and never downloads anything, so none of your other data is on the phone.

It keeps working with the PC off. Items wait in a queue on the phone and are sent when the PC can be reached: when the app opens, every 30 seconds while it's open, with "Send now", and in the background on Android (Chrome only). Each item carries its own id, so a repeated send can't create a duplicate, and its capture time is kept.

Setting it up (phone and PC need the same Tailscale account):

1. Install [Tailscale](https://tailscale.com/download) on the PC and the phone, and sign in on both.
2. In the [Tailscale admin console](https://login.tailscale.com/admin/dns), turn on MagicDNS and HTTPS Certificates.
3. Start the server ([README](../README.md#install)), then share it on your tailnet only. This is not exposed to the internet:

   ```bash
   tailscale serve --bg 3030
   ```

4. On the phone, open `https://<pc-name>.<tailnet>.ts.net/capture/` in Chrome and choose **Add to Home screen** (or **Install app**). Use Chrome, because Firefox can't add it to Android's share menu.
5. Install the full app the same way, after Capture, from the address without `/capture/`, in Chrome or Firefox.

"Capture" then appears on the home screen and in Android's share menu. Shared items are saved as notes.

If you use one browser for both, add Capture first, or it may not be offered. If you then remove one of them, don't clear the site's data, or items waiting in Capture are lost.

## Environment

Settings come from environment variables or a `.env` file in the project root (git-ignored; copy `.env.example`). Real environment variables win over `.env`.

| Variable | Default | Purpose |
|---|---|---|
| `JEV_API_KEY` | none | TypeSafe AI key. Without it, suggestions use keyword rules only |
| `JEV_MODEL` | `jev-latest` | JEV model or alias |
| `JEV_BASE_URL` | `https://api.typesafe.ai/v1` | JEV API base URL |
| `JEV_TIMEOUT_MS` | `8000` | After this, the keyword guess is used |
| `API_PORT` | `3030` | API (and built app) port |
| `HOST` | `127.0.0.1` | Bind address. Phones reach it through `tailscale serve` |
| `DATA_DIR` | `./data` | Where the JSON files live |
| `DIST_DIR` | `./dist` | The built app to serve |

## Classification

1. Keyword rules run first. Each category's `keywords` in `categories.json` are matched as whole words (plurals too); entries with punctuation such as `youtube.com` or `$` match anywhere. One hit scores 0.85, two or more 0.95.
2. JEV (`POST /v1/systemone`) gets one `score` question per category, built from its name and description plus a few of your past corrections. The 0–2 rubric result is scaled to 0–1. The final score per category is the higher of the keyword and JEV scores.
3. Chips: at or above the auto-select threshold (0.80) they start selected; from the "Maybe" threshold (0.40) they show unselected. Both are adjustable in Settings. With nothing selected, the item goes to the Inbox.
4. Saving never waits on JEV. If it fails or times out, the keyword guess is used.
5. Whenever you save categories that differ from the pre-selected ones, or change an item's categories later, the example goes to `data/feedback.json`.

Quick Add, and Add on phones, ask JEV after a short pause in typing. In the Inbox, items get keyword suggestions at once and "Ask JEV" on demand.

After picking a category with `@`, only the ones chosen by hand are saved. Strong suggestions are still shown, but leaving them out isn't recorded as a correction.

## Triage and review

The Inbox's Triage (`/inbox?view=triage`) and "Review old tasks" (`/?view=review`) show one card at a time. Old tasks are open, without a due date or overdue, and not changed for more than 30 days. Tasks that are only in lists are left out unless "Include lists" is on. They come 20 at a time, the oldest first. Keep only updates the task's `updatedAt`, so it comes back 30 days later.

| Key | Triage | Review |
| --- | --- | --- |
| `F` / `K` | File | Keep |
| `1` to `9` | Turn a category on or off | |
| `N` / `T` | Turn into a note | Set a date |
| `X` | | Done |
| `S` or Right | Skip | Skip |
| `D` | Delete | Delete |
| `Esc` | Leave | Leave |

## Results

A streak is the number of days in a row with at least one completed task. It still counts today if yesterday had one. Weeks start on Monday. Notes never count, and imported tasks that were already done do.

## Undo

Completing, archiving, deleting, and filing from the Inbox can be undone for 6 seconds, with the button in the message or `Ctrl+Z`. A delete is only sent to the server after that time. Once it's sent, the item can't be restored in the app.

## Backup

Set the backup folder in Settings, for example `G:\My Drive\Overplanner backups` (a Google Drive for desktop folder, so it syncs to the cloud).

- Every 6 hours (00:00, 06:00, 12:00, 18:00) the whole `data/` folder is copied into a new folder named `overplanner-YYYY-MM-DD_HHMMSS`. If the PC was off at those times, a backup runs when the server starts.
- The copy is taken while writes are paused, so it's consistent. It's written as `….partial` and renamed when complete.
- The newest 28 snapshots are kept (adjustable). Pruning only removes `overplanner-…` folders; anything else in the folder is left alone.
- If the folder's parent is missing (Google Drive not running), the backup fails with a message and the top bar shows "Last backup failed". On phones, the status is in Browse.
- To restore, stop the server and copy a snapshot's contents back into `data/`.

## Import

Bring in your Google Keep notes and WhatsApp chats with `npm run import`. [IMPORTING.md](IMPORTING.md) covers exporting the data and running the import, step by step.

## Data

All data is in `data/`:

- `categories.json` your categories and lists. Created on first run from [defaults/categories.json](../defaults/categories.json), then yours to change in Settings. Each has an `icon`, a name from [shared/categoryIcons.ts](../shared/categoryIcons.ts). Blank icons are filled when the server starts, after saving a copy as `categories.before-icons-….json`
- `categories/<slug>.json` items, one file per category or list. An item with several categories is stored once, in the file of its first category
- `inbox.json` items with no category
- `settings.json` thresholds, backup path, UI preferences (`ui.theme`: `system`, `light` or `dark`; `ui.font`; `ui.customPalette`: six HEX colors, or `null` for the Mocha preset (the default; the others are in `src/lib/palette.ts`); `ui.sidebarCollapsed`; `ui.collapsedSections`; `ui.dashboardOrder`; `ui.dashboardLayout`: `grid`, `agenda` or `compact`, on wide screens only; `ui.dashboardExpanded`: category slugs open in the compact layout, on wide screens only; `ui.weeklyGoal`: 1 to 200 tasks, or `null` for none; `ui.celebrate`: the burst for completed tasks)
- `feedback.json` classification corrections
- `backup.json` outcome of the last backups

All of `data/` is personal and git-ignored, so your categories and items never reach the repository. Writes are atomic (temp file, then rename) and every read and write is validated. If a file fails validation, the server refuses to start and names the problem rather than overwriting it.

## API

| Method | Path | |
|---|---|---|
| GET | `/api/health` | `{ ok: true }` while the server is running |
| GET | `/api/categories` | Master list |
| POST | `/api/categories` | Add a category or list; the ID comes from its name. `icon` is optional and suggested if left out |
| PATCH | `/api/categories/:slug` | Update any fields except the ID, including `icon` |
| DELETE | `/api/categories/:slug` | Delete a category or list. Its items stay in their other categories, or move to the Inbox. Refused while it has subcategories |
| GET | `/api/items` | Tasks and notes (never deleted ones). Query: `q`, `kind` (`task`/`note`), `status` (`open`/`done`/`active`/`archived`), `category`, `source`, `dueFrom`, `dueTo` |
| GET | `/api/items/:id` | One item |
| POST | `/api/items` | Create a task (`kind` `task`/`list-item`, default) or a note (`kind: "note"`, `body`) |
| PATCH | `/api/items/:id` | Update any fields; changing `kind` converts between task and note and keeps the id |
| DELETE | `/api/items/:id` | Soft delete; purged 30 days later. The app waits 6 seconds before calling it, so it can be undone |
| POST | `/api/classify` | `{ text, jev? }` → scores per category. `jev: false` for keyword rules only |
| GET | `/api/classify/status` | JEV configured, last call, number of corrections |
| GET | `/api/backup` | Backup status: last success, last error, next run |
| POST | `/api/backup` | Force Backup; returns the status when done |
| GET, PATCH | `/api/settings` | Settings |

## Layout

- `src/` web app (pages, components, Zustand store, API client)
- `src/phone/` the phone view, loaded only on narrow screens
- `src/ui/` buttons, menus and other controls ([notes](../src/ui/README.md))
- `public/` the app's icons, manifest and service worker, and the capture app in `public/capture/`
- `server/` Express API, storage, search, purge job, classification (`server/classify/`)
- `shared/` Zod schemas and types used by both
- `defaults/` the categories a new install starts with
- `scripts/` importer and Windows autostart
- `tests/` unit tests
- `docs/` guides, with the plans behind larger changes in `docs/specs/`

## Checks

- `npm run typecheck` and `npm test`
- `npm run build:demo` builds into `dist-demo/` instead of `dist/`, so an app that's running isn't changed. Serve it with `DIST_DIR=dist-demo`, a different `API_PORT`, and a `DATA_DIR` that isn't your own data
