# Sky map aurora line Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On nights the aurora could reach the visitor's saved home, the Sky map's "Your sky in …" box shows one plain aurora line with a link to the Aurora tool; the unused Aurora layer entry is removed.

**Architecture:** A pure module `src/map/auroraLine.js` turns the Aurora tool's data (`buildData` from `useAuroraData.js`) into a line using the tool's own `makeBlocks`/`firstBlock`/`estimateGrid`/`viewLines`/`judge`, plus a loader that fetches NOAA OVATION, the Kp forecast and home's cloud cover. `AuroraAnswer.jsx` draws it inside `HomeSky` in `ListView.jsx`; `SkyMap.jsx` loads it once per home.

**Tech Stack:** React 19, Vite, Vitest (`renderToStaticMarkup` for components, no DOM library), d3-geo/d3-array (already installed), astronomy-engine.

**Spec:** `docs/superpowers/specs/2026-12-05-sky-map-aurora-line-design.md`

## Global Constraints

- No new npm packages.
- Code style: uppercase section headers (`// SETTINGS`, `// WORDS` …) with two blank lines between sections, no other comments, few CSS classes (reuse `.map-answer-box` rules).
- Copy is exact, with typographic apostrophes: heading `Aurora tonight`; link `Open the Aurora tool` → `/tools/aurora`; note `Starling’s estimate from NOAA’s forecast.`; clouds sentence `Clouds may be in the way here.`
- Lines: eyes Likely `Aurora likely {when}. Look {north}. It could reach high into the sky!`; eyes Possible `Aurora possible {when}, low in the {northern} sky.`; camera only `A phone camera may catch a faint aurora {when}, facing {north}.` `{when}` = `right now` or `around {hourWord(block.mid, home.timeZone)}`; south/southern in the southern hemisphere.
- Show only with a saved home (never the sample place), only for a block labeled `Tonight`, only when eyes or camera is Possible or Likely. Clouds over 75% add the clouds sentence but never hide the line.
- A failed fetch shows nothing, silently. No location in the address bar.
- Other sessions share this checkout: commit only this plan's files with `git commit -- <paths>`; never stash, reset or switch branches. Commits need the user's go-ahead (given with the execution choice). End commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. A home far from any aurora (Singapore, Quito) or on a quiet night → no line and no error. Test in Task 2.
2. NOAA OVATION fetch fails, returns non-OK, or the weather fetch fails → no line for OVATION/Kp failure; line without the clouds sentence for a weather failure. Tests in Task 2.
3. Daytime visit → the line is about tonight's first dark block (estimate grid), and a first dark block that is tomorrow night shows nothing. Tests in Task 2.
4. Home changes while the aurora is loading → the old home's line never shows for the new home. Keyed state + abort in Task 4.
5. Sample place → no aurora fetch at all. Effect guard in Task 4, checked in the review.

---

### Task 1: Remove the Aurora layer entry and point the map spec at the new design

**Files:**
- Modify: `src/map/layers.js` (delete the `aurora` entry)
- Modify: `src/map/layers.test.js:14`, `src/map/mapAddress.test.js:21`, `src/components/map/LayersMenu.test.jsx:26`
- Modify: `docs/superpowers/specs/2026-11-26-map-tool-design.md` (Layers table row, `### Aurora` section, links list, step 4 of "When and how it gets built")
- Add to the commit: the design doc and this plan

**Interfaces:**
- Produces: `LAYERS`/`LINKABLE`/`startLayers` without `aurora`; `?layers=aurora` is ignored.

- [ ] **Step 1: Update the tests first**

`layers.test.js:14` expects `{ lights: true, roads: true, places: true, observatories: true, clouds: false }`. `mapAddress.test.js:21` expects `['clouds']` for `'?layers=clouds,aurora,clouds,lasers,lights'`. Add to `layers.test.js`: `expect(LAYERS.some(layer => layer.id === 'aurora')).toBe(false)`. `LayersMenu.test.jsx:26` stays as it is (still true).

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/map/layers.test.js src/map/mapAddress.test.js`
Expected: FAIL (aurora still present).

- [ ] **Step 3: Delete the `aurora` line from `LAYERS` in `src/map/layers.js`.**

- [ ] **Step 4: Update the map spec**

Layers table: remove the Aurora row. Replace the body of `### Aurora` with one paragraph: "Replaced on 2026-12-05 by an aurora line in the "Your sky in …" box, shown only on nights the aurora could reach home. See `2026-12-05-sky-map-aurora-line-design.md`." Links list: `?layers=clouds` only (drop `?layers=aurora,clouds`). Step 4: "**Aurora line** (replaces the Aurora layer), per `2026-12-05-sky-map-aurora-line-design.md`."

