# Sky Map: Light Pollution From the World Atlas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Sky map's 9 light pollution steps come from the Falchi 2016 World Atlas of Artificial Night Sky Brightness instead of being estimated from NASA's night-lights photos, everywhere the steps appear (Darkness steps view, "Your sky at home", "This spot", place pills, which parks count as dark).

**Architecture:** A Node script reads the atlas GeoTIFF once on the user's Mac and writes small step tiles (`public/light/{z}/{x}/{y}.png`, zoom 0–7, one 8-bit gray PNG per tile, gray = step × 25). The browser's existing `starling-lights://` protocol fetches those tiles instead of building steps from NASA pictures, then paints them in the same colors as today (so red light still works and "This spot" reads the step straight from the tile). The place scripts read the same step the tiles hold, through a shared function, so a park's pill always matches the map under it. The Night lights view (NASA's photo) is unchanged.

**Tech Stack:** Node 22 built-ins only (`node:fs`, `node:zlib`, `node:os`), React 19, MapLibre GL JS 6.20 (`addProtocol`), OffscreenCanvas, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-26-map-tool-design.md` (sections "Light pollution scale", "Data sources and licenses", "Hosting"). Earlier plans: `docs/superpowers/plans/2026-12-03-sky-map-step-2.md` (how steps are made today).

**Two deliberate changes from the spec's wording (Claude's calls):**
- The spec pictured tiles drawn in the 9 colors with "This spot" reading the color back. These tiles store the *step* as a gray level and the browser paints the colors, because the red-light mode needs a second set of colors and the step colors already live in one place (`lightSteps.js`). Same result on screen, half the files.
- The spec's hosting note puts zoom 7 on Cloudflare. Gray step tiles are far smaller than color pictures, so zoom 7 goes on GitHub Pages as long as `public/light` stays under 150 MB; if it doesn't, the build drops to zoom 6 (Task 3 says how).

## Global Constraints

- No new packages. TIFF reading and PNG writing use Node built-ins.
- The atlas never goes in the repo or the site. Default path `join(homedir(), 'astronomy-data/gfz-atlas/unpacked/World_Atlas_2015.tif')`, overridable with `--atlas <path>`. No user name or absolute home path written into code or docs.
- Atlas facts (checked 2026-12-06): little-endian classic TIFF, 43200 × 17406, uncompressed, 32-bit float (SampleFormat 3), one sample, 128 × 128 tiles, LONG tile offsets; cell 0.00833333° (30″); top-left corner lon −180, lat 85.0541668645; no-data value −3.4028234663852886e+38. Values are artificial sky brightness in mcd/m².
- Sky brightness: total = artificial + natural 0.171 mcd/m²; mag/arcsec² = 12.58 − 2.5 · log10(total / 1000).
- Step limits (mag/arcsec², from `src/map/darkScale.js`): step 1 is 21.99 and darker; then 21.89, 21.69, 20.49, 19.50, 18.94, 18.38, 17.80; brighter than 17.80 is step 9. A value exactly on a limit belongs to the darker step.
- No-data, NaN, negative values, and anywhere outside the atlas (south of about 60° S) count as artificial brightness 0.
- Missing tiles or a failed fetch give **no step** (`null`), never step 1. Every tile from zoom 0 to the max zoom is written, oceans included, so a missing file always means a real failure.
- "Dark" stays step 4 or less (`DARK` in `darkScale.js`). Step colors, opacities, the scale, and the Night lights view are unchanged.
- Credits must cite both the dataset and the paper (the atlas README requires both). License CC BY-NC 4.0, non-commercial.
- Don't touch other sessions' uncommitted files: `src/components/tools/toolList.js` and its test, `src/pages/StarDome.jsx` and its test, `src/pages/Tools.test.jsx`, Learn files.
- Code style: uppercase section headers (`// SETTINGS`, `// HELPERS`), several blank lines between sections, no other comments, few classes.
- Commit each task on main by pathspec only. Message: one long lowercase-led sentence (`feat: …` / `fix: …`), blank line, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never stash, reset or switch branches.
- Test command: `npx vitest run --exclude ".claude/**" --maxWorkers=4`. Lint: `npx oxlint` (no new warnings).

## Review Focus

