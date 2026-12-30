# Phase 1 plan: category icons (0.24.0)

**Goal:** every category and list has an icon that can be changed; existing ones get one automatically.

**Architecture:** icon names, search words and `suggestIcon` live in a shared file without Zod, used by the server and the web app. The web app maps names to Lucide components. One `CategoryIcon` draws them everywhere.

**Spec:** [ui-overhaul.md](ui-overhaul.md), sections 6, 8, 9 (phase 1) and 10.

## Constraints

- No new dependencies. No ReactBits yet: that waits for the license and size answers.
- Never read or write `data/` while testing. Check with `demo-data` on port 3031.
- Never run `npm run build` before approval: it changes the live app. Use `npm run build:demo`.
- Connect the icon fill to server start only after its tests pass, because the live server runs this folder's code when it restarts.
- No personal category names in any committed file.
- Main JS at most 237 kB gzip, CSS at most 22 kB.
- Nothing is committed until the results have been shown and approved.

## Review focus

Cases the spec implies that are easy to miss. Each has a test or check below.

1. An unknown icon name in the file: other edits to that category must still save, so the editor sends `icon` only when it changed.
2. Accents, plurals and symbols in names ("Cafés", "Movies & Shows").
3. A name that contains a rule word inside another word ("Carpet" is not `car`).
4. Enter in the picker's search box must not submit the category form.
5. Escape closes the picker, not the dialog and its unsaved changes.

## Tasks

### 1. Shared icon set

- Create `shared/categoryIcons.ts` and `tests/categoryIcons.test.ts`. Add `npm test` and `tests` to `tsconfig.server.json`.
- Produces: `IconName`, `ICON_GROUPS`, `ICON_NAMES`, `isIconName(name)`, `fallbackIcon(kind)`, `iconLabel(name)`, `suggestIcon({ slug?, name, kind, keywords })`, `searchIcons(query)`.
- [x] Tests: 145 unique names, all 21 defaults, word rules, plurals and accents, whole words only, left to right, two-keyword minimum, both fallbacks, search by rule word and group.
- [x] Set icons in `defaults/categories.json`, checked by a test against `suggestIcon`.

### 2. Server

- Change `shared/schemas.ts` and `server/categories.ts`. Create `tests/categoryRepo.test.ts`, using temporary folders only.
- Produces: `CategoryRepo.fillBlankIcons(now?)`, which returns `{ filled, copy }` or `null`.
- [x] Tests: fills blanks once and leaves one copy identical to the original; a second run does nothing; set and unknown names keep their value; an existing copy is never overwritten and nothing is filled; create saves the given icon or a suggestion; the schemas reject unknown names.
- [x] Connect it in `server/index.ts`. A failure is logged and doesn't stop the server.
- [x] Add `DIST_DIR`, `build:demo`, `dist-demo/` in `.gitignore`, and the demo launch entry.

### 3. `CategoryIcon`

- Create `src/lib/categoryIcons.ts` (`Record<IconName, LucideIcon>`, so a missing import fails the typecheck) and `src/components/CategoryIcon.tsx`.
- Sizes: `xs` 12px and `sm` 16px without a tile; `md` 28px and `lg` 40px with one.
- [x] `Select` options take `marker` instead of `color`. `categoryOption(c)` builds one.
- [x] Replace every `cat-dot` that identifies a category, and the sidebar's letter tiles. Remove `cat-dot` if nothing uses it.

### 4. Icon picker

- Create `src/components/IconPicker.tsx`: `IconPicker` and `IconPickerDialog`.
- [x] Editor: Icon field beside Color, live suggestion, "Use suggested", unsaved-changes check.
- [x] Category page: the header icon opens the dialog and saves at once.

### 5. Check and document

- [x] Typecheck, tests, demo build, sizes.
- [x] Browser checks from section 10.3 on demo data, plus the phase 1 acceptance list.
- [x] `SPEC.md`, `docs/DETAILS.md`, `CHANGELOG.md`, version 0.24.0.