- [ ] **Step 5: Run the map tests**

Run: `npx vitest run src/map src/components/map`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add docs/superpowers/specs/2026-12-05-sky-map-aurora-line-design.md docs/superpowers/plans/2026-12-05-sky-map-aurora-line.md
git commit -m "chore: drop the Sky map's Aurora layer for an aurora line in the Your sky box (design + plan)" -- src/map/layers.js src/map/layers.test.js src/map/mapAddress.test.js docs/superpowers/specs/2026-11-26-map-tool-design.md docs/superpowers/specs/2026-12-05-sky-map-aurora-line-design.md docs/superpowers/plans/2026-12-05-sky-map-aurora-line.md
```

---

### Task 2: The aurora line's words and loader

**Files:**
- Create: `src/map/auroraLine.js`
- Create: `src/map/auroraLine.test.js`
- Modify: `src/sky/useAuroraData.js` (export `SOURCES`)

**Interfaces:**
- Consumes: `buildData(parts, now)` and `SOURCES` from `src/sky/useAuroraData.js`; `estimateGrid` from `src/sky/auroraGrid.js`; `viewLines` from `src/sky/auroraLines.js`; `cloudAt` from `src/sky/auroraPlaces.js`; `makeBlocks`, `firstBlock`, `hourWord`, `sunAltitude` from `src/sky/auroraTimes.js`; `judge` from `src/sky/auroraWords.js`.
- Produces:
  - `AURORA_HEADING = 'Aurora tonight'`, `AURORA_NOTE = 'Starling’s estimate from NOAA’s forecast.'`, `AURORA_TOOL = '/tools/aurora'`
  - `homeWeatherUrl(home) -> string`: `https://api.open-meteo.com/v1/forecast?latitude={lat.toFixed(2)}&longitude={lon.toFixed(2)}&hourly=cloud_cover&forecast_days=2&timezone=GMT`
  - `auroraLine(data, home) -> { text: string } | null` (`data` is `buildData`'s result or null)
  - `loadAuroraLine(home, now, { signal, fetcher = fetch } = {}) -> Promise<{ text } | null>`; rejects only with an `AbortError`.

`auroraLine` follows `AuroraTool.jsx`: blocks = `makeBlocks(data.kpRows, data.now, data.kpNow, home)`; block = the one whose id is `firstBlock(...)`; return null unless `block.night === 'Tonight'`; grid = `data.grid` for now, else `estimateGrid(data.grid, block.kp - data.kpNow, (block.mid - data.forecastTime) / HOUR)`; lines = `viewLines(grid, hemisphere)`; alt = `sunAltitude(block.mid, …)`; eyes/camera = `judge(home.latitude, lines.eyesAt(home.longitude) or cameraAt, alt, null)`; cloud = `cloudAt(data.weather?.[0] ?? null, block.mid)`. Eyes level ≥ 1 picks an eyes line, else camera level ≥ 1 picks the camera line, else null. Append `' Clouds may be in the way here.'` when cloud > 75.

`loadAuroraLine` fetches `SOURCES.ovation`, `SOURCES.kp` and `homeWeatherUrl(home)` in parallel with the signal. A non-OK or failed OVATION or Kp fetch → null; a failed weather fetch → no weather. Then `auroraLine(buildData({ ovation, kp, weather }, now), home)`.

- [ ] **Step 1: Write the failing tests**

Fixtures in the test file:

```js
const DULUTH = { name: 'Duluth', latitude: 46.78, longitude: -92.1, timeZone: 'America/Chicago' }
const HOBART = { name: 'Hobart', latitude: -42.88, longitude: 147.33, timeZone: 'Australia/Hobart' }
const SINGAPORE = { name: 'Singapore', latitude: 1.35, longitude: 103.82, timeZone: 'Asia/Singapore' }
const TROMSO = { name: 'Tromsø', latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }
const NIGHT = new Date('2026-12-06T04:00:00Z')

function ovation(edge, now, value = 20) {
  const coordinates = []
  for (let lon = 0; lon < 360; lon++) for (let lat = -90; lat <= 90; lat++) coordinates.push([lon, lat, Math.abs(lat) >= edge ? value : 0])
  return { 'Forecast Time': now.toISOString(), coordinates }
}
const kpRows = starts => starts.map(time => ({ time_tag: time.replace('Z', ''), kp: 0, noaa_scale: null }))
const weather = (percent, now) => ({ hourly: { time: Array.from({ length: 48 }, (_, i) => new Date(+now - 12 * 3600000 + i * 3600000).toISOString().slice(0, 16)), cloud_cover: Array(48).fill(percent) } })
const line = (home, now, edge, extra = {}) => auroraLine(buildData({ ovation: ovation(edge, now), kp: kpRows([]), ...extra }, now), home)
```

Tests (Duluth at 46.8°: edge 50 → eyes Likely, edge 56 → eyes Possible, edge 60 → camera only, edge 66 → nothing):

```js
test('eyes likely right now', () => expect(line(DULUTH, NIGHT, 50)).toEqual({ text: 'Aurora likely right now. Look north. It could reach high into the sky!' }))
test('eyes possible right now', () => expect(line(DULUTH, NIGHT, 56).text).toBe('Aurora possible right now, low in the northern sky.'))
test('camera only', () => expect(line(DULUTH, NIGHT, 60).text).toBe('A phone camera may catch a faint aurora right now, facing north.'))
test('too far north shows nothing', () => expect(line(DULUTH, NIGHT, 66)).toBeNull())
test('a home near the equator shows nothing', () => expect(line(SINGAPORE, new Date('2026-12-05T15:00:00Z'), 50)).toBeNull())
test('southern homes look south', () => expect(line(HOBART, new Date('2026-12-05T14:00:00Z'), 35).text).toBe('Aurora likely right now. Look south. It could reach high into the sky!'))
test('heavy clouds add a sentence but keep the line', () => expect(line(DULUTH, NIGHT, 56, { weather: weather(90, NIGHT) }).text).toBe('Aurora possible right now, low in the northern sky. Clouds may be in the way here.'))
test('light clouds add nothing', () => expect(line(DULUTH, NIGHT, 56, { weather: weather(40, NIGHT) }).text).toBe('Aurora possible right now, low in the northern sky.'))
```

Daytime and darkness:

```js
const DAY = new Date('2026-12-05T20:00:00Z')
test('in the afternoon the line is about tonight’s first dark block', () => {
  const data = buildData({ ovation: ovation(30, DAY, 50), kp: kpRows(['2026-12-06T00:00:00Z', '2026-12-06T03:00:00Z']) }, DAY)
  expect(auroraLine(data, DULUTH).text).toBe('Aurora likely around 7:30pm. Look north. It could reach high into the sky!')
})
test('a first dark block tomorrow night shows nothing', () => {
  const data = buildData({ ovation: ovation(30, DAY, 50), kp: kpRows(['2026-12-07T00:00:00Z']) }, DAY)
  expect(auroraLine(data, DULUTH)).toBeNull()
})
test('midnight sun shows nothing', () => {
  const june = new Date('2026-06-21T22:00:00Z')
  expect(auroraLine(buildData({ ovation: ovation(50, june), kp: kpRows(['2026-06-22T00:00:00Z', '2026-06-22T03:00:00Z']) }, june), TROMSO)).toBeNull()
})
test('no data shows nothing', () => expect(auroraLine(null, DULUTH)).toBeNull())
```

Loader (a fake `fetcher(url)` returning `{ ok, json: async () => body }` by URL; record the URLs it was called with):

```js
test('loads OVATION, Kp and home clouds and returns the line', async () => { /* NIGHT, edge 50 → Likely text; urls include SOURCES.ovation, SOURCES.kp, homeWeatherUrl(DULUTH) */ })
test('homeWeatherUrl asks for one point, two days, GMT', () => expect(homeWeatherUrl(DULUTH)).toBe('https://api.open-meteo.com/v1/forecast?latitude=46.78&longitude=-92.10&hourly=cloud_cover&forecast_days=2&timezone=GMT'))
test('a failed OVATION fetch gives null', async () => { /* ovation ok:false → resolves null */ })
test('a failed Kp fetch gives null', async () => { /* kp rejects with TypeError → resolves null */ })
test('a failed weather fetch still gives the line without clouds', async () => { /* weather rejects → Likely text, no clouds sentence */ })
test('an abort rejects with AbortError', async () => { /* fetcher rejects with new DOMException('', 'AbortError') → rejects, name AbortError */ })
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/map/auroraLine.test.js`
Expected: FAIL ("Failed to resolve import ./auroraLine.js").

- [ ] **Step 3: Export `SOURCES` from `src/sky/useAuroraData.js` and write `src/map/auroraLine.js` (sections: SETTINGS, WORDS, LINE, LOADING)**

If the 7:30pm test lands on a different block time, check the block with `makeBlocks` and fix the test's expected time to the real `block.mid`, not the code.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run src/map/auroraLine.test.js src/sky`
Expected: PASS (the Aurora tool's own tests still pass).

- [ ] **Step 5: Commit**

```bash
git add src/map/auroraLine.js src/map/auroraLine.test.js
git commit -m "feat: work out the Sky map's aurora line from the Aurora tool's own answer" -- src/map/auroraLine.js src/map/auroraLine.test.js src/sky/useAuroraData.js
```

---

### Task 3: Show the line in the Your sky box

**Files:**
- Create: `src/components/map/AuroraAnswer.jsx`
- Create: `src/components/map/AuroraAnswer.test.jsx`
- Modify: `src/components/map/ListView.jsx` (`ListView` and `HomeSky` take `aurora`)

**Interfaces:**
- Consumes: `AURORA_HEADING`, `AURORA_NOTE`, `AURORA_TOOL` from Task 2.
- Produces: `<AuroraAnswer line={{ text }} />`; `ListView` prop `aurora` (`{ text } | null`, default null).

`AuroraAnswer` returns a fragment, mirroring `CloudAnswer`: `<h3>Aurora tonight</h3>`, `<p className="map-answer">{line.text}</p>`, a router `<Link to="/tools/aurora">Open the Aurora tool</Link>` as a direct child of the box (so `.map-answer-box > a` gives it the 44 px target), and `<small>{AURORA_NOTE}</small>`. `HomeSky` renders it after the `.map-step` line and before `CloudAnswer`, only when `aurora` is truthy. No new CSS.

- [ ] **Step 1: Write the failing tests** (`renderToStaticMarkup` inside `MemoryRouter`, like `CloudAnswer.test.jsx`)

```js
test('the line shows its heading, sentence, tool link and note', () => {
  const html = draw({ text: 'Aurora possible right now, low in the northern sky.' })
  expect(html).toContain('<h3>Aurora tonight</h3>')
  expect(html).toContain('<p class="map-answer">Aurora possible right now, low in the northern sky.</p>')
  expect(html).toContain('<a href="/tools/aurora">Open the Aurora tool</a>')
  expect(html).toContain('<small>Starling’s estimate from NOAA’s forecast.</small>')
})
test('the Your sky box shows the aurora above the clouds', () => {
  const html = drawList({ aurora: { text: 'Aurora likely right now.' }, clouds: null })
  expect(html.indexOf('Aurora tonight')).toBeGreaterThan(html.indexOf('8 of 9'))
  expect(html.indexOf('Aurora tonight')).toBeLessThan(html.indexOf('Clouds tonight'))
})
test('no aurora line, no aurora heading', () => expect(drawList({ aurora: null })).not.toContain('Aurora tonight'))
test('the sample place never shows it', () => expect(drawList({ isSample: true, aurora: { text: 'Aurora likely right now.' } })).not.toContain('Aurora tonight'))
```

(`drawList` as in `CloudAnswer.test.jsx`, St. Louis home, `homeStep={8}`.)

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run src/components/map/AuroraAnswer.test.jsx`
Expected: FAIL (missing module).

- [ ] **Step 3: Write `AuroraAnswer.jsx` (section `// AURORA ANSWER`) and pass `aurora` through `ListView` → `HomeSky`.**

- [ ] **Step 4: Run the map component tests**

Run: `npx vitest run src/components/map`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/map/AuroraAnswer.jsx src/components/map/AuroraAnswer.test.jsx
git commit -m "feat: show the aurora line in the Sky map's Your sky box" -- src/components/map/AuroraAnswer.jsx src/components/map/AuroraAnswer.test.jsx src/components/map/ListView.jsx
```

---

### Task 4: Load it on the Sky map and check it in the browser

**Files:**
- Modify: `src/pages/SkyMap.jsx`

**Interfaces:**
- Consumes: `loadAuroraLine` from Task 2; `ListView`'s `aurora` prop from Task 3.

State `const [aurora, setAurora] = useState({ key: null, line: null })`. One effect on `[placeKey]`: return early when `isSample`; otherwise `loadAuroraLine(place, new Date(), { signal })` with an `AbortController`, `setAurora({ key: placeKey, line })` only if not aborted, swallow errors; abort on cleanup. Pass `aurora={aurora.key === placeKey ? aurora.line : null}` to `ListView`. It does not depend on any layer.

- [ ] **Step 1: Wire it up as above.**

- [ ] **Step 2: Run the full suite and lint**

Run: `npm test && npx oxlint src/map src/components/map src/pages/SkyMap.jsx`
Expected: all tests pass; no new oxlint warnings in the touched files.

- [ ] **Step 3: Browser check against the dev server**

With a saved home, open `/map`. Check that the Network panel has one request each for `ovation_aurora_latest.json`, `noaa-planetary-k-index-forecast.json` and the one-point Open-Meteo `cloud_cover` call, and that the console has no errors. With the sample place, there should be no aurora requests. To see the line itself on a quiet night, temporarily set a far-north home (for example Fairbanks, after dark there). Take a screenshot of the box with the line for the user, then put the home back.

- [ ] **Step 4: Commit**

```bash
git commit -m "feat: load the aurora line once per home on the Sky map" -- src/pages/SkyMap.jsx
```