1. **A tile fails to load** (offline, deploy missing the folder): the Darkness steps view stays empty there, and the home sentence and "This spot" say light pollution is unavailable instead of "Darkest (1 of 9)". Test in Task 4 (`stepTileUrl` gives `null` past the poles), and Task 4's preview step blocks `/light/` requests to prove a failed fetch gives no step.
2. **Far north, where a map pixel is smaller than one atlas cell** (Svalbard, northern Canada at zoom 7): the pixel takes the atlas cell under its center instead of coming out empty or 0. Test in Task 2.
3. **Places in the ocean, Antarctica, or on a no-data cell:** step 1, never `NaN` or a crash. Tests in Tasks 1 and 2.
4. **A park's pill disagrees with the map color under it:** the place scripts and the tiles must use the same pixel rule. Test in Task 2 (`atlasStepAt` equals the tile pixel's step).
5. **The browser's image decode shifts gray values slightly** (color management): steps are read by rounding, so ±12 still reads the right step. Test in Task 1.

---

## File Structure

| File | Job |
|---|---|
| `src/map/lightSteps.js` (modify) | Pure, shared by browser and scripts: brightness → magnitude → step, gray ↔ step, `STEPS_MAX_ZOOM`, tile math, painting. NASA step-estimating code removed (Task 5) |
| `scripts/light/atlas.mjs` (new) | Opens the atlas GeoTIFF, checks its layout, reads one cell or a band of rows; LRU helper `recent` moves here from `nightSteps.mjs` |
| `scripts/light/atlasSteps.mjs` (new) | Which atlas cells fall in a map pixel, a tile row's brightness, a parent tile from four children, `atlasStepAt` for places |
| `scripts/light/grayPng.mjs` (new) | Writes an 8-bit grayscale PNG |
| `scripts/build-light-tiles.mjs` (new) | Builds `public/light/` zoom 0–max, reports size; `npm run light-tiles` |
| `public/light/` (generated, committed) | The step tiles |
| `src/map/lightTiles.js` (modify) | Fetches step tiles instead of building them; `skyStepAt` reads them |
| `src/map/baseStyle.js` (modify) | Darkness steps source: max zoom and attribution |
| `src/components/map/LayersMenu.jsx`, `src/pages/Credits.jsx` (modify) | Words about where the steps come from; citations |
| `scripts/build-osm-places.mjs`, `scripts/build-certified.mjs` (modify) | Steps from the atlas; certified gets `--steps-only` |
| `scripts/places/nightSteps.mjs` and its test (delete) | Replaced |

---

### Task 1: Steps from sky brightness

**Files:**
- Modify: `src/map/lightSteps.js`
- Test: `src/map/lightSteps.test.js`

**Interfaces:**
- Produces (all exported from `src/map/lightSteps.js`):
  - `NATURAL_SKY = 0.171`, `MAG_LIMITS = [21.99, 21.89, 21.69, 20.49, 19.50, 18.94, 18.38, 17.80]`, `STEP_GRAY = 25`, `STEPS_MAX_ZOOM = 7`
  - `skyMagnitude(artificial: number) -> number` — bad input (NaN, negative, non-finite) treated as 0
  - `stepForMagnitude(mag: number) -> 1..9` — 1 + the number of limits the magnitude is below
  - `skyStep(artificial: number) -> 1..9`
  - `grayForStep(step) -> number` (step × 25)
  - `stepsFromGray(rgba: Uint8ClampedArray) -> Uint8Array` — one step per pixel from the red channel, `Math.round(r / 25)` clamped to 1..9
- Leaves every existing export in place (later tasks remove the NASA ones).

- [ ] **Step 1: Write the failing tests** (new `// ATLAS STEPS` section)

