# Almanac Tool Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `/tools/almanac`: Day, Month and Year views of every Sun, Moon and planet rise, set and twilight time for any date (1900–2100) and any place, as approved in the mockup.

**Architecture:** Pure calculation modules in `src/sky/almanac/` (dates, events, words, month table, year, share link), each tested with Vitest. React pieces in `src/components/almanac/` render them; `src/pages/Almanac.jsx` holds the state (date, view, topic, place) and keeps the page address in sync. The approved mockup `mockups/tool-almanac.jsx` + `.html` is the reference for markup, wording and CSS, and most of its functions move over nearly as they are.

**Tech Stack:** React 19, React Router, astronomy-engine (already installed), Vitest + Testing Library, plain CSS with theme tokens.

**Spec:** `docs/superpowers/specs/2026-11-26-almanac-tool-design.md`. Mockup: `mockups/tool-almanac.html` / `.jsx` (approved 2026-12-02).

## Global Constraints

- Code style: uppercase section headers (`// SETTINGS`, `/* CONTROLS */`), several blank lines between sections, no other comments, only needed classes.
- No new packages, data downloads or keys. Everything is computed by astronomy-engine in the browser.
- Dates are limited to 1900-01-01 through 2100-12-31.
- Times are shown in the chosen place's time zone, as `7:13am` (always with minutes, never "noon" or "midnight" in tables).
- Calendar days run midnight to midnight local time. A row's times are all events of that calendar day.
- The Almanac's own place never calls `setPlace`, is never saved, and only goes into the address when it was picked inside the Almanac.
- Every visual has a text equivalent; touch targets ≥ 44px; colors come from theme tokens, so red light works.
- Shared folder: other sessions edit this checkout. Touch only the files named here; re-read `src/App.jsx` and `src/components/tools/toolList.js` just before editing them. Commit nothing (the user commits).
- "Show details" uses the site-wide `mode` setting (`useSettings().mode === 'advanced'`, `setMode`) like Sky colors and Printable charts, instead of the spec's separate `starling.almanac` key, so there is only one detail switch across Starling. *(Claude's call during planning; the user can reverse it.)*

## Review Focus

1. **Clock-change days** (Nov 1 and Mar 8, 2026 in Kansas City): the day is 25 or 23 hours long. Expect correct local times, the "Clocks go back an hour today." note, and a Month row note.
2. **Polar places** (Tromsø, 69.65°N): Sun up all day in June, down all day in December, no astronomical night in summer. Expect "No sunrise today" / "Up all day"-style words, never a crash or `NaN`.
3. **Moon with no rise or no set that day**: expect "No moonrise today" / "No moonset today".
4. **The 1900 and 2100 limits**: arrows and the picker can't go past them; an address with `date=1850-01-01` falls back to today.
5. **A shared link with a searched place**: opens that place without saving it; a link with no place opens the visitor's home place.

---

### Task 1: Dates and events

**Files:**
- Create: `src/sky/almanac/days.js`, `src/sky/almanac/events.js`
- Test: `src/sky/almanac/days.test.js`, `src/sky/almanac/events.test.js`

**Interfaces:**
- Produces (`days.js`): `keyOf(d) → 'YYYY-MM-DD'`, `fromKey(key) → {year, month, day} | null` (null when malformed or outside 1900–2100), `addDays(d, n)`, `addMonths(d, n)` (day becomes 1), `daysIn(year, month)`, `localMidnight(d, timeZone) → Date`, `bounds(d, timeZone) → {start, end}`, `noonOf(d, timeZone) → Date`, `todayOf(timeZone) → d`, `clockShift(d, timeZone) → 'back' | 'forward' | null`, `MIN = '1900-01-01'`, `MAX = '2100-12-31'`.
- Produces (`events.js`): `bodyDay(place, body, d) → {rise, set, top: {time, alt, az} | null, riseAz, setAz}`, `sunDay(place, d) → bodyDay fields + {astroDawn, nauticalDawn, civilDawn, blueDawn, goldenEnds, goldenBegins, blueDusk, civilDusk, nauticalDusk, astroDusk, length}`, `nightOf(place, d) → {night, dark, moonless, moonlessTotal}`, `sunBands(place, d) → [{id, from, to}]` (ids `day|civil|nautical|astro|night`), `upRuns(place, body, d) → [{from, to}]`, `planetFacts(place, body, date) → {note, mag, constellation, elongation}`, `BODIES`, `PLANETS`. All results cached by `latitude,longitude,timeZone,body,key`.

- [ ] **Step 1: Write failing tests**

`days.test.js`: `localMidnight({year:2026,month:11,day:1}, 'America/Chicago')` → `2026-11-01T05:00:00Z`; `bounds` of that day is 25 hours; `clockShift` is `'back'` for 2026-11-01, `'forward'` for 2026-03-08, `null` for 2026-11-26; `fromKey('1850-01-01')` and `fromKey('nonsense')` are `null`; `addMonths({2026,1,31}, 1)` → `{2026,2,1}`.

