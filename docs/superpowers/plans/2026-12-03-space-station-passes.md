# Space Station Passes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `/tools/passes`. It shows the next visible pass of the ISS, Tiangong or Hubble over the visitor's place, with a horizon drawing of its path and plain-word steps, then every visible pass for 7 days. Tonight's Up tonight mentions a bright pass.

**Architecture:**
- **Pure modules** in `src/sky/passes/`:
  - the orbit store (CelesTrak, cached)
  - the pass search (satellite.js + astronomy-engine)
  - brightness
  - words
  - the calendar file
  - The page and Tonight share one hook, `usePasses`.
- **React pieces** in `src/components/passes/`: the path drawing, the next pass card, the week, the side cards and the empty states. The page itself is `src/pages/Passes.jsx`.
- **The approved mockup is the reference** for markup, wording and CSS: `mockups/tool-passes.jsx` + `.html`, round 2. Its `Marks`, `Arrows`, `Glider`, `ShadowNote`, `Hills`, `Pine`, `HorizonDrawing` framing, `Station`, `Brightness`, `Fist`, `Clock`, `Cloud`, `StepDot`, `tip`, `steps`, `notes`, `rowLabel`, `calendarFile`, `Week`, `HowToSpot`, `MeetStations`, `EmptyPass` and `TileStation` move over nearly as they are. What changes is that sample data is replaced by real passes, and Chicago is replaced by `place.timeZone`.

**Tech Stack:**
- React 19, React Router
- satellite.js 7.2.0 (new; MIT; ES module; `json2satrec`, `propagate`, `gstime`, `eciToEcf`, `ecfToLookAngles`, `degreesToRadians`)
- astronomy-engine (installed)
- Vitest with `renderToStaticMarkup` (no jsdom)
- plain CSS with theme tokens