```js
test('sky brightness turns into mag/arcsec² with the natural sky added', () => {
  expect(skyMagnitude(0)).toBeCloseTo(22.0, 1)
  expect(skyMagnitude(16.6369)).toBeCloseTo(17.016, 2)
  expect(skyMagnitude(4.5047)).toBeCloseTo(18.405, 2)
})

test('the magnitude limits match the scale table, a value on a limit staying darker', () => {
  expect([22.5, 21.99, 21.98, 21.89, 21.7, 21.69, 20.49, 20.0, 19.5, 19.0, 18.94, 18.38, 17.80, 17.79, 15].map(stepForMagnitude)).toEqual([1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6, 7, 8, 9, 9])
})

test('real atlas values land on the steps people would expect', () => {
  const measured = { 'Big Bend': [0, 1], 'Cherry Springs': [0.0104, 2], 'Death Valley': [0.0485, 3], Jasper: [0.1369, 4], Naperville: [4.5047, 7], 'St. Louis': [11.8726, 9], 'Times Square': [16.6369, 9] }

  for (const [name, [artificial, step]] of Object.entries(measured)) expect(skyStep(artificial), name).toBe(step)
})

test('no-data, negative and broken values count as no artificial light', () => {
  expect([-3.4028234663852886e38, -1, NaN, Infinity, undefined].map(skyStep)).toEqual([1, 1, 1, 1, 1])
})

test('steps survive the trip through gray tiles, even if the browser shifts the gray a little', () => {
  const rgba = new Uint8ClampedArray([25, 25, 25, 255, 100 + 12, 0, 0, 255, 225 - 12, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255, 255])

  expect(grayForStep(4)).toBe(100)
  expect([...stepsFromGray(rgba)]).toEqual([1, 4, 9, 1, 9])
})
```