`events.test.js` (place = `SAMPLE_PLACE`, reference values from timeanddate's Kansas City November 2026 table, each within 1 minute): Nov 26 sunrise 7:13am, sunset 4:57pm, astro dawn 5:39am, nautical dawn 6:11am, civil dawn 6:44am, civil dusk 5:26pm, nautical dusk 5:59pm, astro dusk 6:31pm. Tromsø (69.65, 18.96, `Europe/Oslo`): 2026-06-21 `sunDay` has `rise === null && set === null`, and `sunBands` is one `day` run; 2026-12-21 `sunBands` has no `day` run. `bodyDay` for the Moon on a date with no moonrise returns `rise: null` (find one from Month view data, e.g. 2026-11-02 per the mockup).

- [ ] **Step 2: Run `npx vitest run src/sky/almanac` — expect failures (modules missing)**

- [ ] **Step 3: Implement both files**, moving the mockup's DATES and CALCULATIONS sections over with `place` / `timeZone` passed in instead of the mockup's constants. `bodyDay` searches with `SearchRiseSet` (limit 1.1 days, kept only inside `[start, end)`) and `SearchHourAngle(body, observer, 0, start, 1)`; twilights with `SearchAltitude` at −18/−12/−6/−4/+6. `nightOf` uses `buildNight(place, 0, noonOf(d))`, `darkSpan`, `moonlessWindows`.

- [ ] **Step 4: Run tests — expect PASS**

---

### Task 2: Words, month table, year data and share link

**Files:**
- Create: `src/sky/almanac/words.js`, `src/sky/almanac/month.js`, `src/sky/almanac/year.js`, `src/sky/almanac/share.js`
- Test: one `.test.js` beside each

**Interfaces:**
- Consumes: Task 1.
- Produces (`words.js`): `time(date, timeZone) → '7:13am' | null`, `span(from, to, timeZone)`, `lengthWords(ms, details)` (`'9 hr 44 min'` / `'9h 44m 04s'`), `changeWords(ms, details)` (`'About the same'` under 30 s, else `'2 min shorter'`; details `'1 min 27 s shorter'`), `flipNote(info, timeZone)` (`'Sets first, rises again tonight'` when the rise is 3pm or later, `'Sets first, rises again later'` otherwise, `null` when not flipped), `missingWords(kind, body)` (`'No sunrise today'`, `'No moonset today'`, `'Doesn’t rise today'`, `'Doesn’t set today'`), `brightness(mag)` (`Dazzling` < −2, `Very bright` < 0, `Bright` < 2, `Faint` < 6, else `Telescope only`), `zoneWords(date, timeZone)` (`'Central Standard Time'`).
- Produces (`month.js`): `TOPICS` (`sun, twilight, night, moon, planets` with names), `monthTable(place, topic, planet, d, details) → {title, groups?, columns, rows: [{day, cells: [{main, sub?, angle?}]}]}`, `toCsv(table) → string` (header row + one row per day, `main` values, quoted when they contain commas).
- Produces (`year.js`): `yearDays(place, year) → [{d, sun}]`, `segments(sun, timeZone) → [{id, from, to}]` in minutes 0–1440, `yearSummary(place, days) → {longest, shortest, months: [{name, rise, set, length, full}]}`, `yearCsv(place, days)`.
- Produces (`share.js`): `readAddress(search, todayKey) → {date, view, topic, planet, place | null}` (unknown values fall back to `day` / `sun` / `Jupiter` / today), `writeAddress(state) → '?date=…&view=…'` (adds `topic`, `planet` only in Month, and `name, region, country, lat, lon, tz` only when `state.place` is set).

- [ ] **Step 1: Write failing tests** — exact strings above; `monthTable(SAMPLE_PLACE, 'twilight', null, {2026,11,1}, false)` has 30 rows, 6 columns and groups `Morning`/`Evening`; `toCsv` of a cell `'6:32pm–5:49am, 6:59pm'` is quoted; `segments` for Nov 26 Kansas City starts with `night` at 0 and ends with `night` at 1440; `yearSummary` 2026 longest day is Jun 21; `readAddress('?date=1850-01-01', '2026-12-02').date === '2026-12-02'`; `writeAddress` with no place has no `lat`.
- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement**, moving the mockup's WORDS, `monthTable`, `yearData`/`segments` and the year summary logic.
- [ ] **Step 4: Run — expect PASS**

---

### Task 3: Day view components

**Files:**
- Create: `src/components/almanac/DayStrip.jsx`, `BodyIcon.jsx`, `RiseSetTable.jsx`, `TwilightCard.jsx`, `NightCard.jsx`, `ComingCard.jsx`, `DayView.jsx`, `Almanac.css`
- Test: `src/components/almanac/DayView.test.jsx`

**Interfaces:**
- Consumes: Tasks 1–2; `MoonIcon`, `PlanetIcon` from `sky-icons/planets.jsx`.
- Produces: `<DayView place d details isToday isHome />`. `isHome` and "within 7 days" decide the "See the forecast on Tonight" link (`/tonight`); Coming up links to `/calendar`.

- [ ] **Step 1: Write failing tests** — renders a table with caption "Rise, highest and set times on November 26, 2026" and 9 body rows; the Sun row shows `7:13am` (±1 min allowed via regex); with `details` the Mars row shows "from the Sun"; Tromsø on 2026-06-21 shows "No sunrise today"-style text and no `NaN`; the strip is `aria-hidden`.
- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement** from the mockup's ICONS, DAY STRIP, DAY VIEW sections and the matching CSS (strip, band key, day grid + pair, rise table incl. phone stacking with `data-label`, rows, extra facts as nowrap phrases, `text-wrap: pretty`). Use `.visually-hidden`. Wrap nothing in `<section>` (global section padding).
- [ ] **Step 4: Run — expect PASS**

---

### Task 4: Month and Year views

**Files:**
- Create: `src/components/almanac/MonthView.jsx`, `YearView.jsx`, `YearPicture.jsx`, `useYear.js`
- Test: `src/components/almanac/MonthView.test.jsx`, `YearPicture.test.jsx`

**Interfaces:**
- Consumes: Task 2; `<BodyIcon>`, `<BandKey>` from Task 3.
- Produces: `<MonthView place d details topic planet onTopic onPlanet onOpenDay />`, `<YearView place d details onPick onOpenDay />`. `useYear(place, year) → {days, ready}` computes one month per `setTimeout` tick and caches by place + year. Download CSV builds a Blob from `toCsv` / `yearCsv` named `starling-almanac-<place>-<YYYY-MM>.csv`; Print calls `window.print()`.

- [ ] **Step 1: Write failing tests** — topic chips are `aria-pressed`; choosing Planets shows the seven planet chips; today's row has class `today`; Nov 1, 2026 row says "Clocks go back"; clicking a date calls `onOpenDay` with that day. YearPicture: ArrowRight calls `onPick` with the next day, PageDown with +30, Enter calls `onOpen`; it has `role="img"` and an aria-label naming the year.
- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement** from the mockup's MONTH VIEW and YEAR VIEW. The year picture shows the months that are ready and fills in as the rest arrive.
- [ ] **Step 4: Run — expect PASS**

---

### Task 5: Page, controls, place picker, address, route and tile

**Files:**
- Create: `src/pages/Almanac.jsx`, `src/components/almanac/AlmanacControls.jsx`, `src/components/almanac/PlacePicker.jsx`, `src/components/tools/AlmanacScene.jsx`
- Modify: `src/App.jsx` (lazy import + `<Route path="tools/almanac" element={<Almanac />} />` beside the other tools), `src/components/tools/toolList.js` (almanac `ready: true, Scene: AlmanacScene`)
- Test: `src/pages/Almanac.test.jsx`

**Interfaces:**
- Consumes: Tasks 1–4; `usePlace`, `useSettings`, `ToolTitle`, `searchPlaces`.
- Produces: the page. State: `d`, `view`, `topic`, `planet`, `picked` (place or null). Shown place = `picked ?? home`. The address is kept in sync with `writeAddress` via `useSearchParams` (replace, not push).

- [ ] **Step 1: Write failing tests** — at `/tools/almanac?date=2026-11-26`, the title "Thursday, November 26, 2026" shows; Next day → "Friday, November 27, 2026" and the Next button's position doesn't depend on the title (it comes before the `h2` in the DOM); Today returns to today; the Month view tab shows "Sun in November 2026"; `?lat=69.65&lon=18.96&tz=Europe/Oslo&name=Tromsø` shows "Tromsø" and "Back to my place", and `setPlace` is never called; the Show details switch calls `setMode('advanced')`; `?date=2101-01-01` shows today.
- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement.** Title row uses `ToolTitle` ("Almanac") with the lede "Every rise, set and twilight time, for any date and any place." Controls follow the mockup: place + Change place (+ Back to my place), Show details switch; Today ‹ › then the title (long on wide screens, short on phones), date input (min/max), Day/Month/Year group; zone line plus clock-change and pre-1970 notes. `PlacePicker` is a small `<dialog>` with a search box and result buttons using `searchPlaces` (same messages as `PlaceDialog`). Copy link uses `navigator.clipboard.writeText(location.href)` and says "Link copied". `AlmanacScene` is the mockup's option B (`ScenePaths`). Print CSS in `Almanac.css` (`@media print`: hide header, footer, controls and buttons; dark ink on white).
- [ ] **Step 4: Run all tests and lint**

Run: `npx vitest run` and `npm run lint`
Expected: all pass, zero lint warnings.

---

### Task 6: Browser check

- [ ] Load `/tools`, `/tools/almanac` (Day, details on and off, Month each topic, Year), `/tonight` and `/` in the preview at 1280px and 375px, plus red light. No console errors, no sideways page scroll on phones, the arrows stay put while stepping, Tromsø June and December look sane, CSV downloads open in a spreadsheet.
- [ ] Update the memory note `tool-almanac.md` and tell the user what to commit.
