# Sky Map: Finishing Touches Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close every open item left on the Sky map (`/map`): the Clouds layer's deferred fixes, past clear spells, code tidy-ups from the atlas build, a back arrow when arriving from Tools, smoother step edges up close, and parks for the UK, Ireland, Australia and New Zealand.

**Architecture:** Independent fixes, each in its own task and commit, touching the existing modules named in each task. No new pages, no new packages. The park regions reuse the existing OSM pipeline (`scripts/build-osm-places.mjs`, `scripts/places/osmium.mjs`).

**Tech Stack:** React 19, Vite (base `/starling/`), MapLibre GL 6.20, Vitest, Node 24 built-ins, osmium (already installed via Homebrew).

**Spec:** `docs/superpowers/specs/2026-11-26-map-tool-design.md` and the clouds spec `docs/superpowers/specs/2026-12-05-sky-map-clouds-design.md`. Sources of the open items: the Clouds build's deferred minors (final review M1–M6, Task 11 "Play waits with no timeout"), the atlas build's deferred minors, the spec's open question 3 (back arrow).

**User decisions (2026-12-06):** add parks for UK + Ireland and Australia + New Zealand (downloads approved: Geofabrik `europe/great-britain` 2.21 GB, `europe/ireland-and-northern-ireland` 0.42 GB, `australia-oceania/australia` 0.98 GB, `australia-oceania/new-zealand` 0.41 GB). Back arrow only when the visitor arrived from the Tools page. Star party dates: not now (the site isn't being published; keep the Night Sky Network link). The site is a non-commercial project.

## Global Constraints

- No new packages.
- Don't touch other sessions' uncommitted work: `src/components/dome/*`, `src/sky/dome/*`, `src/pages/StarDome*`, `src/components/tools/toolList.js` and test, `src/pages/Tools.test.jsx`, `src/pages/Credits.jsx` (has another session's uncommitted line — if a task must edit it, stop and report), `public/dome/`, `docs/superpowers/specs/2026-11-26-chart-tool-design.md`. Never `git stash`, `reset`, `checkout --`, amend earlier commits, or switch branches.
- Commit each task on main by pathspec only. Message: one long lowercase-led sentence (`feat: …` / `fix: …` / `chore: …`), blank line, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Code style: uppercase section headers (`// SETTINGS`, `/* SECTION */`), several blank lines between sections, no other comments, few classes.
- Accessibility first: 44 px targets, keyboard reachable, words beside every color, reduced motion and Pause animations (`.still`) respected, red light from tokens. The page address never contains the home location.
- Missing data is never shown as good news: a failed fetch is "unavailable", never "clear" or "Darkest".
- Test command: `npx vitest run --exclude ".claude/**" --maxWorkers=4` (failures in `src/components/dome/*` belong to another session's uncommitted work). Lint: `npx oxlint` (no new warnings).
- Browser checks use the headless Chrome driver `/private/tmp/claude-501/-Users-stephaniewilson-astronomy-project/42f6b7bc-a7ae-4c1b-a6bf-6ee812a4636c/scratchpad/cdp/cdp.mjs` against a dev server you start yourself on a free port; scripts and screenshots stay in that scratchpad folder.

## Review Focus

1. **The tab sleeps for hours, then wakes** (phone in a pocket): clouds photos and the sentence refresh on their own; nothing shows a stale "Latest photo · 3 hours ago". Test in Task 2.
2. **A world cloud block fails to load:** that area is drawn as unknown and never counts as clear in the "where to drive" sentence. Test in Task 3.
3. **10pm after a 6–8pm clear spell:** neither the map nor Tonight describes the finished spell as if it were still ahead. Test in Task 4.
4. **Arriving at /map from the header or Home:** no back arrow; from a Tools tile: the arrow returns to /tools. Test in Task 5.
5. **Zoomed in past 7 near a city edge:** smoother edges, but "This spot" still reads the zoom-7 step (no change in numbers). Test in Task 6.

---

### Task 1: Code tidy-up

**Files:** `src/map/baseStyle.js`, `src/map/lightSteps.js`, `src/map/cloudStyle.js` (+ a new dependency-free module, e.g. `src/map/redLight.js`, holding `toRed` and anything else the cycles need), `src/map/lightTiles.js`, `scripts/light/atlas.mjs`, `scripts/build-osm-places.mjs`, `scripts/build-certified.mjs`, `.gitignore`; delete `scripts/places/png.mjs` and `scripts/places/png.test.js` (nothing imports them any more — check first).

- Break both import cycles (`lightSteps.js ↔ baseStyle.js`, `cloudStyle.js ↔ baseStyle.js`) by moving the shared helpers they need into a module that imports nothing from `src/map`; keep every existing export name working (re-export where tests import from the old place).
- `openAtlas` refuses a truncated file: if the file is shorter than the last tile offset plus one tile's bytes, throw `Not the atlas file Starling expects: the file is cut short`. Test with `writeTestTiff` and a truncated copy.
- `lightTiles.js` closes the image bitmap in a `finally`.
- Both place scripts call `atlas.close()` when done.
- `.gitignore`: the `.cache/` comment says what it holds now (OSM exports, link checks, scratch builds).
- Commit: `chore: tidy the Sky map code by breaking two import loops, refusing a cut-short atlas file, closing files and images when done, and removing the PNG reader nothing uses any more`

### Task 2: Clouds stay fresh while the page is open

**Files:** `src/pages/SkyMap.jsx`, a new `src/map/useClouds.js` (hook), `src/components/map/CloudTimeline.jsx`, tests beside them.

- First move the clouds state and effects out of `SkyMap.jsx` into `useClouds(...)` with no behavior change (SkyMap.jsx is 706 lines). Existing tests stay green.
- Refresh: when the newest photo is older than the existing freshness limit (`FRESH_MS`, wherever it lives) or the page becomes visible again (`visibilitychange`) after being hidden longer than that limit, reload the frames and re-ask the "where to drive" answer with a new `now`. At most one refresh in flight; old requests aborted. Pure decision function `shouldRefresh({ newest, now, hiddenFor })` tested.
- Play no longer waits forever on a frame whose tiles never finish: after 4 s it moves on.
- The slider's spoken value (`aria-valuetext`) always names the photo the slider is on, including while dragging.
- Commit: `fix: keep the Sky map's cloud photos and where-to-drive sentence fresh while the page stays open or wakes from sleep, let Play move on from a frame that never loads, and make the slider always speak the photo it is on`

### Task 3: Cloud data edge cases

**Files:** `src/map/cloudTiles.js`, `src/map/cloudMath.js`, `src/map/cloudAnswer.js` / `cloudGrid.js` as needed, tests.

- A world block that fails to load paints as no data (transparent, like outside the ring), never as clear sky, and `cloudinessAt` returns `null` there so answers treat it as unknown. Test: a failed block gives `null`, not 0.
- Tiles panned away are cancelled: the protocol handler honours MapLibre's `AbortController` signal and stops fetching/painting.
- Tiles wholly inside the ring skip the per-pixel ring fade.
- Commit: `fix: draw a cloud area whose satellite data failed to load as unknown instead of clear, stop work on cloud tiles that were panned away, and skip the ring fade where a tile is fully inside the ring`

### Task 4: Past clear spells

**Files:** `src/sky/best.js` and its callers (`src/sky/useNight.js`, `src/sky/bandLine.js`, `src/sky/useSummary.js`, `src/sky/nights.js`, `src/map/cloudWords.js`, `src/map/spotClouds.js`), tests.

- A clear spell that has already ended by `now` is never described as tonight's best window or as "Clear here until …": tonight's best is chosen from what's left (an ongoing spell counts from now). When nothing is left, the sentence says so the way it already does for a cloudy night. Past nights in the 7-night strip are unaffected.
- Take `now` explicitly (no hidden `Date.now()` in pure code); every caller passes the time it already has.
- Tests: 6–8pm spell, now 10pm → not chosen; now 7pm → chosen from 7pm; now 5pm → chosen as before. Existing Tonight/Home tests stay green.
- Commit: `fix: never describe a clear spell that has already ended as tonight's best time, on the Sky map and on Tonight`

### Task 5: Back arrow when coming from Tools

**Files:** the Tools tile link (`src/components/tools/ToolTile.jsx` — not `toolList.js`), `src/components/map/MapPanel.jsx` or `ListView.jsx`, the existing back-arrow component used by tool pages (find it: the teal circle arrow in `ToolTitle`), tests.

- The Sky map tile's link carries router state `{ from: 'tools' }`. When `/map` is opened with that state, the panel shows the same teal "Back to Sky tools" arrow as tool pages, beside the "Sky map" title, linking to `/tools`. Opened any other way: no arrow. Reload keeps the browser's state (React Router keeps it in history), which is fine.
- The phone sheet heading keeps its drag behavior; the arrow is a 44 px target and isn't swallowed by the drag (a tap on it navigates).
- Commit: `feat: show the teal back arrow to Sky tools on the Sky map when it was opened from the Tools page`

### Task 6: Smoother step edges up close

**Files:** `src/map/lightTiles.js`, `src/map/lightSteps.js`, `src/map/baseStyle.js`, tests.

- The Darkness steps source's `maxzoom` rises to `STEPS_MAX_ZOOM + 3` (10). For z > `STEPS_MAX_ZOOM` the protocol builds the tile from its zoom-7 ancestor: take the ancestor's steps for that sub-square (plus a 1-pixel border from neighbors where available), interpolate the step numbers bilinearly up to 256 × 256, round to whole steps, and paint as usual. Pure function `smoothSteps(steps, side, sub)` tested: a straight edge stays straight, a corner becomes a slope instead of a stair, values stay within 1..9 and only the steps already present appear.
- `skyStepAt` and all place/home/This spot numbers keep reading zoom 7 exactly (unchanged numbers).
- Before/after screenshots at zoom 8.5 near Denver and near Calgary, saved as `smooth-before-*.png` / `smooth-after-*.png` in the scratchpad.
- Commit: `feat: smooth the light pollution step edges when zoomed in closer than the atlas tiles go, without changing any place's step`

### Task 7: Parks in the UK, Ireland, Australia and New Zealand

**Files:** `scripts/places/osmium.mjs`, `scripts/build-osm-places.mjs`, `scripts/places/osm.mjs` (kind rules, if needed), `scripts/places/osm-fixes.json` (if needed), regenerated `public/places/osm/*`, tests.

- Add regions `great-britain`, `ireland` (Geofabrik `europe/ireland-and-northern-ireland`), `australia`, `new-zealand` to the region list beside `us` and `canada`.
- Add a `--fetch <region,...>` flag: download/cut/export only those regions; every region is then read from its cached `.cache/osm/<region>-places.geojsonseq`. A plain run still refreshes all regions (the user's monthly refresh).
- Check kinds and words for the new countries on a sample: national parks, AONB/national landscapes, country parks, forest parks, conservation parks, campgrounds, viewpoints, observatories. Kinds whose words read as North American only ("state park" for an Australian "State Forest", "provincial park" anywhere outside Canada) get correct words; parks list searchable kinds still work. Report a few sample rows per country.
- Distances: UK homes see miles, the rest km (existing rule) — check one UK and one Australian home.
- Run (background, long): `node scripts/build-osm-places.mjs --fetch great-britain,ireland,australia,new-zealand`. The size check must pass (2 MB a square, 25 MB total); if it fails, stop and report the numbers.
- Websites: run the existing link check (`npm run places-links`) so new places' dead links are dropped the same way, if it supports an incremental run from its cache; if it would re-check all ~15k links, report the count and skip.
- Commit: `feat: add stargazing parks, campgrounds and viewpoints for the UK, Ireland, Australia and New Zealand to the Sky map, downloaded once from OpenStreetMap and built with the existing places pipeline`

### Task 8: Final check

- Whole suite, lint, `npm run build`.
- Browser pass on phone and wide: clouds on (timeline, sentence), Darkness steps zoomed to 9 near a city, back arrow from /tools and none from the header, a UK home (e.g. Keswick) and an Australian home (e.g. Alice Springs) showing nearby parks with sensible steps and units.
- Update the map spec: open question 3 answered (arrow only from Tools); regions list; star party dates parked by the user.
- Commit: `docs: note the Sky map's finishing touches, new park regions and the back arrow decision`
