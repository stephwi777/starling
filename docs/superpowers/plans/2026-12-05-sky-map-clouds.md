# Sky Map Clouds Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the Clouds layer to the Sky map (`/map`): real NOAA satellite photos of the last 3 hours drawn as Snow-colored tiles (near home by default, worldwide on request), a timeline to step and play them, faded markers under cloud, and a plain sentence plus hour-by-hour list about tonight's clouds at home.

**Architecture:** Pure modules do the math, the URLs, the photo times, the forecast grid and the words, each unit-tested in Node. One browser-only module (`cloudTiles.js`, like `lightTiles.js`) registers a MapLibre protocol that fetches NOAA pictures, blends and recolors them. The cloud sources and layers go into the map style declaratively through `starlingStyle(…, { clouds })`, so `setStyle(style, { diff: true })` keeps them across style changes. React components show the sentence inside `HomeSky`, the switch and choice in the Layers menu, and the timeline in `.map-bottom-bar`.

**Tech Stack:** React 19, Vite, Vitest (Node, `renderToStaticMarkup`), MapLibre GL 6.20, NOAA nowCOAST WMS, Open-Meteo.

**Spec:** `docs/superpowers/specs/2026-12-05-sky-map-clouds-design.md` (approved 2026-12-05). Working prototype: `mockups/tool-map-clouds.jsx` (functions named below are a starting point, not something to copy whole).

## Global Constraints

- Test command: `npx vitest run --exclude ".claude/**" --maxWorkers=4 <paths>`. Full suite: the same without paths. Two calendar tests sometimes time out under load; rerun them alone before calling it a failure.
- Lint: `npx oxlint src` must stay clean.
- No new npm packages. No downloads.
- Code style: uppercase `// SECTION` headers, several blank lines between sections (match neighbouring files), no other comments, as few CSS classes as possible.
- The address bar never contains the home location. `Near you` / `Worldwide` is not in the link; it starts at Near you.
- No St. Louis favouritism: every rule works for any home on Earth. Miles in the US, UK, Liberia and Myanmar (`usesMiles(country)` in `src/map/spotWords.js`), kilometers elsewhere; the 150-mile reach reads "240 km".
- Never put the user's name or email in any request.
- Don't touch other sessions' files: `src/components/tools/toolList.js` and its test, `src/pages/StarDome.jsx` and its test, `src/pages/Tools.test.jsx`, anything under `src/sky/learn/`, `src/components/learn/`, `src/pages/Learn*`, and the Learn spec/plan/mockup.
- Commits: only with the user's go-ahead for this run. Stage files by name (`git add <paths>`), never `-A` or `.`. Never stash, reset or switch branches. Message: one long sentence, ending with a blank line and `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Exact copy (from the spec): "Clouds tonight"; "Clouds here tonight, hour by hour"; "Weather data by Open-Meteo.com"; "Clouds: NOAA nowCOAST"; "Latest satellite photo of clouds" / "Satellite photo of clouds"; "Taken at 4:58pm · 8 minutes ago"; "Earlier photo", "Play the last 3 hours", "Pause", "Later photo"; slider label "Photo time"; ends "3 hours ago" / "Now"; Layers options "Near you" / "Worldwide"; legend "Show clouds near you (150 miles) or worldwide"; "Get directions"; "Check it's open at night before you go."; the sentence table in the spec's "The panel" section. Curly apostrophes (’) as elsewhere on the site.
- Numbers from the spec: sharp area west −179.5, east −50.75, south 10.91, north 50.4; handover 2°; world edge 72.7° fading over 5°; ring 150 miles fading over 15 miles; blocks z2 for tiles ≤ z4, z4 deeper, 1024 px + 12.5% overlap; tiles 256 px, source maxzoom 8; 13 sharp frames 15 minutes apart; markers fade at cloudiness ≥ 0.35 to 35%; cloud alpha = cloudiness × 0.9; clear = under 40% cloud in full darkness; a named place needs a 2-hour clear run; up to 3 candidates double-checked; grid 64 points, ±2.8° latitude.

## Review Focus

1. **NOAA times fail or one layer is empty** (GetCapabilities 500, empty `<Dimension>`): the map shows no cloud layers and the timeline says the photos didn't load; the sentence and hour-by-hour still work. Pinned in Task 2 (`photoFrames` fallbacks) and Task 9 (timeline with no frames).
2. **A home near the date line or far north** (Fiji, Tromsø, Fairbanks): grid longitudes wrap into −180…180, the span never exceeds 180°, the ring and ring test work across ±180. Pinned in Task 1 (`ringLine`, `tileTouchesRing`) and Task 5 (`gridPoints`).
3. **Never fully dark tonight** (high-latitude summer): the sentence is "It doesn’t get fully dark tonight." and the hour-by-hour section is left out instead of showing an empty table. Pinned in Task 4 and Task 7.
4. **A home in a kilometer country**: "within 240 km", "240 km" in the legend, distances in km in the named-place sentence. Pinned in Task 4 and Task 8.
5. **A candidate place's own forecast fails or disagrees with the grid, or the visitor leaves mid-check**: that candidate is skipped and the next one tried (up to 3); an aborted check never sets state or shows "couldn't get the forecast". Pinned in Task 6.

---

### Task 1: Cloud tile math (and commit the Layers polish already in the tree)

**Files:**
- Create: `src/map/cloudMath.js`, `src/map/cloudMath.test.js`
- Commit alongside (already written and tested, uncommitted): `src/components/map/LayersMenu.jsx`, `src/components/map/LayersMenu.test.jsx`, `src/components/map/ListView.jsx`, `src/components/map/MapPanel.css`, `src/components/map/MapPanel.test.jsx`, `src/map/layers.js`, `docs/superpowers/specs/2026-12-05-sky-map-clouds-design.md`, `docs/superpowers/plans/2026-12-05-sky-map-clouds.md`, `mockups/tool-map-clouds.html`, `mockups/tool-map-clouds.jsx`

