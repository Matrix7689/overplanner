# Phone view, phase 5 plan: home screen install (0.30.0)

**Goal:** Overplanner can be installed on a phone's home screen beside Capture, and opening it while the PC is off shows our own page.

**Spec:** [mobile-view.md](mobile-view.md), sections 8.1, 9, 11 (phase 5) and 13.

**Limits:** no new dependencies, no API or data changes, nothing changed in `public/capture/`. Demo data only.

## Files

| Path | Holds |
|---|---|
| `public/manifest.webmanifest`, `public/icons/` | What the phone needs to install it |
| `public/sw.js` | The service worker, with the "Can't reach your PC" page inside it |
| `src/phone/PhoneApp.tsx` | Registers both service workers, a moment after the lists are loaded |
| `index.html` | Links to the manifest and the iPhone icon |
| `tests/sw.test.ts` | The service worker with a fake browser around it |

## Rules decided here

- **An answer of 502, 503 or 504 also counts as unreachable.** Tailscale gives one when the PC is on but Overplanner isn't running. Overplanner itself never answers a page with them.
- **The page looks like the app:** it reads the theme and colours the app already keeps in the browser for its first paint. Without them it follows the phone's light or dark setting, in the default colours.
- **Retry checks `/api/health` first** and only reloads once the PC answers, so the page doesn't flash. The address stays, so the page you wanted opens.
- It's only registered in a built app, never in development.
- **Icon colours:** cream `#f0e7da` behind a `#3a2418` calendar, with a `#a88462` top, `#6b4a2e` rings and a cream tick. The drawing is `favicon.svg`'s.

## Tasks

- [x] **1. Service worker,** tests first.
- [x] **2. Manifest and icons.**
- [x] **3. Registering it** from the phone view.
- [x] **4. Check** with sections 12 (phase 5) and 13 of the spec.
- [x] **5. Documents and version.**
- [ ] **6. On the phone,** after it goes live: the list in 9.4 of the spec.

## Result

- Checked in Chrome at 390px: no manifest or installability errors, and both service workers run side by side. With the server stopped, the address that was opened shows our page in the app's own colours, Capture opens, and the app returned by itself once the server was back.
- No sideways scrolling at 360px with double-size text. Retry is 48px high and the Capture link 44px.
- At 1280px no service worker is registered and no phone code is loaded.
- On the user's phone, after it went live: it installs, the "Can't reach your PC" page shows with Tailscale off, and the other steps they were given work too. Installing both apps from one browser (the second list in 9.4) wasn't tried.