**Spec:** `docs/superpowers/specs/2026-12-03-passes-tool-design.md` (approved 2026-12-03, including satellite.js). Mockup: `mockups/tool-passes.html` / `.jsx`, round 2, approved 2026-12-03 ("ready for building", with the brightness tile's star and words centered).

## Global Constraints

- **Code style** (the user's): uppercase section headers (`// PASS SEARCH`, `/* WEEK */`), three blank lines between sections, no other comments, only the classes that are needed. The user reads every line, so prefer plain code over clever code.
- **One new package:** `satellite.js@7.2.0`. Nothing else.
- **Shared folder:** other sessions edit this checkout. Touch only the files named here. Re-read these files just before editing them: `src/App.jsx`, `src/components/tools/toolList.js` (+ its test), `src/pages/Tools.test.jsx`, `src/pages/Credits.jsx`, `src/pages/Tonight.jsx`, `src/components/tonight/UpTonightCard.jsx`, `src/components/uptonight/UpTonightPanel.jsx`. Commit nothing (the user commits). Switch no branch.
- **Privacy:**
  - CelesTrak requests carry only catalog numbers, never the place.
  - Passes are worked out in the browser.
  - Manual checks use Kansas City (`SAMPLE_PLACE`), never the user's own location.
- **CelesTrak:** `https://celestrak.org/NORAD/elements/gp.php?CATNR=<n>&FORMAT=JSON`
  - Catalog numbers: ISS `25544`, Tiangong `48274`, Hubble `20580`.
  - Cache key `starling.orbits`. Fresh for 12 hours.
  - Never fetch again within 2 hours of the last try, even after a failure.
  - Saved data older than 3 days is `stale`.
- **Visible** = the station is 10° or more above the horizon, the Sun is below −6°, and the station is in sunlight.
- **Brightness words:**
  - mag ≤ −2: "Brighter than any star" (short: "Very bright")
  - mag ≤ 0: "As bright as the brightest stars" ("Bright")
  - mag ≤ 2: "Like a Big Dipper star" ("Easy to miss")
  - fainter: "Faint, easy to miss" ("Faint")
  - Passes fainter than 3.5 are dropped.
- **Low** = peak under 20°. **Clouds likely** = Open-Meteo `cloud_cover` ≥ 60 at the peak's hour. **7 days** from now.
- **Advanced mode** (`useSettings().mode === 'advanced'`) adds degrees, magnitude, km and seconds. Hobbyist mode never shows degrees.
- **The page always has:**
  - Starling's header and footer
  - `ToolTitle` in place of the h1
  - the 1120px column and solid cards
  - one yellow button per screen ("Add to my calendar")
- **Motion:** the glider and the tile's glide run only when `prefers-reduced-motion` is not `reduce` and `html` lacks the class `still`. Picking a week row scrolls the card into view with `smooth`, or `auto` when motion is off, and only when the card's top is above 96px.
- **Accessibility:**
  - Drawings are `aria-hidden`; the steps say the same in words.
  - Week rows are buttons with `aria-pressed` and the full `rowLabel` sentence.
  - The countdown is `aria-hidden`, with a quiet visually hidden equivalent.
  - The "N of M" count is `aria-live="polite"`.
  - Touch targets ≥ 44px. Theme tokens only, so red light works.
- **Copy** is the mockup's wording; the user edits copy later.

## Review Focus

1. **Morning passes that come out of Earth's shadow mid-sky** (the station "appears" high, not low). Steps must say "Appears about 3 fists up in the X", not "Appears low". Test in Task 3.
2. **A pass going on right now** (start ≤ now < end). It stays the next pass, its card says "Happening now!" with "Look [where it is now]", and it doesn't vanish until it ends. Test in Task 5.
3. **Overhead passes that cross more than 180° of compass** (peak above 80°). The horizon frame must stay under 360°, show the compass letters once each, and keep all three dots inside the drawing. Test in Task 4.
4. **A place where a station never rises high enough**, like Oslo for Hubble and Tiangong. Its passes are simply absent, and the week's quiet line names it. Test in Task 6.
5. **Orbit data that's missing for one station** (one CelesTrak request fails, two work). Show the two that worked, and don't call the whole page failed. Test in Task 1.

---

### Task 1: satellite.js and the orbit store

**Files:**
- Modify: `package.json`, `package-lock.json` (via `npm install satellite.js@7.2.0`)
- Create: `src/sky/passes/orbitStore.js`
- Create: `src/sky/passes/fixtures/orbits.json`: the three CelesTrak GP JSON answers fetched while building, saved as `{ "fetchedAt": <ms>, "iss": {...}, "tiangong": {...}, "hubble": {...} }`. Each value is the single object inside CelesTrak's one-item array.
- Test: `src/sky/passes/orbitStore.test.js`

**Interfaces:**
- Produces:
  - `STATIONS = [{ id: 'iss', name: 'ISS', long: 'the ISS', catalog: 25544, standard: -1.8 }, { id: 'tiangong', name: 'Tiangong', long: 'Tiangong', catalog: 48274, standard: -1.0 }, { id: 'hubble', name: 'Hubble', long: 'Hubble', catalog: 20580, standard: 2.0 }]`. `standard` is the starting brightness, tuned in Task 9.
  - `loadOrbits({ fetcher, storage, now }) → Promise<{ orbits: { iss, tiangong, hubble }, status: 'ready' | 'stale' | 'failed', fetchedAt }>`. Each orbit is an OMM object or `null`.
  - The store: `orbitState()`, `setOrbitState(next)`, `subscribeOrbits(listener)`, the same shape as `cometStore.js`.

- [ ] **Step 1: Install** with `npm install satellite.js@7.2.0`, then save the fixture. Fetch each of the three URLs once with `curl -s` and write the file by hand.
- [ ] **Step 2: Write the failing tests:**
  - `uses the saved copy when it is under 12 hours old`: fetcher never called, status `ready`.
  - `fetches all three stations when the copy is old`: 3 calls, URLs contain `CATNR=25544`, `48274`, `20580` and `FORMAT=JSON`, and none contains a latitude.
  - `keeps the stations that worked when one request fails`: Hubble's fetch rejects, so `orbits.hubble === null`, ISS and Tiangong are set, status `ready`.
  - `does not ask again within 2 hours of a failed try`: the second call 1 hour later makes no fetch.
  - `falls back to the old copy when every request fails`, and `calls a copy older than 3 days stale`.
  - `reports failed with no copy and no answer`: status `failed`, every orbit `null`.
  - Storage, fetcher and now are injected, as in `cometStore.test.js`.
- [ ] **Step 3: Run** `npx vitest run src/sky/passes/orbitStore.test.js`. Expected: FAIL (module missing).
- [ ] **Step 4: Implement** `orbitStore.js` following `src/sky/calendar/cometStore.js`. Save `{ orbits, fetchedAt, triedAt }` under `starling.orbits`. `triedAt` enforces the 2-hour gap.
- [ ] **Step 5: Run** the tests. Expected: PASS.

### Task 2: Finding passes

**Files:**
- Create: `src/sky/passes/passSearch.js`, `src/sky/passes/brightness.js`
- Test: `src/sky/passes/passSearch.test.js`, `src/sky/passes/brightness.test.js`

**Interfaces:**
- Consumes: `STATIONS`, the OMM objects (Task 1).
- Produces:
  - `findPasses(orbits, place, from: Date, days = 7) → Pass[]`, sorted by start, where:
    `Pass = { id: string, station: 'iss'|'tiangong'|'hubble', start: Date, peak: Date, end: Date, a: { az, alt }, p: { az, alt, range }, e: { az, alt }, ends: 'fades'|'sets', mag: number, track: { az, alt }[] (29 points, start to end), tail: { az, alt }[] (shadow part after a fade, down to 2°, at most 3 minutes) }`
  - Angles are in degrees and range in km. `id` is `${station}-${start.getTime()}`.
  - `passMagnitude(standard, rangeKm, phaseDeg) → number`
  - `brightWords(mag) → { word, short, size: 1|2|3|4 }` (sizes as in the mockup's `bright`)

- [ ] **Step 1: Write the failing tests.** Use `fixtures/orbits.json` and Kansas City.
  - `finds the ISS passes Heavens-Above lists for Kansas City`: copy start, peak and end times, peak height and brightness from Heavens-Above's ISS table for Kansas City, for the 7 days after the fixture's `fetchedAt`. Expect each start, peak and end within 60 s, each peak height within 2° and each magnitude within 1.0. Task 9 tightens brightness to 0.5 after tuning.
  - `every pass is visible from start to end`: at start, peak and end, alt ≥ 10 − 0.1 and Sun altitude < −6.
  - `a fading pass ends in Earth's shadow, a setting pass at 10°`: `ends === 'sets'` implies `e.alt` within 0.5 of 10, and `'fades'` implies `e.alt > 10.5` and `tail.length > 0`.
  - `drops passes fainter than 3.5`: no `mag > 3.5`.
  - `finds nothing for Hubble or Tiangong from Oslo` (59.91, 10.75).
  - `passMagnitude(-1.8, 1000, 90) === -1.8`, and it gets fainter with distance (2000 km gives −1.8 + 5·log10(2)).
  - `brightWords` at −2, −1.99, 0, 2, 2.01 returns the Global Constraints words.
- [ ] **Step 2: Run** `npx vitest run src/sky/passes`. Expected: FAIL.
- [ ] **Step 3: Implement** `brightness.js`: `mag = standard + 5·log10(range/1000) − 2.5·log10(sin φ + (π − φ)·cos φ)`, where φ is the Sun–station–observer angle in radians (equal to `standard` at 1000 km, half lit).
- [ ] **Step 4: Implement** `passSearch.js`:
  - `json2satrec` once per station.
  - Step every 30 s from `from` to `from + days`. At each step: `propagate` → `eciToEcf(position, gstime(date))` → `ecfToLookAngles(observer, ecf)`.
  - Sun altitude comes from astronomy-engine `Horizon(date, observer, ra, dec)` on `Equator(Body.Sun, date, observer, true, true)`.
  - Sunlit test (cylindrical shadow): the station is in shadow when `dot(r, ŝ) < 0` and `|r − dot(r, ŝ)·ŝ| < 6371`. `r` is the station's ECI position (km) and `ŝ` is the unit Sun vector from `GeoVector(Body.Sun, date, true)` (AU, which only needs a direction).
  - Visible stretches are runs of visible steps. Refine each edge to 1 s by bisection. The peak is the highest 1 s point (golden-section or bisection on the slope).
  - Skip steps whose `propagate` returns `null`.
- [ ] **Step 5: Run** the tests. Expected: PASS. If Heavens-Above times differ by more than 60 s, check the shadow test first (Earth radius 6371 km) before touching the step size.

### Task 3: Words

**Files:**
- Create: `src/sky/passes/passWords.js`
- Test: `src/sky/passes/passWords.test.js`

**Interfaces:**
- Consumes: `Pass`, `brightWords`, `STATIONS`, and `compass`, `shortCompass`, `clock` from `src/sky/words.js`.
- Produces:
  - `passTime(date, timeZone, seconds = false) → '6:12pm' | '6:12:10pm'`
  - `nightLabel(pass, now, timeZone) → 'Tonight' | 'Tomorrow night' | weekday`. A night runs from noon to noon in `timeZone`.
  - `until(pass, now)`
  - `fistsUp(alt)`
  - `minutes(pass)`
  - `steps(pass, timeZone, advanced) → [{ kind, time, text }]`
  - `notes(pass) → string[]`
  - `tip(pass) → string`
  - `rowLabel(pass, now, timeZone) → string`
  - `nowWords(pass, now) → string` ("Look about 4 fists up in the southwest", from the track point nearest `now`)
  - `tonightPass(passes, now, timeZone) → { station, time, word } | null`

- [ ] **Step 1: Write the failing tests** with hand-made `Pass` objects shaped like the mockup's samples:
  - `steps` returns the mockup's three texts, e.g. "Appears low in the west-northwest", "Highest: about 5 fists up, in the southwest", "Fades out in the southeast, 2 fists up", "Sets in the east-southeast".
  - The Advanced variant has degrees and km, e.g. "Highest: 48° up at 215° (SW), 560 km away".
  - Review Focus 1: a pass whose `a.alt` is 31 gives "Appears about 3 fists up in the X".
  - `until`: "in 6 minutes", "in about an hour", "in about 2 hours", "in about a day", "in 3 days".
  - `nightLabel`: 1:30am on the 4th is still "Tonight" when now is the evening of the 3rd.
  - `tip` covers the mockup's five sentences, each 60 characters or fewer.
  - `notes` gives "Harder to spot", "Low", "Clouds likely" (the last when `pass.cloudy`).
  - `rowLabel` for the sample ISS pass is "Tonight, 6:12pm, ISS, brighter than any star, 5 fists high, 6 minutes".
  - `tonightPass` returns null for a pass at mag 0.5 or peak 18°, and `{ station: 'ISS', time: '6:12pm', word: 'Very bright' }` for the sample.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** by moving the mockup's word functions over, taking `timeZone` and `advanced` as arguments.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 4: The path drawing

**Files:**
- Create: `src/components/passes/pathFrame.js` (pure framing), `src/components/passes/PassPath.jsx`, `src/components/passes/passIcons.jsx` (`Station`, `Brightness` built on `Dot`/`Spark` from `src/components/sky-icons/parts.jsx`, `Fist`, `Clock`, `Cloud`, `StepDot`)
- Test: `src/components/passes/pathFrame.test.js`, `src/components/passes/PassPath.test.jsx`

**Interfaces:**
- Consumes: `Pass.track`, `Pass.tail`, `passTime`.
- Produces:
  - `frame(pass, width) → { height, ground, left, lo, hi, top, x(az), y(alt), letters: number[] }`, using the mockup's `HorizonDrawing` numbers: width clamped to 330–680, height = 0.6·width, ground = height − 64, ±22° margin, at least 130° span, `top` from the peak, letters every 45° under 480px and every 22.5° otherwise.
  - `<PassPath pass timeZone />` (measures its own width with a `ResizeObserver`, as the mockup's `HorizonView` does)
  - The icons named above, each taking the props the mockup gives them.

- [ ] **Step 1: Write the failing tests:**
  - `frame` for the mockup's ISS sample puts every track point between `left` and `width − 10`, and above `ground`.
  - Review Focus 3: a pass with track azimuths from 300 through 0 to 120 (peak 86°) has `hi − lo < 360`, no repeated compass letter, and all three marks inside.
  - `PassPath` markup: it is `aria-hidden`, the peak dot uses `var(--bronze)`, and the three time labels match `passTime`.
  - The "into Earth’s shadow" note shows only when `ShadowNote` has 106px of room.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** by moving the mockup's drawing pieces over. The track and tail come from the pass instead of `trackOf`.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 5: The next pass card and the calendar file

**Files:**
- Create: `src/sky/passes/calendarFile.js`, `src/components/passes/NextPass.jsx`
- Test: `src/sky/passes/calendarFile.test.js`, `src/components/passes/NextPass.test.jsx`

**Interfaces:**
- Consumes: Tasks 2–4.
- Produces:
  - `passEvent(pass, timeZone) → string` (the .ics text, from the mockup's `calendarFile`: starts 5 minutes early, `VALARM` `-PT10M`)
  - `downloadPass(pass, timeZone)` (makes the Blob and clicks the link)
  - `<NextPass pass passes now timeZone advanced picked onBack onStep />`, where `onStep(-1|1)`

- [ ] **Step 1: Write the failing tests:**
  - `passEvent` contains `SUMMARY:Watch the ISS fly over`, `TRIGGER:-PT10M`, and a `DTSTART` 5 minutes before `start`.
  - The card's markup has:
    - "Next pass" and the station name as the h2
    - the two-line time ("Tonight at 6:12pm" / "in about 2 hours")
    - the brightness tile with class `fact-bright`, plus three tiles
    - three steps, one `next-tip`, and "Add to my calendar"
  - Under 10 minutes away it shows "Head outside now!" and the countdown is `aria-hidden`.
  - Review Focus 2: with now between start and end it shows "Happening now!" and `nowWords`.
  - When `picked`, "Back to next pass" replaces the kicker.
  - "Earlier pass" has `aria-disabled="true"` on the first pass.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** from the mockup's `NextPass` and `Countdown`. The "Happening now!" state uses the soon styling, with line 1 "Happening now!" and line 2 `nowWords`.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 6: The week, side cards and empty states

**Files:**
- Create: `src/components/passes/PassWeek.jsx`, `src/components/passes/PassSideCards.jsx` (`HowToSpot`, `MeetStations`), `src/components/passes/PassEmpty.jsx`
- Test: `src/components/passes/PassWeek.test.jsx`, `src/components/passes/PassEmpty.test.jsx`

**Interfaces:**
- Consumes: Tasks 2–4.
- Produces:
  - `<PassWeek passes now timeZone advanced pickedId onPick quiet />`
  - `quietLine(latitude) → string | null`: Tiangong is out of reach above about 55°, and Hubble above about 43° (south too, by absolute value). For example: "Tiangong and Hubble never rise high enough to see from Oslo."
  - `<PassEmpty kind place onRetry />`, where `kind` is `'daylight' | 'failed'`

- [ ] **Step 1: Write the failing tests:**
  - The week groups the sample passes by night with h3 labels.
  - Each row is a `button` with `aria-pressed` and the `rowLabel` as its `aria-label`, and the picked row has class `picked`.
  - Review Focus 4: `quietLine(59.91)` names Tiangong and Hubble, `quietLine(39.1)` is null, and `quietLine(50)` names only Hubble.
  - `PassEmpty` `failed` shows "Couldn’t reach the orbit data right now." and "Try again".
  - `daylight` shows the spec's sentence.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** from the mockup's `Week`, `HowToSpot`, `MeetStations` and `EmptyPass`.
- [ ] **Step 4: Run.** Expected: PASS.

### Task 7: The page, hook, route, tile and credits

**Files:**
- Create: `src/sky/passes/usePasses.js`, `src/pages/Passes.jsx`, `src/components/passes/Passes.css` (the mockup's `/* PAGE */`, `/* NEXT PASS */`, `/* WEEK */` and `/* SIDE CARDS */` CSS), `src/components/tools/PassesScene.jsx`
- Modify: `src/App.jsx` (lazy route `tools/passes`), `src/components/tools/toolList.js` (`passes`: `ready: true`, `Scene: PassesScene`) and its test, `src/pages/Tools.test.jsx` (ready count), `src/pages/Credits.jsx` (a CelesTrak source: "Space station orbits for Space station passes", linking to celestrak.org, plus satellite.js under Built with: "MIT License")
- Test: `src/pages/Passes.test.jsx`, `src/sky/passes/usePasses.test.js`, `src/components/tools/PassesScene.test.jsx`

**Interfaces:**
- Consumes: everything above, plus `useForecast(place, refresh)` and `moments(raw)` from `src/sky/weather.js`.
- Produces:
  - `withClouds(passes, raw) → Pass[]`, adding `cloudy: boolean` (false when `raw` is null)
  - `usePasses(place, now) → { status: 'loading'|'ready'|'stale'|'failed', passes, retry }`. It loads orbits once through the store, memoizes `findPasses` on place + `fetchedAt` + the hour, and adds clouds.
  - `PassesView({ place, isSample, now, status, passes, advanced, onRetry })`, exported for tests

- [ ] **Step 1: Write the failing tests:**
  - `withClouds` marks the pass at 60% cloud and not the one at 59%.
  - The `PassesView` markup has the title "Space station passes" and the line "See when the station flies over you!".
  - The place line has "(sample)" when `isSample`.
  - The stale note says "Times may be a few minutes off until we can get fresh orbit data."
  - The credit line names CelesTrak, satellite.js and Open-Meteo.
  - `PassesScene` is `aria-hidden`, and the station's centre sits on the arc. Check against the mockup's numbers: arc `M30 128 Q150 14 270 112`, resting point t = 0.64 at (183.6, 68.9) rotated 10.2°.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the page from the mockup's `Page`:
  - `stepped` state for the arrows, and `pickRow` with the scroll rule.
  - With motion, `PassesScene` glides the station along the arc once: `animateMotion` with `rotate="auto"`, ending at its resting point. Still otherwise.
- [ ] **Step 4: Run** `npx vitest run` and `npx oxlint src`. Expected: all pass. No new lint warnings beyond the existing `only-export-components` ones.
- [ ] **Step 5: Check in the Browser pane** at `/starling/tools/passes`, at phone (375), 1024 and 1280 widths.
  - Stepping through every pass keeps the card height the same, as in round 2.
  - Red light, Pause animations, keyboard (Tab to the arrows and rows, Enter), and 200% zoom all work.
  - Reset the viewport afterwards.

### Task 8: Up tonight

**Files:**
- Modify: `src/pages/Tonight.jsx` (call `usePasses(place, now)` and pass `tonightPass(...)` down to the card, and to the panel via the outlet context), `src/components/tonight/UpTonightCard.jsx`, `src/components/uptonight/UpTonightPanel.jsx`
- Test: `src/components/tonight/UpTonightCard.test.jsx` (create if missing), the existing panel test if there is one

**Interfaces:**
- Consumes: `usePasses`, `tonightPass`, `Station` (Task 4).
- Produces: `UpTonightCard` gets an optional `pass` prop (`{ station, time, word }`).

- [ ] **Step 1: Write the failing tests:**
  - With `pass`, the card's first row is the station picture with "ISS flies over" and the note "6:42pm · Very bright", and it still shows at most 4 rows.
  - Without it, the markup is unchanged.
  - The panel shows "The ISS flies over at 6:42pm. Very bright!" with a link "See its path" to `/tools/passes`.
  - The card has no extra link (the whole card is already one link).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run`. Expected: PASS.

### Task 9: Check against Heavens-Above and tune brightness

**Files:**
- Modify: `src/sky/passes/orbitStore.js` (`standard` values only), `src/sky/passes/passSearch.test.js` (the reference table)

- [ ] **Step 1:** In the Browser pane, open Heavens-Above's ISS, Tiangong and Hubble pass lists for Kansas City (lat 39.1, lng −94.58).
- [ ] **Step 2:** Put the live page's passes next to `findPasses` on fresh CelesTrak data (a node one-off in the scratchpad, not committed).
- [ ] **Step 3:** Adjust each station's `standard` until brightness is within 0.5 magnitude on most passes. Record the final values and the date in the spec's "Left to the builder".
- [ ] **Step 4:** Tighten the magnitude check in `passSearch.test.js` to 0.5, then run `npx vitest run`. Expected: PASS.
- [ ] **Step 5:** Update the memory file `space-station-passes.md` (built, uncommitted, the checks done), and tell the user what's ready to commit.