**Interfaces:**
- Produces (all pure, from `src/map/cloudMath.js`):
  - constants `TILE = 256`, `SHARP_AREA = { west: -179.5, east: -50.75, south: 10.91, north: 50.4 }`, `HANDOVER = 2`, `WORLD_EDGE = 72.7`, `POLE_FADE = 5`, `REACH_MILES = 150`, `RING_FADE = 15`, `BLOCK_PIXELS = 1024`, `BLOCK_MARGIN = 0.125`, `NO_DATA = 255`, `CLOUDY = 0.35`
  - `ease(t: number): number` (smoothstep, clamped 0–1)
  - `cloudiness(gray: number): number` = `ease((gray / 255 - 0.45) / 0.4)`
  - `mercX(lon)`, `mercY(lat)`, `lonOf(mx)`, `latOf(my)` (EPSG:3857 metres, R = 6378137)
  - `tileBox(z, x, y): [west, south, east, north]` in metres
  - `milesBetween(a: {latitude, longitude}, b): number` (great circle)
  - `sharpWeight(lat, lon): number` = `ease(inward distance to SHARP_AREA edge / HANDOVER)`
  - `poleFade(lat): number` = `ease((WORLD_EDGE - |lat|) / POLE_FADE)`
  - `ringFade(home, point): number` = `ease((REACH_MILES - milesBetween) / RING_FADE)`
  - `tileTouchesRing(home, z, x, y): boolean` (nearest point of the tile to home is within REACH_MILES; handles tiles across ±180 by also testing home shifted ±360°)
  - `sharpCover(z, x, y): 'none' | 'edge' | 'all'` ('all' = tile wholly more than HANDOVER inside SHARP_AREA)
  - `blockLevel(z): 2 | 4`; `blockBox(bz, bx, by): { core, outer, margin }`; `blockKeys(z, box): { bz, bx, by }[]` (the mockup's `blocksFor` without fetching)
  - `sampleBlock(block, mx, my): number | null` (bilinear over `block.clouds: Uint8Array`, 0–254 → 0–1, `NO_DATA` skipped); `blockShare(block, mx, my): number`; `worldAt(blocks, mx, my): number | null`
  - `mixPixel({ close, now, later, blend, lat, lon, allSharp }): number` — the per-pixel rule below
  - `tileSpot(z, lon, lat): { x, y, index }` (tile column/row and pixel index into a 256×256 tile)
  - `ringLine(home, miles = REACH_MILES, steps = 128): [lon, lat][]` (closed ring; longitudes unwrapped so the line doesn't jump across the map at ±180)

- [ ] **Step 1: Write the failing tests** in `src/map/cloudMath.test.js`:

```js
test('cloudiness is 0 for warm ground and 1 for cold cloud tops', () => {
  expect(cloudiness(100)).toBe(0)
  expect(cloudiness(230)).toBe(1)
  expect(cloudiness(165)).toBeGreaterThan(0.3)
})

test('tileBox of tile 0/0/0 is the whole Mercator square', () => {
  const [west, south, east, north] = tileBox(0, 0, 0)
  expect(east - west).toBeCloseTo(2 * Math.PI * 6378137)
  expect(north).toBeCloseTo(-south)
})

test('sharpWeight is 1 deep inside the sharp area, 0 on its north edge', () => {
  expect(sharpWeight(38.6, -90.2)).toBe(1)
  expect(sharpWeight(50.4, -100)).toBe(0)
  expect(sharpWeight(49.4, -100)).toBeCloseTo(0.5)
})

test('poleFade fades the worldwide picture over its last 5 degrees', () => {
  expect(poleFade(60)).toBe(1)
  expect(poleFade(-72.7)).toBe(0)
})

test('ringFade fades cloud over the last 15 miles of the ring', () => {
  const home = { latitude: 38.63, longitude: -90.2 }
  expect(ringFade(home, home)).toBe(1)
  expect(ringFade(home, { latitude: 38.63 + 151 / 69.05, longitude: -90.2 })).toBe(0)
})

test('tileTouchesRing skips tiles wholly outside the ring', () => {
  const home = { latitude: 38.63, longitude: -90.2 }
  expect(tileTouchesRing(home, 6, 15, 24)).toBe(true)
  expect(tileTouchesRing(home, 6, 40, 24)).toBe(false)
})

test('tileTouchesRing works across the date line', () => {
  const fiji = { latitude: -17.8, longitude: 179.9 }
  const [x, y] = [0, Math.floor(((1 - Math.log(Math.tan(Math.PI / 4 + (-17.8 * Math.PI) / 360)) / Math.PI) / 2) * 64)]
  expect(tileTouchesRing(fiji, 6, x, y)).toBe(true)
})

test('blockKeys uses zoom-2 blocks up to tile zoom 4 and zoom-4 blocks deeper', () => {
  expect(blockKeys(3, tileBox(3, 2, 3)).every(key => key.bz === 2)).toBe(true)
  expect(blockKeys(6, tileBox(6, 15, 24)).every(key => key.bz === 4)).toBe(true)
})

test('blockKeys includes the neighbour whose overlap reaches the tile', () => {
  const keys = blockKeys(6, tileBox(6, 15, 24))
  expect(keys.length).toBeGreaterThan(1)
})

test('sampleBlock skips no-data pixels and returns null when all are missing', () => {
  const block = { ...blockBox(2, 1, 1), width: 2, height: 2, clouds: Uint8Array.from([NO_DATA, NO_DATA, NO_DATA, NO_DATA]) }
  expect(sampleBlock(block, 0, 0)).toBe(null)
})

test('worldAt crossfades two overlapping blocks instead of switching', () => {
  // two blocks with flat values 0 and 254 that overlap: a point in the overlap gets a value strictly between 0 and 1
})

test('mixPixel uses the sharp photo inside, the world picture outside, and blends in the handover band', () => {
  expect(mixPixel({ close: 0.8, now: 0.2, later: 0.2, blend: 0, lat: 38, lon: -90, allSharp: true })).toBe(0.8)
  expect(mixPixel({ close: null, now: 0.2, later: 0.6, blend: 0.5, lat: 55, lon: 10, allSharp: false })).toBeCloseTo(0.4)
  const edge = mixPixel({ close: 1, now: 0, later: 0, blend: 0, lat: 49.4, lon: -100, allSharp: false })
  expect(edge).toBeGreaterThan(0.2)
  expect(edge).toBeLessThan(0.8)
})

test('mixPixel fades the world picture out near its polar edge', () => {
  expect(mixPixel({ close: null, now: 1, later: 1, blend: 0, lat: 72, lon: 10, allSharp: false })).toBeLessThan(0.2)
})

test('tileSpot finds the tile and pixel under a point', () => {
  const { x, y, index } = tileSpot(0, 0, 0)
  expect([x, y]).toEqual([0, 0])
  expect(index).toBe(128 * 256 + 128)
})

test('ringLine is closed and 150 miles from home all round', () => {
  const home = { latitude: 64.8, longitude: -147.7 }
  const line = ringLine(home)
  expect(line[0]).toEqual(line.at(-1))
  line.forEach(([longitude, latitude]) => expect(milesBetween(home, { latitude, longitude })).toBeCloseTo(150, 0))
})

test('ringLine near the date line does not jump across the map', () => {
  const line = ringLine({ latitude: -17.8, longitude: 179.9 })
  line.slice(1).forEach(([lon], i) => expect(Math.abs(lon - line[i][0])).toBeLessThan(10))
})
```

Fill in the `worldAt` test body: build two blocks with `blockBox(4, 3, 5)` and `blockBox(4, 4, 5)`, each `width = height = 4` with every pixel 0 and 254 respectively, and sample a point on their shared core edge; expect `> 0.2` and `< 0.8`.

- [ ] **Step 2: Run them and watch them fail**

Run: `npx vitest run --exclude ".claude/**" --maxWorkers=4 src/map/cloudMath.test.js`
Expected: FAIL, "Failed to resolve import ./cloudMath.js".

- [ ] **Step 3: Implement `src/map/cloudMath.js`** with the signatures above. Port `ease`, `tileBox`, `sharpWeight`, `blockLevel`, `blockBox`, `sampleBlock`, `blockShare`, `worldAt` from the mockup. `mixPixel`:

```js
const wide = (now + (later - now) * blend) * poleFade(lat)
if (close === null) return wide
if (allSharp) return close
const weight = sharpWeight(lat, lon)
return close * weight + wide * (1 - weight)
```

- [ ] **Step 4: Run them and watch them pass** (same command). Expected: PASS.

- [ ] **Step 5: Commit** (with the user's go-ahead) `src/map/cloudMath.js`, its test, and the Layers-polish files, spec, plan and mockup listed above.

---

### Task 2: Photo addresses and photo times

**Files:**
- Create: `src/map/cloudUrls.js`, `src/map/cloudUrls.test.js`, `src/map/cloudTimes.js`, `src/map/cloudTimes.test.js`

**Interfaces:**
- Consumes: `SHARP_AREA` from Task 1.
- Produces:
  - `cloudUrls.js`: `PROTOCOL = 'starling-clouds'`, `NOWCOAST = 'https://nowcoast.noaa.gov/geoserver/satellite/wms'`, `SHARP_LAYER = 'goes_longwave_imagery'`, `WORLD_LAYER = 'global_longwave_imagery_mosaic'`; `capabilitiesUrl(layer): string` (`https://nowcoast.noaa.gov/geoserver/satellite/${layer}/wms?service=WMS&request=GetCapabilities&version=1.3.0`); `mapUrl(layer, time: number, box: number[], width = 256, height = 256): string` (WMS 1.3.0 GetMap, `crs=EPSG:3857`, `format=image/png`, `transparent=true`, `styles=`, ISO `time`); `cloudTileUrl(frame, { near, light }): string`; `readCloudUrl(url): { z, x, y, frame, near, light }`.
  - `Frame = { time: number, world: number, worldNext: number | null, blend: number, sharp: boolean }` (all times in ms).
  - `cloudTimes.js`: `readTimes(xml: string): number[]` (sorted ms; `[]` when no time dimension); `photoFrames({ sharp: number[], world: number[], home }): Frame[]`; `loadFrames(home, { signal, fetcher = fetch }): Promise<Frame[]>`.

Tile URL shape (stateless: everything the protocol needs is in it, so changing frame, reach or light redraws): `starling-clouds://{z}/{x}/{y}?time=…&world=…&next=…&blend=0.25&sharp=1&near=38.63,-90.20&light=normal`. `next` is empty when null; `near` is empty for Worldwide; `near` coordinates are rounded to 2 decimals. This URL never reaches the address bar.

- [ ] **Step 1: Write the failing tests**

```js
test('cloudTileUrl keeps MapLibre’s {z}/{x}/{y} and readCloudUrl reads it back', () => {
  const frame = { time: 1764978000000, world: 1764975600000, worldNext: 1764979200000, blend: 0.25, sharp: true }
  const url = cloudTileUrl(frame, { near: { latitude: 38.6271, longitude: -90.1994 }, light: 'normal' })
  expect(url.startsWith('starling-clouds://{z}/{x}/{y}?')).toBe(true)
  expect(readCloudUrl(url.replace('{z}/{x}/{y}', '6/15/24'))).toEqual({ z: 6, x: 15, y: 24, frame, near: { latitude: 38.63, longitude: -90.2 }, light: 'normal' })
})

test('cloudTileUrl changes with reach and light so tiles redraw', () => {
  const frame = { time: 1, world: 1, worldNext: null, blend: 0, sharp: false }
  const urls = new Set([cloudTileUrl(frame, { near: null, light: 'normal' }), cloudTileUrl(frame, { near: null, light: 'red' }), cloudTileUrl(frame, { near: { latitude: 1, longitude: 2 }, light: 'normal' })])
  expect(urls.size).toBe(3)
})

test('readTimes reads the comma list in the time dimension', () => {
  const xml = '<Layer><Dimension name="elevation">0</Dimension><Dimension name="time" default="current" units="ISO8601">2026-12-05T21:00:00.000Z,2026-12-05T20:55:00.000Z</Dimension></Layer>'
  expect(readTimes(xml)).toEqual([Date.parse('2026-12-05T20:55:00Z'), Date.parse('2026-12-05T21:00:00Z')])
})

test('readTimes returns nothing when the time dimension is missing', () => {
  expect(readTimes('<Layer></Layer>')).toEqual([])
})

test('photoFrames gives 13 sharp frames 15 minutes apart for a home in the sharp area', () => {
  const frames = photoFrames({ sharp: fiveMinutes(4), world: hourly(5), home: ST_LOUIS })
  expect(frames).toHaveLength(13)
  expect(frames[1].time - frames[0].time).toBe(15 * 60000)
  expect(frames.at(-1).time).toBe(fiveMinutes(4).at(-1))
  expect(frames.every(frame => frame.sharp)).toBe(true)
})

test('photoFrames blends the hourly world pictures between each sharp frame', () => {
  const frames = photoFrames({ sharp: fiveMinutes(4), world: hourly(5), home: ST_LOUIS })
  const middle = frames.find(frame => frame.worldNext)
  expect(middle.blend).toBeCloseTo((middle.time - middle.world) / (middle.worldNext - middle.world))
  expect(frames.at(-1).worldNext).toBe(null)
})

test('photoFrames uses the hourly world pictures of the last 3 hours for a home outside the sharp area', () => {
  const frames = photoFrames({ sharp: fiveMinutes(4), world: hourly(6), home: { latitude: 51.5, longitude: -0.1 } })
  expect(frames.map(frame => frame.time)).toEqual(hourly(6).slice(-4))
  expect(frames.every(frame => !frame.sharp && frame.blend === 0)).toBe(true)
})

test('photoFrames with no home uses the sharp frames', () => {
  expect(photoFrames({ sharp: fiveMinutes(4), world: hourly(5), home: null })).toHaveLength(13)
})

test('photoFrames falls back to the world pictures when the sharp list is empty', () => {
  expect(photoFrames({ sharp: [], world: hourly(5), home: ST_LOUIS }).every(frame => !frame.sharp)).toBe(true)
})

test('photoFrames is empty when both lists are empty', () => {
  expect(photoFrames({ sharp: [], world: [], home: ST_LOUIS })).toEqual([])
})

test('loadFrames treats a failed layer as empty', async () => {
  const fetcher = async url => (url.includes('goes_') ? { ok: false, status: 500 } : { ok: true, text: async () => worldXml })
  expect((await loadFrames(ST_LOUIS, { fetcher })).every(frame => !frame.sharp)).toBe(true)
})
```

Helpers in the test file: `fiveMinutes(hours)` = times every 5 minutes for that many hours ending at a fixed `2026-12-05T21:58:00Z`; `hourly(count)` = that many on-the-hour times ending at `2026-12-05T21:00:00Z`; `ST_LOUIS = { latitude: 38.63, longitude: -90.2, country: 'US' }`; `worldXml` built from `hourly(5)`.

- [ ] **Step 2: Run them and watch them fail**

Run: `npx vitest run --exclude ".claude/**" --maxWorkers=4 src/map/cloudUrls.test.js src/map/cloudTimes.test.js`
Expected: FAIL, imports don't resolve.

- [ ] **Step 3: Implement both files.** `readTimes` uses a regex on the `<Dimension name="time" …>…</Dimension>` text (no `DOMParser`, so it runs in Node). `photoFrames` follows the mockup's `photoTimes`: "inside" means inside `SHARP_AREA`; outside it, keep world times within 3 hours of the newest. `loadFrames` fetches both capabilities in parallel; a non-ok response or a thrown non-abort error counts as `[]`; an `AbortError` is rethrown.

- [ ] **Step 4: Run them and watch them pass.** Expected: PASS.

- [ ] **Step 5: Commit** `src/map/cloudUrls.js`, `src/map/cloudTimes.js` and their tests.

---

### Task 3: Cloud tiles, cloud style and the protocol

**Files:**
- Create: `src/map/cloudTiles.js` (browser-only, not unit-tested, like `lightTiles.js`), `src/map/cloudStyle.js`, `src/map/cloudStyle.test.js`
- Modify: `src/map/baseStyle.js` (`starlingStyle` gains `clouds = null`), `src/map/baseStyle.test.js`, `src/components/map/MapCanvas.jsx` (register next to `registerLightTiles`)

**Interfaces:**
- Consumes: Task 1 math, Task 2 `PROTOCOL`, `mapUrl`, `cloudTileUrl`, `readCloudUrl`, `Frame`.
- Produces:
  - `cloudTiles.js`: `registerCloudTiles(maplibregl): void` (adds the protocol once); `cloudinessAt(frame: Frame, lon, lat): number | null` (looks up finished tiles from z8 down to z0 via `tileSpot`; null if none is ready).
  - `cloudStyle.js`: `CLOUD_PREFIX = 'clouds-'`, `RING_ID = 'clouds-ring'`; `CloudScene = { frames: Frame[], loading: number[], shown: number, near: home | null, light }`; `addClouds(style, scene): void` (mutates); `ringBounds(home): [[west, south], [east, north]]`.
  - `starlingStyle(source, { roads, light, lights, clouds = null })` calls `addClouds` when `clouds` is given.

`addClouds` rules:
- For each index in `loading` plus `shown`: source `clouds-${i}` = `{ type: 'raster', tiles: [cloudTileUrl(frames[i], { near, light })], tileSize: 256, maxzoom: 8, attribution: 'Clouds: NOAA nowCOAST' }`; layer `{ id: 'clouds-${i}', type: 'raster', source, paint: { 'raster-opacity': i === shown ? 1 : 0, 'raster-opacity-transition': { duration: 0 }, 'raster-fade-duration': 0 } }`.
- When `near`: a GeoJSON source `clouds-ring` with `ringLine(near)` and a line layer `{ 'line-color': '#b4b6dc', 'line-width': 1.6, 'line-dasharray': [3, 3], 'line-opacity': 0.8 }` (red light: `toRed('#b4b6dc')` from `baseStyle.js`).
- All of them go in, in that order, right before the first `boundary*` layer (that is, straight after the light layers).

`cloudTiles.js` behaviour (port of the mockup's `worldBlock`, `readTile`, `cloudTile`, `paintTile`):
- Near mode and `!tileTouchesRing` → a transparent tile, no fetch.
- Sharp part: one `mapUrl(SHARP_LAYER, frame.time, box)` per tile when `sharpCover` isn't 'none'. World part: blocks from `blockKeys`, each fetched once per hourly time with `mapUrl(WORLD_LAYER, time, outer, w, h)` and stored as `Uint8Array` (`NO_DATA` where alpha is 0). Skip world blocks when `sharpCover` is 'all'.
- Per pixel: `mixPixel`; then alpha = `cloudiness × 0.9 × (near ? ringFade : 1)`; colour = `--snow` read from `getComputedStyle(document.documentElement)` at paint time (the URL's `light` makes red mode redraw).
- Always `getContext('2d')` before `convertToBlob` (empty tiles failed without it).
- Caches: tile clouds (`Float32Array`) keyed `${time}|${z}|${x}|${y}`, at most 600 entries; blocks keyed `${time}|${bz}|${bx}|${by}`, at most 40; drop the oldest first. A failed fetch is removed from the cache so it's retried.

- [ ] **Step 1: Write the failing tests** in `src/map/cloudStyle.test.js` and `src/map/baseStyle.test.js`:

```js
test('addClouds puts cloud layers and the ring between the light layers and the boundaries', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', lights: 'night', clouds: scene({ loading: [12], shown: 12 }) })
  const ids = style.layers.map(layer => layer.id)
  const at = id => ids.indexOf(id)
  expect(at('darkness-steps')).toBeLessThan(at('clouds-12'))
  expect(at('clouds-12')).toBeLessThan(at('clouds-ring'))
  expect(at('clouds-ring')).toBeLessThan(ids.findIndex(id => id.startsWith('boundary')))
})

test('only the shown frame is opaque; loading frames are added at opacity 0', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', clouds: scene({ loading: [11, 12], shown: 12 }) })
  expect(layer(style, 'clouds-11').paint['raster-opacity']).toBe(0)
  expect(layer(style, 'clouds-12').paint['raster-opacity']).toBe(1)
  expect(style.layers.filter(each => each.id.startsWith('clouds-') && each.type === 'raster')).toHaveLength(2)
})

test('Worldwide has no ring', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', clouds: scene({ near: null }) })
  expect(style.sources['clouds-ring']).toBeUndefined()
})

test('cloud sources credit NOAA and stop at zoom 8', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', clouds: scene() })
  expect(style.sources['clouds-12']).toMatchObject({ attribution: 'Clouds: NOAA nowCOAST', maxzoom: 8, tileSize: 256 })
})

test('starlingStyle without clouds has no cloud layers', () => {
  expect(starlingStyle(source, { roads: false, light: 'normal' }).layers.some(each => each.id.startsWith('clouds-'))).toBe(false)
})

test('ringBounds contains the whole ring', () => {
  const [[west, south], [east, north]] = ringBounds(ST_LOUIS)
  ringLine(ST_LOUIS).forEach(([lon, lat]) => {
    expect(lon).toBeGreaterThanOrEqual(west)
    expect(lat).toBeLessThanOrEqual(north)
  })
})
```

`scene(overrides)` builds 13 frames, `loading: [12]`, `shown: 12`, `near: ST_LOUIS`, `light: 'normal'`. Use the base map source the existing `baseStyle.test.js` uses.

- [ ] **Step 2: Run them and watch them fail**

Run: `npx vitest run --exclude ".claude/**" --maxWorkers=4 src/map/cloudStyle.test.js src/map/baseStyle.test.js`
Expected: FAIL, `cloudStyle.js` missing.

- [ ] **Step 3: Implement** `cloudStyle.js`, the `starlingStyle` option, `cloudTiles.js`, and the `registerCloudTiles(maplibregl)` call in `MapCanvas.jsx` beside `registerLightTiles`.

- [ ] **Step 4: Run them and watch them pass**, then `npx oxlint src`. Expected: PASS, no lint errors.

- [ ] **Step 5: Commit** the five files.

---

### Task 4: The clouds words

**Files:**
- Create: `src/map/cloudWords.js`, `src/map/cloudWords.test.js`

**Interfaces:**
- Consumes: `milesBetween`, `REACH_MILES` (Task 1); `clearWindows`, `bestWindow`, `windowEdges` (`src/sky/best.js`); `clock`, `hourLabel` (`src/sky/words.js`); `usesMiles`, `awayFrom` (`src/map/spotWords.js`); `shortAway`, `kindWord` (`src/map/placeWords.js`); `STEP` (`src/sky/night.js`, 10 minutes).
- Produces:
  - `cloudWord(percent): 'Clear' | 'Mostly clear' | 'Partly cloudy' | 'Mostly cloudy' | 'Cloudy'` (under 20 / 40 / 70 / 90 / else)
  - `hourRows(night, clouds: (number|null)[], timeZone): { key: number, hour: string, word: string, percent: number }[]` — one row per hour with any 10-minute sample in full darkness (`night.sun[i] < -18`) and a known cloud value
  - `HomeAnswer = { kind: 'never-dark' | 'failed' | 'all-night' | 'clears' | 'until' | 'between' | 'cloudy', text: string | null }`
  - `homeAnswer({ night, clouds, timeZone }): HomeAnswer` (`text` null for 'cloudy'; the caller looks for a place)
  - `clearRun(night, clouds): { from: Date, to: Date } | null` — the first clear window of at least 2 hours (`to - from >= 12` samples), turned into times with `windowEdges`
  - `reachWords(home): '150 miles' | '240 km'`
  - `candidatePlaces(places, home): place[]` — within `REACH_MILES` (`milesBetween`), `step <= 4`, not `observatory`/`planetarium`; certified kinds (`reserve`, `park`, `sanctuary`, `community`, `urban`) first, then `national-park`, `state-park`, `provincial-park`, `forest`, then the rest; ties nearest first
  - `placeAnswer({ place, home, from: Date, timeZone }): { text, note, place }`
  - `noPlaceAnswer(home): { text, link: { to: '/tonight', text: 'Maybe tomorrow?' } }`
  - `photoWords({ time, latest: boolean, now, timeZone }): { title, taken, spoken }`
  - `CLOUD_HEADING = 'Clouds tonight'`, `FAILED = 'We couldn’t get the cloud forecast just now.'`

Sentences (`clock` gives "9:42pm", "1am", "midnight"):

| `homeAnswer` kind | When | Text |
|---|---|---|
| never-dark | `!night.astroDusk` | It doesn’t get fully dark tonight. |
| failed | `clouds` is null | We couldn’t get the cloud forecast just now. |
| all-night | best window `atDusk && atDawn` | Clear skies here all night! |
| clears | `atDawn` only | Clouds should clear here around {from}. |
| until | `atDusk` only | Clear here until about {to}, then clouds move in. |
| between | neither | Clear here from about {from} to {to}. |
| cloudy | no clear window | (null) |

`placeAnswer`: "Cloudy here all night. Clear and dark at {name}, {shortAway(awayFrom(home, place))}, from {clock(from)}." Note "Check it’s open at night before you go." for non-certified kinds, `''` for certified. `noPlaceAnswer`: "Cloudy here and within {reachWords} all night."

`photoWords`: title "Latest satellite photo of clouds" when `latest`, else "Satellite photo of clouds"; taken "Taken at {clock} · {ago}"; spoken "{clock}, {ago}". `ago`: under 1 minute "just now"; "1 minute ago"; "{n} minutes ago" under 60; then hours to one decimal with a trailing ".0" dropped ("1 hour ago", "2.9 hours ago").

- [ ] **Step 1: Write the failing tests.** Use a fake night in the test file: `fakeNight({ darkFrom = 1, darkTo = 11, hours = 12, dark = true })` with `times` every 10 minutes from `2026-12-06T00:00Z` (6pm in `America/Chicago`), `sun` −20 for samples in `[darkFrom * 6, darkTo * 6)` and −10 elsewhere, `astroDusk = times[darkFrom * 6]`, `astroDawn = times[darkTo * 6]` (both null when `dark` is false). `cover(...values)` builds a 12-hour cloud array.

```js
test('clear all night', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: cover(10), timeZone: TZ })).toEqual({ kind: 'all-night', text: 'Clear skies here all night!' })
})

test('cloudy at dusk, clear later', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: [90, 90, 90, 90, 90, 90, 90, 10, 10, 10, 10, 10], timeZone: TZ }).text).toBe('Clouds should clear here around 1am.')
})

test('clear at dusk, clouds later', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: [10, 10, 10, 10, 10, 90, 90, 90, 90, 90, 90, 90], timeZone: TZ }).text).toBe('Clear here until about 11pm, then clouds move in.')
})

test('clear only in the middle of the night', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: [90, 90, 90, 90, 90, 90, 90, 90, 10, 10, 90, 90], timeZone: TZ }).text).toBe('Clear here from about 2am to 4am.')
})

test('cloudy all night leaves the text to the place search', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: cover(95), timeZone: TZ })).toEqual({ kind: 'cloudy', text: null })
})

test('never fully dark', () => {
  expect(homeAnswer({ night: fakeNight({ dark: false }), clouds: cover(10), timeZone: TZ }).text).toBe('It doesn’t get fully dark tonight.')
})

test('no forecast', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: null, timeZone: TZ }).text).toBe('We couldn’t get the cloud forecast just now.')
})

test('hourRows lists only dark hours, with words and percents', () => {
  const rows = hourRows(fakeNight(), [5, 15, 35, 65, 85, 95, 0, 0, 0, 0, 0, 0], TZ)
  expect(rows[0]).toMatchObject({ hour: '7pm', word: 'Clear', percent: 15 })
  expect(rows.map(row => row.word).slice(0, 5)).toEqual(['Clear', 'Mostly clear', 'Partly cloudy', 'Mostly cloudy', 'Cloudy'])
  expect(rows).toHaveLength(10)
})

test('hourRows is empty when it never gets dark', () => {
  expect(hourRows(fakeNight({ dark: false, darkFrom: 0, darkTo: 0 }), cover(10), TZ)).toEqual([])
})

test('clearRun needs 2 clear hours', () => {
  expect(clearRun(fakeNight(), [90, 90, 90, 90, 10, 90, 90, 90, 90, 90, 90, 90])).toBe(null)
  expect(clock(clearRun(fakeNight(), [90, 90, 90, 90, 90, 10, 10, 10, 90, 90, 90, 90]).from, TZ)).toBe('11pm')
})

test('candidatePlaces puts certified places first, then parks and forests, nearest first', () => {
  expect(candidatePlaces(PLACES, ST_LOUIS).map(place => place.id)).toEqual(['certified-far', 'state-park-near', 'forest-far', 'viewpoint-near'])
})

test('candidatePlaces leaves out observatories, bright places and places beyond 150 miles', () => {
  const ids = candidatePlaces(PLACES, ST_LOUIS).map(place => place.id)
  expect(ids).not.toContain('observatory')
  expect(ids).not.toContain('bright-park')
  expect(ids).not.toContain('too-far')
})

test('placeAnswer names the place, its distance and direction, and the start time', () => {
  expect(placeAnswer({ place: HAWN, home: ST_LOUIS, from: new Date('2026-12-06T05:00Z'), timeZone: TZ })).toEqual({
    text: 'Cloudy here all night. Clear and dark at Hawn State Park, 55 mi south, from 11pm.',
    note: 'Check it’s open at night before you go.',
    place: HAWN,
  })
})

test('a certified place gets no note', () => {
  expect(placeAnswer({ place: { ...HAWN, kind: 'park' }, home: ST_LOUIS, from: new Date('2026-12-06T05:00Z'), timeZone: TZ }).note).toBe('')
})

test('kilometer countries read 240 km', () => {
  expect(reachWords({ country: 'DE' })).toBe('240 km')
  expect(noPlaceAnswer({ country: 'DE' }).text).toBe('Cloudy here and within 240 km all night.')
  expect(noPlaceAnswer(ST_LOUIS)).toEqual({ text: 'Cloudy here and within 150 miles all night.', link: { to: '/tonight', text: 'Maybe tomorrow?' } })
})

test('photoWords for the newest and an older photo', () => {
  const now = Date.parse('2026-12-05T23:06:00Z')
  expect(photoWords({ time: Date.parse('2026-12-05T22:58:00Z'), latest: true, now, timeZone: TZ })).toEqual({ title: 'Latest satellite photo of clouds', taken: 'Taken at 4:58pm · 8 minutes ago', spoken: '4:58pm, 8 minutes ago' })
  expect(photoWords({ time: now - 2.9 * 3600000, latest: false, now, timeZone: TZ }).taken).toMatch(/· 2.9 hours ago$/)
  expect(photoWords({ time: now - 3600000, latest: false, now, timeZone: TZ }).taken).toMatch(/· 1 hour ago$/)
})
```

Shared test fixtures go in `src/map/cloudFixtures.js` (imported only by tests; Task 6 reuses them): `TZ = 'America/Chicago'`; `ST_LOUIS = { latitude: 38.63, longitude: -90.2, country: 'US', timeZone: TZ }`; `HAWN = { id: 'hawn', name: 'Hawn State Park', kind: 'state-park', latitude: 37.83, longitude: -90.23, step: 3 }`; `PLACES`, each placed from St. Louis by distance and bearing: `certified-far` (kind `park`, 120 miles north, step 2), `state-park-near` (`state-park`, 30 miles south, step 3), `forest-far` (`forest`, 140 miles south, step 4), `viewpoint-near` (`viewpoint`, 20 miles east, step 4), `observatory` (`observatory`, 10 miles west, step 3), `bright-park` (`state-park`, 15 miles west, step 6), `too-far` (`park`, 200 miles south, step 1); `memoryStorage()`. Distances read "55 mi south" because the sentence uses the map's existing `shortAway`, which keeps the panel and the place view consistent (Claude's call; the spec's "55 miles south" was an example).

- [ ] **Step 2: Run them and watch them fail**

Run: `npx vitest run --exclude ".claude/**" --maxWorkers=4 src/map/cloudWords.test.js`
Expected: FAIL, import missing.

- [ ] **Step 3: Implement `src/map/cloudWords.js`.** `homeAnswer` uses `bestWindow` and `windowEdges` so its times match Tonight's.

- [ ] **Step 4: Run them and watch them pass.** Expected: PASS.

- [ ] **Step 5: Commit** both files.

---

### Task 5: The forecast grid

**Files:**
- Create: `src/map/cloudGrid.js`, `src/map/cloudGrid.test.js`

**Interfaces:**
- Produces:
  - `gridPoints(home): { latitude, longitude }[]` — 8 rows from `home.latitude − 2.8` to `+ 2.8` (step 0.8, clamped to ±89), 8 columns spanning `± min(2.8 / cos(latitude), 180)` degrees, longitudes wrapped into −180…180; 64 points
  - `gridUrl(points): string` — `https://api.open-meteo.com/v1/forecast?latitude=a,b,…&longitude=…&hourly=cloud_cover&forecast_days=2&timeformat=unixtime&timezone=GMT`
  - `Grid = { times: number[], points: { latitude, longitude, clouds: (number|null)[] }[] }`
  - `readGrid(raw: object[], points): Grid`
  - `loadGrid(home, now, { signal, fetcher = fetch, storage = sessionStorage }): Promise<Grid | null>` — cached under `starling-cloud-grid` as `{ key, grid }`, `key = '${lat.toFixed(2)},${lon.toFixed(2)}|${start of the current UTC hour}'`; network or JSON failure → null; `AbortError` rethrown
  - `placeClouds(grid, place, night): (number|null)[]` — one value per `night.hours` hour, from the grid hour at `night.start + h hours`, bilinear between the four surrounding points (handle the longitude wrap); null outside the grid

- [ ] **Step 1: Write the failing tests**

```js
test('gridPoints gives 64 points around home', () => {
  const points = gridPoints(ST_LOUIS)
  expect(points).toHaveLength(64)
  expect(Math.max(...points.map(p => p.latitude)) - ST_LOUIS.latitude).toBeCloseTo(2.8)
})

test('the grid reaches 150 miles east and west at any latitude', () => {
  for (const home of [ST_LOUIS, { latitude: 64.8, longitude: -147.7 }, { latitude: -33.9, longitude: 151.2 }]) {
    const points = gridPoints(home)
    const east = points.reduce((far, p) => Math.max(far, milesBetween(home, { latitude: home.latitude, longitude: p.longitude })), 0)
    expect(east).toBeGreaterThan(150)
  }
})

test('grid longitudes wrap at the date line', () => {
  gridPoints({ latitude: -17.8, longitude: 179.9 }).forEach(p => {
    expect(p.longitude).toBeGreaterThanOrEqual(-180)
    expect(p.longitude).toBeLessThanOrEqual(180)
  })
})

test('gridUrl asks only for cloud cover at every point', () => {
  const url = new URL(gridUrl(gridPoints(ST_LOUIS)))
  expect(url.searchParams.get('hourly')).toBe('cloud_cover')
  expect(url.searchParams.get('latitude').split(',')).toHaveLength(64)
})

test('loadGrid reuses the cached grid within the hour and asks again the next hour', async () => {
  let calls = 0
  const fetcher = async () => { calls += 1; return { ok: true, json: async () => raw64 } }
  const storage = memoryStorage()
  await loadGrid(ST_LOUIS, NOW, { fetcher, storage })
  await loadGrid(ST_LOUIS, NOW + 10 * 60000, { fetcher, storage })
  await loadGrid(ST_LOUIS, NOW + 70 * 60000, { fetcher, storage })
  expect(calls).toBe(2)
})

test('loadGrid returns null when Open-Meteo fails', async () => {
  expect(await loadGrid(ST_LOUIS, NOW, { fetcher: async () => ({ ok: false, status: 429 }), storage: memoryStorage() })).toBe(null)
})

test('placeClouds blends the four nearest points', () => {
  expect(placeClouds(flatGrid(ST_LOUIS, { west: 0, east: 100 }), ST_LOUIS, night)[0]).toBeCloseTo(50, 0)
})

test('placeClouds is null outside the grid', () => {
  expect(placeClouds(flatGrid(ST_LOUIS), { latitude: 45, longitude: -90.2 }, night)[0]).toBe(null)
})
```

Test helpers (`ST_LOUIS` and `memoryStorage` from `src/map/cloudFixtures.js`): `NOW` = a fixed time; `raw64` = 64 Open-Meteo-shaped objects (`{ hourly: { time: [...unix seconds], cloud_cover: [...] } }`); `memoryStorage()` with `getItem`/`setItem`; `flatGrid(home, { west, east })` = a grid whose west half reads `west` and east half `east`; `night` from `buildNight(ST_LOUIS_WITH_TZ, 0, NOW)`.

- [ ] **Step 2: Run them and watch them fail**

Run: `npx vitest run --exclude ".claude/**" --maxWorkers=4 src/map/cloudGrid.test.js`
Expected: FAIL, import missing.

- [ ] **Step 3: Implement `src/map/cloudGrid.js`.**

- [ ] **Step 4: Run them and watch them pass.** Expected: PASS.

- [ ] **Step 5: Commit** both files.

---

### Task 6: The whole answer

**Files:**
- Create: `src/map/cloudAnswer.js`, `src/map/cloudAnswer.test.js`
- Modify: `src/map/spotClouds.js` (pull `placeNight` out of `placeWeather`), `src/map/spotClouds.test.js` (existing tests must still pass unchanged)

**Interfaces:**
- Consumes: Tasks 4 and 5; `fetchWeather` (`src/sky/weather.js`), `nightWeather`, `buildNight`.
- Produces:
  - `spotClouds.js`: `placeNight(place, now, { signal, fetcher = fetch }): Promise<{ night, clouds, timeZone } | null>` (null on a failed request; `AbortError` rethrown). `placeWeather` keeps its behaviour and uses it.
  - `Answer = { text: string, note?: string, place?: object, link?: { to, text }, rows: HourRow[] }`
  - `cloudAnswer({ home, places, now, signal, fetcher = fetch, storage = sessionStorage }): Promise<Answer>`

Flow:
1. Home's forecast with `placeNight(home, now, …)` (`home` has its `timeZone`). Null → `{ text: FAILED, rows: [] }`.
2. `homeAnswer`; anything but 'cloudy' → `{ text, rows: hourRows(…) }`.
3. 'cloudy' → `loadGrid`. Null grid → `{ text: 'Cloudy here all night.', rows }` (Claude's call; the spec doesn't cover a failed grid).
4. Walk `candidatePlaces(places, home)`, keeping those whose `clearRun(night, placeClouds(grid, place, night))` isn't null, and double-check at most the first 3 with `placeNight(place, now, …)`: a null result or no `clearRun` on its own forecast → try the next. The first that passes → `{ ...placeAnswer({ place, home, from: run.from, timeZone }), rows }`, using the run from the place's own forecast.
5. None pass → `{ ...noPlaceAnswer(home), rows }`.

- [ ] **Step 1: Write the failing tests** with `HOME = ST_LOUIS`, `PLACES` and `memoryStorage` from `src/map/cloudFixtures.js`, and a test-file helper `fakeOpenMeteo({ home, grid, places })` that returns `{ fetcher, asked: { grid, places } }`: the fetcher routes by URL (single-point forecast by latitude, grid by `hourly=cloud_cover`), answers with Open-Meteo-shaped JSON built from per-hour cloud arrays, `'fail'` → `{ ok: false, status: 500 }`, and any place not listed reads `cover(95)`. `clearSouth` = grid clear south of home, cloudy north; `clearEverywhere` = all clear.

```js
test('a clear night answers from home’s own forecast and never asks for the grid', async () => {
  const { fetcher, asked } = fakeOpenMeteo({ home: cover(10) })
  const answer = await cloudAnswer({ home: HOME, places: PLACES, now: NOW, fetcher, storage: memoryStorage() })
  expect(answer.text).toBe('Clear skies here all night!')
  expect(answer.rows.length).toBeGreaterThan(0)
  expect(asked.grid).toBe(0)
})

test('cloudy all night names the first candidate that its own forecast confirms', async () => {
  const { fetcher } = fakeOpenMeteo({ home: cover(95), grid: clearSouth, places: { 'state-park-near': cover(10) } })
  const answer = await cloudAnswer({ home: HOME, places: PLACES, now: NOW, fetcher, storage: memoryStorage() })
  expect(answer.text).toMatch(/^Cloudy here all night\. Clear and dark at /)
  expect(answer.place.id).toBe('state-park-near')
})

test('a candidate whose own forecast is cloudy or fails is skipped', async () => {
  const { fetcher } = fakeOpenMeteo({ home: cover(95), grid: clearEverywhere, places: { 'certified-far': 'fail', 'state-park-near': cover(95), 'forest-far': cover(10) } })
  expect((await cloudAnswer({ home: HOME, places: PLACES, now: NOW, fetcher, storage: memoryStorage() })).place.id).toBe('forest-far')
})

test('no more than 3 candidates are double-checked', async () => {
  const { fetcher, asked } = fakeOpenMeteo({ home: cover(95), grid: clearEverywhere, places: {} })
  const answer = await cloudAnswer({ home: HOME, places: PLACES, now: NOW, fetcher, storage: memoryStorage() })
  expect(asked.places).toBe(3)
  expect(answer.link).toEqual({ to: '/tonight', text: 'Maybe tomorrow?' })
})

test('a failed home forecast says so and keeps no rows', async () => {
  const { fetcher } = fakeOpenMeteo({ home: 'fail' })
  expect(await cloudAnswer({ home: HOME, places: PLACES, now: NOW, fetcher, storage: memoryStorage() })).toEqual({ text: 'We couldn’t get the cloud forecast just now.', rows: [] })
})

test('an aborted check rejects with AbortError instead of answering', async () => {
  const controller = new AbortController()
  controller.abort()
  const fetcher = async (_, { signal }) => { if (signal.aborted) throw new DOMException('stop', 'AbortError') }
  await expect(cloudAnswer({ home: HOME, places: PLACES, now: NOW, signal: controller.signal, fetcher, storage: memoryStorage() })).rejects.toMatchObject({ name: 'AbortError' })
})
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npx vitest run --exclude ".claude/**" --maxWorkers=4 src/map/cloudAnswer.test.js src/map/spotClouds.test.js`
Expected: `cloudAnswer.test.js` FAILS (import missing); `spotClouds.test.js` PASSES.

- [ ] **Step 3: Implement** `placeNight` and `cloudAnswer.js`.

- [ ] **Step 4: Run them and watch them pass.** Expected: both PASS.

- [ ] **Step 5: Commit** the four files.

---

### Task 7: The clouds part of "Your sky in …"

**Files:**
- Create: `src/components/map/CloudAnswer.jsx`, `src/components/map/CloudAnswer.test.jsx`
- Modify: `src/components/map/ListView.jsx` (`HomeSky` and `ListView` gain `clouds`), `src/components/map/MapPanel.css`

**Interfaces:**
- Consumes: `Answer` (Task 6), `CLOUD_HEADING` (Task 4), `directionsUrl` (`placeWords.js`).
- Produces: `CloudAnswer({ answer }: { answer: Answer | null })`. `ListView` and `HomeSky` take `clouds: Answer | null | undefined`: `undefined` = Clouds layer off (nothing renders, the panel is exactly as today), `null` = checking, an object = the answer.

Markup, after the step pill and before "What 1–9 means":
- `<h3>` "Clouds tonight".
- `<p className="map-answer" aria-live="polite">` with the text, or "Checking the clouds…" while `answer` is null. If `answer.link`, a space and a router `<Link to="/tonight">Maybe tomorrow?</Link>` inside the same paragraph.
- If `answer.note`, a `<small>` with it. If `answer.place`, an `<a href={directionsUrl(place)}>Get directions</a>`.
- If `answer.rows.length`, `<details className="map-how cloud-hours"><summary>Clouds here tonight, hour by hour</summary><table>` with a visually hidden header row (Hour, Clouds, Percent) and one row per hour: hour, word, percent with "%".
- `<p>` credit: "Weather data by " + `<a href="https://open-meteo.com/">Open-Meteo.com</a>`.

CSS (from the mockup's HTML): `.map-answer-box .map-how.cloud-hours` has no top border and no top padding; the table is full width, collapsed borders, `0.9rem`, rows separated by `1px solid var(--raised)`, last cell right-aligned in `--mist`. Reuse existing panel text styles for the heading, note and credit rather than new classes where they already fit.

- [ ] **Step 1: Write the failing tests** (wrap in `MemoryRouter`, render with `renderToStaticMarkup`)

```js
test('the answer shows its heading, sentence, directions and a closed hour-by-hour section', () => {
  const html = draw({ text: 'Cloudy here all night. Clear and dark at Hawn State Park, 55 mi south, from 11pm.', note: 'Check it’s open at night before you go.', place: HAWN, rows: ROWS })
  expect(html).toContain('<h3>Clouds tonight</h3>')
  expect(html).toContain('Get directions')
  expect(html).toContain(`href="${directionsUrl(HAWN)}"`)
  expect(html).toMatch(/<details class="map-how cloud-hours"><summary>Clouds here tonight, hour by hour<\/summary>/)
  expect(html).not.toContain('<details class="map-how cloud-hours" open')
  expect(html).toContain('Weather data by <a href="https://open-meteo.com/">Open-Meteo.com</a>')
})

test('Maybe tomorrow? links to Tonight inside the sentence', () => {
  expect(draw({ text: 'Cloudy here and within 150 miles all night.', link: { to: '/tonight', text: 'Maybe tomorrow?' }, rows: ROWS })).toMatch(/all night\. <a href="\/tonight">Maybe tomorrow\?<\/a><\/p>/)
})

test('no hour-by-hour section when there are no dark hours', () => {
  expect(draw({ text: 'It doesn’t get fully dark tonight.', rows: [] })).not.toContain('hour by hour')
})

test('while checking it says so politely', () => {
  expect(draw(null)).toContain('aria-live="polite">Checking the clouds…')
})

test('HomeSky shows nothing about clouds while the layer is off', () => {
  expect(drawList({ clouds: undefined })).not.toContain('Clouds tonight')
  expect(drawList({ clouds: { text: 'Clear skies here all night!', rows: ROWS } })).toContain('Clouds tonight')
})

test('the clouds part sits between the step pill and What 1–9 means', () => {
  const html = drawList({ clouds: { text: 'Clear skies here all night!', rows: ROWS } })
  expect(html.indexOf('map-step')).toBeLessThan(html.indexOf('Clouds tonight'))
  expect(html.indexOf('Clouds tonight')).toBeLessThan(html.indexOf('What 1–9 means'))
})
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npx vitest run --exclude ".claude/**" --maxWorkers=4 src/components/map/CloudAnswer.test.jsx src/components/map/MapPanel.test.jsx`
Expected: `CloudAnswer.test.jsx` FAILS; `MapPanel.test.jsx` PASSES.

- [ ] **Step 3: Implement** the component, the `clouds` prop in `ListView.jsx`, and the CSS.

- [ ] **Step 4: Run them and watch them pass.** Expected: PASS.

- [ ] **Step 5: Commit** the four files.

---

### Task 8: The Clouds switch and the Near you / Worldwide choice

**Files:**
- Modify: `src/map/layers.js` (clouds `ready: true`), `src/map/layers.test.js`, `src/components/map/LayersMenu.jsx`, `src/components/map/LayersMenu.test.jsx`

**Interfaces:**
- Consumes: `reachWords` (Task 4).
- Produces: `LayerSwitches` and `LayersMenu` take `cloudReach: 'near' | 'world' = 'near'` and `onCloudReach(reach)`. `CloudChoice` is a sibling of `ViewChoice` with the same markup: `<fieldset className="map-view-choice"><legend className="visually-hidden">Show clouds near you ({reachWords(home)}) or worldwide</legend><div className="map-choice-track">` two radio labels "Near you" (`near`) and "Worldwide" (`world`). Shown only when the clouds switch is on and there's a home.

- [ ] **Step 1: Write the failing tests**

```js
test('the Clouds switch is ready', () => {
  expect(readyLayers().some(layer => layer.id === 'clouds')).toBe(true)
})

test('turning clouds on shows Near you and Worldwide under a hidden legend', () => {
  const html = draw({ ...startLayers([]), clouds: true })
  expect(html).toContain('<legend class="visually-hidden">Show clouds near you (150 miles) or worldwide</legend>')
  expect(html).toMatch(/Near you[\s\S]*Worldwide/)
})

test('Near you is chosen by default', () => {
  expect(draw({ ...startLayers([]), clouds: true })).toMatch(/<input type="radio"[^>]*checked=""[^>]*value="near"/)
})

test('the choice is hidden when clouds are off or there is no home', () => {
  expect(draw({ ...startLayers([]), clouds: false })).not.toContain('Worldwide')
  expect(draw({ ...startLayers([]), clouds: true }, 'night', null)).not.toContain('Worldwide')
})

test('a kilometer home reads 240 km in the legend', () => {
  expect(draw({ ...startLayers([]), clouds: true }, 'night', { ...ST_LOUIS, country: 'DE' })).toContain('near you (240 km)')
})
```

Update any existing `layers.test.js` / `LayersMenu.test.jsx` expectation that says clouds isn't ready.

- [ ] **Step 2: Run them and watch them fail**

Run: `npx vitest run --exclude ".claude/**" --maxWorkers=4 src/map/layers.test.js src/components/map/LayersMenu.test.jsx`
Expected: FAIL on the new tests.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run them and watch them pass.** Expected: PASS.

- [ ] **Step 5: Commit** the four files.

---

### Task 9: The timeline

**Files:**
- Create: `src/components/map/CloudTimeline.jsx`, `src/components/map/CloudTimeline.test.jsx`
- Modify: `src/pages/SkyMap.css` (timeline styles; bottom bar stacks the scale above the timeline)

**Interfaces:**
- Consumes: `photoWords` (Task 4), `Frame` (Task 2).
- Produces: `CloudTimeline({ frames, index, playing, still, now, timeZone, worldwide, failed, onIndex, onPlay, onPause })`. `still` = `motionOff()`; when true, the Play button isn't rendered (as in the Solar system tool). `frames` empty and not `failed` → just the bar with "Loading the satellite photos…"; `failed` → "The satellite photos didn’t load. Try again later."

Markup:
- `.cloud-readout` (`aria-live="polite"`): `<strong>` title and `<span>` "Taken at … · …".
- `.cloud-controls`: three buttons with rounded 22 px SVG icons, `aria-label`s "Earlier photo", "Play the last 3 hours" / "Pause", "Later photo"; Earlier is disabled at 0 and Later at the newest.
- `<input type="range" min="0" max={frames.length - 1} step="1" aria-label="Photo time" aria-valuetext={spoken}>`, with "3 hours ago" and "Now" under its ends (`aria-hidden`).
- Worldwide: a line "Outside the US and Mexico, photos update hourly."

Play behaviour (in the component, `setInterval` 500 ms): if at the newest, jump to 0 first; step forward; stop on the newest and call `onPause`. Pure helper `nextFrame(index, count): number | null` exported for tests.

CSS: port `.cloud-timeline`, `.cloud-readout`, `.cloud-controls`, `.cloud-ruler`, `.cloud-parts` from `mockups/tool-map-clouds.html` (a solid `--zenith` bar, buttons 44 px, readout wraps). `.map-bottom-bar` becomes a grid with `gap: 8px` so `LightScale` stacks above the timeline. The phone rule that hides `.map-bottom-bar .map-scale` stays.

- [ ] **Step 1: Write the failing tests**

```js
test('the newest photo reads Latest with its time on the same line', () => {
  const html = draw({ index: 12 })
  expect(html).toContain('<strong>Latest satellite photo of clouds</strong>')
  expect(html).toContain('Taken at 4:58pm · 8 minutes ago')
})

test('older photos drop Latest', () => {
  expect(draw({ index: 3 })).toContain('<strong>Satellite photo of clouds</strong>')
})

test('the slider speaks the time and age', () => {
  expect(draw({ index: 12 })).toMatch(/aria-label="Photo time"[^>]*aria-valuetext="4:58pm, 8 minutes ago"/)
})

test('Play is hidden when motion is off', () => {
  expect(draw({ still: true })).not.toContain('Play the last 3 hours')
  expect(draw({ still: false })).toContain('Play the last 3 hours')
})

test('Earlier and Later are disabled at the ends', () => {
  expect(draw({ index: 0 })).toMatch(/aria-label="Earlier photo"[^>]*disabled/)
  expect(draw({ index: 12 })).toMatch(/aria-label="Later photo"[^>]*disabled/)
})

test('Worldwide notes the hourly pictures', () => {
  expect(draw({ worldwide: true })).toContain('Outside the US and Mexico, photos update hourly.')
  expect(draw({ worldwide: false })).not.toContain('update hourly')
})

test('before the photos arrive it says they’re loading', () => {
  expect(draw({ frames: [], failed: false })).toContain('Loading the satellite photos…')
})

test('no frames says the photos didn’t load', () => {
  expect(draw({ frames: [], failed: true })).toContain('The satellite photos didn’t load. Try again later.')
})

test('nextFrame steps forward and stops at the newest', () => {
  expect(nextFrame(3, 13)).toBe(4)
  expect(nextFrame(12, 13)).toBe(null)
})
```

- [ ] **Step 2: Run them and watch them fail**

Run: `npx vitest run --exclude ".claude/**" --maxWorkers=4 src/components/map/CloudTimeline.test.jsx`
Expected: FAIL, import missing.

- [ ] **Step 3: Implement** the component and CSS.

- [ ] **Step 4: Run them and watch them pass.** Expected: PASS.

- [ ] **Step 5: Commit** the three files.

---

### Task 10: Markers under cloud

**Files:**
- Modify: `src/map/placeWords.js` (`markerName` gains `cloudy`), `src/map/placeWords.test.js`, `src/components/map/placeMarkers.js` (handle gains `setClouds`), `src/components/map/placeMarkers.test.js`, `src/pages/SkyMap.css` (fade rule)

**Interfaces:**
- Produces:
  - `markerName(place, home, cloudy: boolean | null = null)` appends ", cloudy in this photo" or ", clear in this photo" when not null.
  - The `showPlaces` handle gains `setClouds(lookup: ((place) => boolean | null) | null)`: stores the lookup, and for every shown marker (and each new one drawn later) sets `data-clear="no"` / `"yes"` or removes it, and refreshes its `aria-label`. `null` turns it all off.
- CSS: `.place-icon[data-clear="no"]:not([aria-current]) svg { opacity: 0.35; }`.

- [ ] **Step 1: Write the failing tests**

```js
test('markerName says cloudy or clear in this photo', () => {
  expect(markerName(PLACE, HOME, true)).toMatch(/, cloudy in this photo$/)
  expect(markerName(PLACE, HOME, false)).toMatch(/, clear in this photo$/)
  expect(markerName(PLACE, HOME)).not.toMatch(/this photo/)
})

test('setClouds marks markers and their names, and null clears them', () => {
  const { handle, element } = shownMarker(PLACE)
  handle.setClouds(() => true)
  expect(element.getAttribute('data-clear')).toBe('no')
  expect(element.getAttribute('aria-label')).toMatch(/cloudy in this photo$/)
  handle.setClouds(null)
  expect(element.hasAttribute('data-clear')).toBe(false)
  expect(element.getAttribute('aria-label')).not.toMatch(/this photo/)
})

test('markers outside the lookup’s reach are left alone', () => {
  const { handle, element } = shownMarker(PLACE)
  handle.setClouds(() => null)
  expect(element.hasAttribute('data-clear')).toBe(false)
})
```

`shownMarker` uses the fake map and fake `maplibregl` that `placeMarkers.test.js` already sets up.

- [ ] **Step 2: Run them and watch them fail**

Run: `npx vitest run --exclude ".claude/**" --maxWorkers=4 src/map/placeWords.test.js src/components/map/placeMarkers.test.js`
Expected: FAIL on the new tests.

- [ ] **Step 3: Implement**, and add the CSS rule.

- [ ] **Step 4: Run them and watch them pass.** Expected: PASS.

- [ ] **Step 5: Commit** the five files.

---

### Task 11: Wire it into the Sky map

**Files:**
- Modify: `src/pages/SkyMap.jsx`, `src/pages/SkyMap.test.jsx`
- Create: `src/map/cloudScene.js`, `src/map/cloudScene.test.js` (the pure decisions SkyMap needs)

**Interfaces:**
- Consumes: everything above.
- Produces (`cloudScene.js`):
  - `cloudScene({ on, frames, wanted, shown, preload, home, reach, light }): CloudScene | null` — null when off or no frames; `near` = `home` only when `reach === 'near'` and there's a home; `loading` = `preload ? all indexes : [wanted]`; `shown` = `shown ?? wanted`.
  - `cloudLookup({ frame, home, reach, at }): (place) => boolean | null` — null outside the ring in Near you mode; otherwise `at(frame, lon, lat) >= CLOUDY`, or null if `at` gives null. `at` is `cloudinessAt` from `cloudTiles.js`, passed in so this stays testable.
  - `ringInView(bounds: [[w, s], [e, n]], home): boolean`.

SkyMap state and effects:
- New state: `cloudReach` ('near'), `frames` (`{ list: [], loadedAt: null, failed: false }`), `wanted`, `shown`, `preload`, `playing`, `answer` (`null` until it arrives).
- `ListView` gets `clouds={layers.clouds && home ? answer : undefined}`, so the first render with `?layers=clouds` already says "Checking the clouds…".
- Clouds turned on → `loadFrames(home)` if never loaded or loaded more than 10 minutes ago; set `wanted = shown = last index`. Errors → `failed: true`.
- Clouds on and a home → `cloudAnswer({ home, places, now: new Date(), signal })` with an `AbortController` cancelled on change/unmount; set `answer` to `null` first; ignore `AbortError`. `places` = the certified places plus the OSM places already loaded near home (the same list the panel uses).
- `style` memo passes `clouds: cloudScene(…)`.
- `map.on('sourcedata')`: when `map.isSourceLoaded('clouds-' + wanted)`, `setShown(wanted)`.
- `map.on('idle')` and whenever `shown` changes: `placeMarks.current?.setClouds(on ? cloudLookup({ frame: frames.list[shown], home, reach: cloudReach, at: cloudinessAt }) : null)`.
- Turning clouds on in Near you mode with a home: if `!ringInView(map.getBounds().toArray(), home)`, `map.fitBounds(ringBounds(home), { padding: mapPadding(…), animate: !motionOff() })`.
- Play → `preload = true`, `playing = true`. Stepping or dragging also sets `preload = true`.
- Bottom bar: `LightScale` (when steps view) then `CloudTimeline` (when clouds are on).
- `LayersMenu` gets `cloudReach` / `onCloudReach`.
- No-home visitors: frames from `loadFrames(null)`, reach is effectively Worldwide, no ring, no sentence, choice hidden.

- [ ] **Step 1: Write the failing tests**

```js
test('cloudScene is null while clouds are off or before photos load', () => {
  expect(cloudScene({ on: false, frames: FRAMES, wanted: 12, shown: 12, preload: false, home: HOME, reach: 'near', light: 'normal' })).toBe(null)
  expect(cloudScene({ on: true, frames: [], wanted: 0, shown: null, preload: false, home: HOME, reach: 'near', light: 'normal' })).toBe(null)
})

test('cloudScene loads only the wanted frame until Play, then all', () => {
  expect(cloudScene({ ...BASE, wanted: 12, shown: 12, preload: false }).loading).toEqual([12])
  expect(cloudScene({ ...BASE, preload: true }).loading).toHaveLength(13)
})

test('cloudScene keeps showing the old frame until the wanted one loads', () => {
  expect(cloudScene({ ...BASE, wanted: 4, shown: 12 })).toMatchObject({ shown: 12, loading: [4] })
})

test('Worldwide and no-home scenes have no ring', () => {
  expect(cloudScene({ ...BASE, reach: 'world' }).near).toBe(null)
  expect(cloudScene({ ...BASE, home: null }).near).toBe(null)
})

test('cloudLookup fades only markers inside the ring in Near you mode', () => {
  const lookup = cloudLookup({ frame: FRAMES[12], home: HOME, reach: 'near', at: () => 0.9 })
  expect(lookup(NEAR_PLACE)).toBe(true)
  expect(lookup(FAR_PLACE)).toBe(null)
  expect(cloudLookup({ frame: FRAMES[12], home: HOME, reach: 'world', at: () => 0.9 })(FAR_PLACE)).toBe(true)
})

test('cloudLookup is clear under 0.35 and unknown before tiles load', () => {
  expect(cloudLookup({ frame: FRAMES[12], home: HOME, reach: 'near', at: () => 0.2 })(NEAR_PLACE)).toBe(false)
  expect(cloudLookup({ frame: FRAMES[12], home: HOME, reach: 'near', at: () => null })(NEAR_PLACE)).toBe(null)
})

test('ringInView is false when the ring spills past the bounds', () => {
  expect(ringInView(ringBounds(HOME), HOME)).toBe(true)
  expect(ringInView([[HOME.longitude - 1, HOME.latitude - 1], [HOME.longitude + 1, HOME.latitude + 1]], HOME)).toBe(false)
})
```

In `SkyMap.test.jsx`, following its existing `renderToStaticMarkup` setup, add: with `?layers=clouds` and a saved home, the markup contains "Clouds tonight", "Checking the clouds…" and "Loading the satellite photos…"; with no `layers`, it contains none of them.

- [ ] **Step 2: Run them and watch them fail**

Run: `npx vitest run --exclude ".claude/**" --maxWorkers=4 src/map/cloudScene.test.js src/pages/SkyMap.test.jsx`
Expected: FAIL on the new tests.

- [ ] **Step 3: Implement** `cloudScene.js` and the SkyMap wiring.

- [ ] **Step 4: Run them and watch them pass**, then the full suite and lint:

Run: `npx vitest run --exclude ".claude/**" --maxWorkers=4` then `npx oxlint src`
Expected: all files pass (the last full run before this step was 240 files, 1,816 tests; the new count is higher), no lint errors.

- [ ] **Step 5: Check it in the browser** with the preview server (`npm run dev`, `/starling/map?layers=clouds` with a saved location): clouds appear inside the ring only, fading at its edge; Worldwide fills the view with no rectangles or seams at 50.4° N; Play runs oldest to newest and stops; the scale stacks above the timeline when Darkness steps is on; markers under cloud fade and the chosen one doesn't; red light mode gives red clouds; the panel shows the sentence and the closed hour-by-hour list only while Clouds is on; on a 375 px phone the timeline sits above the sheet and its time line wraps. Screenshot each for the user.

- [ ] **Step 6: Commit** `src/pages/SkyMap.jsx`, its test, `src/map/cloudScene.js` and its test.