(`Infinity` is non-finite, so it counts as 0 → step 1. A gray of 0 can't come from the builder; clamping to 1 just keeps it a valid step.)

- [ ] **Step 2: Run them to watch them fail**

Run: `npx vitest run src/map/lightSteps.test.js`
Expected: FAIL, `skyMagnitude` is not a function.

- [ ] **Step 3: Implement the exports above in `src/map/lightSteps.js`** under a new `// ATLAS STEPS` section, using the formula and limits from Global Constraints.

- [ ] **Step 4: Run the file, then the whole suite**

Run: `npx vitest run src/map/lightSteps.test.js`, then the test command.
Expected: PASS; suite green.

- [ ] **Step 5: Commit** `src/map/lightSteps.js src/map/lightSteps.test.js` — `feat: add the World Atlas brightness-to-step rules, turning artificial sky brightness into mag/arcsec² with the natural sky added and into Starling's 9 steps, plus the gray-tile encoding the step tiles will use`

---

### Task 2: Reading the atlas

**Files:**
- Create: `scripts/light/atlas.mjs`, `scripts/light/atlasSteps.mjs`
- Test: `scripts/light/atlas.test.js`, `scripts/light/atlasSteps.test.js`
- Move: `recent` and its test from `scripts/places/nightSteps.mjs` / `nightSteps.test.js` into `atlas.mjs` / `atlas.test.js` (leave `nightSteps.mjs` importing it from the new place until Task 5 deletes it)

**Interfaces:**
- Consumes: `skyStep`, `tilePoint`, `TILE`, `STEPS_MAX_ZOOM` from `src/map/lightSteps.js`.
- Produces from `scripts/light/atlas.mjs`:
  - `ATLAS_FILE` (default path, from `homedir()`), `atlasPath(argv) -> string` (`--atlas <path>` or the default)
  - `openAtlas(path) -> { width, height, west, north, cell, value(col, row) -> number, band(top, bottom) -> Float32Array, close() }`
    - Throws `Not the atlas file Starling expects: <what>` when the file isn't a little-endian, tiled, uncompressed, one-sample, 32-bit float TIFF.
    - Throws `Atlas not found at <path>. Unzip World_Atlas_2015.tif there or pass --atlas <path>.` when the file is missing.
    - `value` returns 0 outside the grid and for no-data/NaN/negative cells (the same cleaning as `skyMagnitude`); reads go through a `recent(256, …)` cache of 128 × 128 atlas tiles.
    - `band(top, bottom)` returns rows `top..bottom-1`, all columns, row-major, cleaned the same way; rows outside the grid are 0.
  - `recent(limit, make)` (unchanged behavior)
- Produces from `scripts/light/atlasSteps.mjs`:
  - `pixelCells(atlas, z, x, y, px, py) -> { cols: [first, last], rows: [first, last] }` — inclusive index ranges
  - `tileRowBrightness(atlas, z, y) -> Float32Array[]` — `2 ** z` tiles, 256 × 256 each, row-major
  - `parentTile(nw, ne, sw, se) -> Float32Array` — each parent pixel is the mean of its 4 child pixels
  - `atlasStepAt(atlas, lon, lat) -> 1..9` — the step of the zoom-`STEPS_MAX_ZOOM` pixel containing the point

**The pixel rule (both functions must use it):** a map pixel covers lon `[lon0, lon1)` and lat `(latBottom, latTop]` (Web Mercator: `lat = atan(sinh(π(1 − 2t))) · 180/π` for global fraction `t`). Its brightness is the mean of the atlas cells whose centers fall inside it. Along an axis where no center falls inside (pixels smaller than a cell, far north), use the one cell containing the pixel's center on that axis. Cells outside the grid count as 0.

- [ ] **Step 1: Write the failing tests**

In `atlas.test.js`, a test helper `writeTestTiff(file, { width, height, tile, west, north, cell, values, noData })` writes a tiny tiled float TIFF with the same tags the atlas uses (ImageWidth, ImageLength, BitsPerSample 32, Compression 1, SamplesPerPixel 1, TileWidth, TileLength, TileOffsets, TileByteCounts, SampleFormat 3, ModelPixelScale, ModelTiepoint, GDAL_NODATA as ASCII). Tests:

```js
test('reads cells from a tiled float TIFF, across tile edges', ...)          // 5×3 grid, 2×2 tiles: value(c, r) matches values for every cell
test('no-data, negative and outside cells read as 0', ...)                  // value(-1, 0), value(0, 99), the no-data cell, a -2 cell → 0
test('a band holds whole rows, rows past the edge as 0', ...)                // band(1, 4) of a 3-row grid → rows 1, 2, then zeros
test('refuses a TIFF it can’t read instead of guessing', ...)                // compression 5 → throws /Not the atlas file/
test('says where to put the atlas when it is missing', ...)                  // openAtlas('nope.tif') throws /Atlas not found at nope.tif/
test('atlasPath takes --atlas or falls back to the home folder', ...)        // atlasPath(['--atlas', 'x.tif']) === 'x.tif'; atlasPath([]) === ATLAS_FILE; ATLAS_FILE ends with 'astronomy-data/gfz-atlas/unpacked/World_Atlas_2015.tif'
test('only the most recently used tiles stay in memory', ...)                // moved from nightSteps.test.js unchanged
```

In `atlasSteps.test.js`, using `writeTestTiff` (export it from a `scripts/light/testTiff.mjs` helper so both test files share it) on a coarse fake world (`west -180`, `north 85.0511`, `cell 10`, 36 × 18 cells):

```js
test('a zoom-0 pixel takes the mean of the cells whose centers fall inside it', ...)
test('a pixel smaller than a cell takes the cell under its center instead of nothing', ...)   // zoom 7 near lat 80
test('a parent pixel is the mean of its four children', ...)                                  // constant child tiles nw=1, ne=2, sw=3, se=4 → parent quarters 1, 2, 3, 4; a child with pixels alternating 0 and 8 in 2×2 blocks of [0, 8, 8, 0] → parent pixels 4
test('a place gets the same step as the map pixel it sits in', ...)                           // atlasStepAt(atlas, lon, lat) === skyStep(tileRowBrightness(atlas, 7, y)[x][py * 256 + px]) for 6 points incl. lon 179.999, lon -180, lat -70 (outside → 1)
test('places in the ocean or south of the atlas get step 1', ...)
```

- [ ] **Step 2: Run them to watch them fail**

Run: `npx vitest run scripts/light`
Expected: FAIL, modules not found.

- [ ] **Step 3: Implement `atlas.mjs`, then `atlasSteps.mjs`.** `tileRowBrightness` reads one `band` covering the whole tile row (from the first to the last atlas row any of its pixels needs), then computes every pixel with the pixel rule from that band; `atlasStepAt` uses `tilePoint(lon, lat, STEPS_MAX_ZOOM)` and the same rule through `value`.

- [ ] **Step 4: Run, then the whole suite**

Expected: PASS; suite green (`nightSteps.test.js` no longer holds the `recent` test).

- [ ] **Step 5: Check against the real atlas**

Run: `node -e "import('./scripts/light/atlas.mjs').then(async ({ openAtlas, ATLAS_FILE }) => { const { atlasStepAt } = await import('./scripts/light/atlasSteps.mjs'); const a = openAtlas(ATLAS_FILE); console.log([[-73.9855, 40.758], [-77.8236, 41.6626], [-103.25, 29.25], [-88.15, 41.77]].map(([lon, lat]) => atlasStepAt(a, lon, lat))) })"`
Expected: about `[9, 2, 1, 7]` (Times Square, Cherry Springs, Big Bend, Naperville; a neighbor-pixel difference of 1 is fine, record it).

- [ ] **Step 6: Commit** `scripts/light scripts/places/nightSteps.mjs scripts/places/nightSteps.test.js` — `feat: read the World Atlas GeoTIFF with Node built-ins and work out each map pixel's sky brightness from the atlas cells inside it, with one shared rule so places and map tiles always agree`

---

### Task 3: Build the step tiles

**Files:**
- Create: `scripts/light/grayPng.mjs`, `scripts/build-light-tiles.mjs`
- Test: `scripts/light/grayPng.test.js`
- Modify: `package.json` (script `"light-tiles": "node scripts/build-light-tiles.mjs"`)
- Generated: `public/light/{z}/{x}/{y}.png`

**Interfaces:**
- Consumes: Task 2's `openAtlas`, `atlasPath`, `tileRowBrightness`, `parentTile`; Task 1's `skyStep`, `grayForStep`, `STEPS_MAX_ZOOM`, `TILE`.
- Produces: `writeGrayPng(width, height, values: Uint8Array) -> Buffer` (color type 0, bit depth 8, filter 0 on every row, `deflateSync` level 9, no gamma or color chunks); the tile folder.

**How the build runs (memory stays small):** walk zoom `max` one tile row at a time, top to bottom. For each row: get brightness with `tileRowBrightness`, write each tile as gray steps, then hand the row to zoom `max − 1`. Each lower zoom keeps one waiting row; when its second child row arrives, it makes its own row with `parentTile`, writes it, and hands it down. Every tile is written, oceans included. Flags: `--atlas <path>`, `--max-zoom <n>` (default `STEPS_MAX_ZOOM`), `--out <dir>` (default `public/light`). The script empties `--out` first, prints progress every 8 rows, then `zoom z: <count> tiles, <MB> MB` per zoom and the total, and exits with code 1 and `Too big: over 150 MB. Rebuild with --max-zoom 6 and set STEPS_MAX_ZOOM to 6.` if the total is over 150 MB.

- [ ] **Step 1: Write the failing tests**

```js
test('writes a grayscale PNG with the right header and rows', ...)   // inflate IDAT: 3 rows of [0, ...values]; IHDR width/height, depth 8, color type 0
test('a flat ocean tile is tiny', ...)                                // writeGrayPng(256, 256, new Uint8Array(65536).fill(25)).length < 400
```

- [ ] **Step 2: Watch them fail**, then **implement `grayPng.mjs`** and watch them pass.

- [ ] **Step 3: Write `scripts/build-light-tiles.mjs`** as described, and add the npm script.

- [ ] **Step 4: Try it small first**

Run: `node scripts/build-light-tiles.mjs --max-zoom 3 --out .cache/light-test`
Expected: 85 tiles (1 + 4 + 16 + 64), finishes in under a few minutes. Open `.cache/light-test/3/2/3.png` (eastern US) in the preview or Finder: lighter gray over the big US cities.

- [ ] **Step 5: Build the real tiles in the background**

Run (background): `npm run light-tiles`
Expected: 21,845 tiles for zoom 0–7, total under 150 MB. If over, rebuild with `--max-zoom 6`, set `STEPS_MAX_ZOOM = 6` in `lightSteps.js` and its test, and record the ruling with the measured sizes.

- [ ] **Step 6: Commit** `scripts/light/grayPng.mjs scripts/light/grayPng.test.js scripts/build-light-tiles.mjs package.json public/light` — `feat: build Starling's light pollution step tiles from the World Atlas, every tile from zoom 0 to 7 as a small gray PNG hosted with the site, with a size check so the folder stays under 150 MB`

---

### Task 4: The map reads the tiles

**Files:**
- Modify: `src/map/lightTiles.js`, `src/map/lightSteps.js`, `src/map/baseStyle.js`, `src/components/map/LayersMenu.jsx`, `src/pages/Credits.jsx`
- Test: `src/map/lightSteps.test.js`, `src/map/baseStyle.test.js`, `src/components/map/LayersMenu.test.jsx`, `src/pages/Credits.test.jsx`

**Interfaces:**
- Consumes: `stepsFromGray`, `STEPS_MAX_ZOOM` (Task 1); the tile folder (Task 3).
- Produces:
  - `stepTileUrl(base, z, x, y) -> string` in `lightSteps.js`: `${base}light/${z}/${x}/${y}.png`, wrapping `x` into `0..2^z − 1`, `null` for `y` outside `0..2^z − 1`
  - `lightTiles.js`: `buildSteps(z, x, y)` now fetches `stepTileUrl(import.meta.env.BASE_URL, …)`, decodes with `createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })`, draws to a 256 × 256 OffscreenCanvas and returns `stepsFromGray(...)`; a non-OK response or any error returns `null` (cached the same way as today). `SPOT_ZOOM = STEPS_MAX_ZOOM`. `softened`, `makeSteps` and their imports are removed. The Night lights code is untouched.
  - `baseStyle.js`: the `darkness-steps` source gets `maxzoom: STEPS_MAX_ZOOM` and `attribution: 'Light pollution: Falchi et al. 2016, CC BY-NC 4.0'`; `night-lights` keeps `maxzoom: 8` and `'NASA Black Marble'`.

**Exact words:**
- LayersMenu "How the scale works" paragraph: `Higher means more light. 1 is the darkest sky on Earth, 9 a city center. The steps come from the World Atlas of Artificial Night Sky Brightness (Falchi and others, 2016), built from satellite measurements made in 2014, so treat them as a guide.`
- Credits, MapLibre/OpenFreeMap/OpenStreetMap group: `use` becomes `The Sky map: how bright the night sky is, Earth’s city lights at night, and stargazing places: certified dark sky places, parks, campgrounds, viewpoints and observatories.` Add after the two NASA lines:
  - `{ text: 'Light pollution: Falchi et al. 2016, The new world atlas of artificial night sky brightness, Science Advances, CC BY-NC 4.0', href: 'https://doi.org/10.1126/sciadv.1600377' }`
  - `{ text: 'Atlas data: Falchi et al. 2016, GFZ Data Services', href: 'https://doi.org/10.5880/GFZ.1.4.2016.001' }`

- [ ] **Step 1: Write the failing tests**

```js
test('step tiles are fetched from the site, wrapping at 180° and stopping past the poles', () => {
  expect(stepTileUrl('/starling/', 3, 2, 3)).toBe('/starling/light/3/2/3.png')
  expect(stepTileUrl('/starling/', 3, -1, 3)).toBe('/starling/light/3/7/3.png')
  expect(stepTileUrl('/starling/', 3, 8, 3)).toBe('/starling/light/3/0/3.png')
  expect(stepTileUrl('/starling/', 3, 2, 8)).toBeNull()
})
```

In `baseStyle.test.js`: the `darkness-steps` source has `maxzoom: STEPS_MAX_ZOOM` and the Falchi attribution; `night-lights` unchanged. Text tests for the new LayersMenu paragraph and the two Credits links (match the hrefs and `CC BY-NC 4.0`).

- [ ] **Step 2: Watch them fail**, **implement**, watch them pass, then run the whole suite.

- [ ] **Step 3: Check it in the preview** (dev server on 5174, headless CDP driver as before)
  - Darkness steps view over the US and Europe: colors in the same violet-to-cream as before, cities brightest, no seams at tile edges, no blank tiles.
  - Red light: the steps repaint red.
  - Home sentence and a "This spot" click on a dark park and on a city give sensible steps.
  - Block `/light/` requests (CDP `Network.setBlockedURLs`) and reload: the home sentence and "This spot" say light pollution is unavailable, not "Darkest".

- [ ] **Step 4: Commit** `src/map/lightTiles.js src/map/lightSteps.js src/map/lightSteps.test.js src/map/baseStyle.js src/map/baseStyle.test.js src/components/map/LayersMenu.jsx src/pages/Credits.jsx` plus any test files touched — `feat: switch the Sky map's Darkness steps view, home sentence and This spot to the World Atlas step tiles, keeping the same colors and red light, and credit Falchi et al. 2016 on the map and the Credits page`

---

### Task 5: Places get atlas steps; NASA step code goes

**Files:**
- Modify: `scripts/build-osm-places.mjs`, `scripts/build-certified.mjs`, `src/map/lightSteps.js`, `src/map/lightSteps.test.js`
- Delete: `scripts/places/nightSteps.mjs`, `scripts/places/nightSteps.test.js`
- Regenerated: `public/places/osm/*.json`, `src/map/places/certified.json`

**Interfaces:**
- Consumes: `openAtlas`, `atlasPath`, `atlasStepAt` (Task 2).
- Produces:
  - Both scripts open the atlas once (`openAtlas(atlasPath(process.argv))`) and use `atlasStepAt(atlas, lon, lat)` where they called `nightStep`.
  - `build-certified.mjs --steps-only`: reads the existing `src/map/places/certified.json`, replaces every `step`, writes it back in the same format (2-space JSON, trailing newline, same order), and prints `<n> certified places: <k> steps changed`. No network calls on this path.
  - Removed from `lightSteps.js`: `BLUR`, `LIMITS`, `BLUE_LAND`, `WARM`, `MIX`, `CORE_MAX`, `stepFor`, `lightOf`, `skyLight`, `stepsFromPixels`, the whole `// BLUR` section (`blurPlane`, `blurSize`, `lightNear`, `blurLight`, `kernel`, `pass`), and `allAround`, plus their tests. `NIGHT_LIGHTS`, `NIGHT_STOPS`, `STEP_COLORS`, `STEP_ALPHAS`, `TILE`, `tilePoint`, `stepAt`, `paintSteps` stay.

- [ ] **Step 1: Write the failing test** for the certified steps-only path: export `restep(places, stepAt) -> { places, changed }` from `scripts/places/certified.mjs`; test that it replaces `step` on every place, keeps every other field and the order, and counts the changes.

- [ ] **Step 2: Watch it fail, implement, watch it pass.** Wire `--steps-only` and the atlas into both scripts; delete `nightSteps.mjs` and its test; remove the NASA code and tests listed above; run the whole suite and `npx oxlint` (no unused imports left).

- [ ] **Step 3: Rebuild the places (both offline)**

Before rebuilding, count the committed places: `node -e` summing `places.length` over `public/places/osm/*.json` (skipping `cells.json` and `parks.json`), and save each place's old step by id to `.cache/old-steps.json` for the comparison below.


Run: `npm run places-certified -- --steps-only`
Run (background): `npm run places-osm -- --fixes-only`
Expected: certified prints how many steps changed. OSM prints the kept count, kinds and size and passes its size check (no "Too big"). Record the old and new kept counts, how many places joined and left the dark list, and five places whose step changed most, for the user.

- [ ] **Step 4: Commit** `scripts/build-osm-places.mjs scripts/build-certified.mjs scripts/places/certified.mjs scripts/places/certified.test.js scripts/places/nightSteps.mjs scripts/places/nightSteps.test.js src/map/lightSteps.js src/map/lightSteps.test.js public/places/osm src/map/places/certified.json` — `feat: give every certified place and park its light pollution step from the World Atlas, rebuild which parks count as dark, and remove the old NASA-based step estimate`

---

### Task 6: Final check and the spec

**Files:**
- Modify: `docs/superpowers/specs/2026-11-26-map-tool-design.md` (Data sources row for Light pollution, step 2's roadmap line, Hosting line: say the atlas arrived 2026-12-06, tiles are gray step tiles zoom 0–`STEPS_MAX_ZOOM` in `public/light`, built with `npm run light-tiles` from the unzipped atlas outside the repo)

- [ ] **Step 1:** Run the whole suite and `npx oxlint`. Expected: green, no new warnings.
- [ ] **Step 2:** `npm run build`. Expected: succeeds; `dist/light/` present with the same tile count.
- [ ] **Step 3:** Preview pass on phone (375 × 812) and wide: Darkness steps view, place list pills, a park marker's pill matches the map color under it, "This spot", red light, Pause animations unaffected.
- [ ] **Step 4: Commit** the spec — `docs: note that the Sky map's light pollution now comes from the World Atlas step tiles and how to rebuild them`
