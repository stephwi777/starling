# Sky Map Step 2: Light Pollution Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the light pollution layer to `/map`: the Night lights view (default) and the Darkness steps view, the scale, "Your sky at home" in the panel, and the "This spot" view for any clicked point.

**Architecture:** The atlas file (Falchi 2016) hasn't arrived, so, as the spec says, the 9 steps are estimated in the browser from NASA's Black Marble night-lights tiles (the method the approved mockup used: 3×3 tiles, blurred, classed into 9 steps). One small browser module turns tiles into steps through a MapLibre protocol (`starling-lights://`); everything else (painting, the home sentence, "This spot") asks it for steps, so switching to the atlas later only replaces how steps are made. All number and word logic lives in pure modules tested in Node; canvas and map code is checked in the preview.

**Tech Stack:** React 19, MapLibre GL JS 6.20 (`addProtocol`), OffscreenCanvas 2D, Vitest 5 in Node, astronomy-engine and Open-Meteo through existing `src/sky/` code.

**Spec:** `docs/superpowers/specs/2026-11-26-map-tool-design.md` (sections "The page", "Phones", "The answer sentence", "This spot view", "Markers", "Layers", "Light pollution scale", "Data sources and licenses", "Accessibility"). Step 1 plan: `docs/superpowers/plans/2026-12-03-sky-map-step-1.md`.

## Global Constraints

- No new packages (the user approves installs). Everything here uses what's installed.
- Nothing is committed until the user says so; task steps end at a green test run, not a commit.
- Don't edit `src/components/tools/toolList.js` or `src/pages/Tools.test.jsx` (another session's work).
- Code style: uppercase section headers (`// SETTINGS`, `/* SCALE */`, `{/* SPOT */}`), several blank lines between sections, no other comments, few classes.
- Accessibility first: 44px targets, keyboard reachable, words beside every color, reduced motion and Pause animations (`.still`) respected, red light from tokens.
- The page address never contains the visitor's home location; "This spot" isn't put in the address either.
- Night lights tiles: `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png`, max zoom 8.
- Night lights tint: "screen" blend of `rgb(36 31 94 / 0.55)`; red light tints dark red.
- Step colors (steps 2–9): `#2b2a72`, `#3a3392`, `#5244ac`, `#6e58bc`, `#8f6fc2`, `#b98aa8`, `#e2b484`, `#f6ead0`; opacities 135, 175, 205, 222, 232, 236, 240, 244 of 255; step 1 shows the base map.
- Map layer order: base map, light pollution, (clouds, aurora later), markers, labels.
- "Dark" means step 4 or less.
- Miles for saved places in the US, UK (`GB`), Liberia (`LR`) and Myanmar (`MM`); kilometers elsewhere.

## Review Focus

1. **Night lights won't load** (offline, NASA down): the layer stays empty, and the home sentence and "This spot" say light pollution is unavailable instead of claiming "Darkest (1 of 9)". Missing data must be `null`, never step 1. Tests in Tasks 2, 3 and 7.
2. **Points near the 180° line and the poles** (Fiji, Svalbard, a click past the world's edge): tile math wraps longitude and clamps latitude instead of asking for tiles that don't exist. Test in Task 2.
3. **Switching red light or the view while the map is open:** both views repaint in the new colors; no stale violet tiles in red light. Test in Task 4 (tile URLs carry the light), checked in the preview.
4. **Two quick clicks on the map:** the second spot's clouds never get the first spot's answer (old request aborted, late answers ignored). Checked in Task 7's preview step.
5. **Clicking the home dot or a control:** opens nothing; only empty map opens "This spot". Checked in Task 7's preview step.

---

## File Structure

| File | Job |
|---|---|
| `src/map/darkScale.js` (new) | The 9-step table and its words: facts per step, the home sentence, the Advanced line |
| `src/map/lightSteps.js` (new) | Pure: pixels to steps, steps to colored pixels, tile math |
| `src/map/lightTiles.js` (new) | Browser only: fetches night lights, builds and caches steps, paints tiles, registers `starling-lights://`, `skyStepAt` |
| `src/map/spotWords.js` (new) | Coordinates, distance and direction from home, units |
| `src/map/spotClouds.js` (new) | Tonight's clouds sentence for any point, reusing Tonight's code |
| `src/map/baseStyle.js` | Adds the two light pollution sources and layers |
| `src/map/layers.js` | Light pollution becomes ready |
| `src/components/map/LightScale.jsx` (new) | The scale, for the chip and the Layers card |
| `src/components/map/LayersMenu.jsx` | View choice under the Light pollution switch, scale on phones |
| `src/components/map/SpotView.jsx` (new) | The "This spot" panel view |
| `src/components/map/spotMarker.js` (new) | The cream pin |
| `src/components/map/ListView.jsx` | The home sky line |
| `src/components/map/MapCanvas.jsx` | Registers the protocol before the map is made |
| `src/pages/SkyMap.jsx`, `SkyMap.css`, `src/components/map/MapPanel.css` | Wiring, chip placement, new looks |
| `src/pages/Credits.jsx` | GIBS acknowledgement |

---

### Task 1: The darkness scale in words

**Files:**
- Create: `src/map/darkScale.js`
- Test: `src/map/darkScale.test.js`

**Interfaces:**
- Produces: `STEPS` (array of 9 `{ step, word, milkyWay, stars, range, bortle }`), `skyFacts(step: number|null) → object|null`, `homeSkyLine(name: string, step: number|null) → string|null`, `advancedLine(step) → string|null`, `DARK = 4`.

- [ ] **Step 1: Write the failing tests**

```js
test('the scale has 9 steps from Darkest to Very bright, with the spec’s words', () => {
  expect(STEPS.map(s => s.word)).toEqual(['Darkest', 'Very dark', 'Dark', 'Fairly dark', 'In between', 'Suburban', 'Bright', 'City', 'Very bright'])
  expect(STEPS.map(s => s.milkyWay)).toEqual(['Stunning', 'Stunning', 'Easy to see', 'Easy to see', 'Faint', 'Very faint', 'Not visible', 'Not visible', 'Not visible'])
  expect(STEPS.map(s => s.stars)).toEqual(['Over 5,000', 'About 4,000', 'About 2,500', 'About 1,500', 'About 1,000', 'About 600', 'About 400', 'About 200', 'Under 100'])
  expect(skyFacts(7).range).toBe('18.38–18.94')
  expect(skyFacts(1).range).toBe('21.99 and darker')
  expect(skyFacts(9).range).toBe('brighter than 17.80')
})

test('missing or out-of-range steps have no facts, never a made-up step', () => {
  expect(skyFacts(null)).toBeNull()
  expect(skyFacts(0)).toBeNull()
  expect(skyFacts(10)).toBeNull()
  expect(homeSkyLine('St. Louis', null)).toBeNull()
  expect(advancedLine(null)).toBeNull()
})

test('a bright home sky says how bright, how many stars and the Milky Way', () => {
  expect(homeSkyLine('St. Louis', 8)).toBe('Your sky in St. Louis is bright (8 of 9), so you’ll see about 200 stars and no Milky Way.')
  expect(homeSkyLine('Lyon', 5)).toBe('Your sky in Lyon is somewhat bright (5 of 9), so you’ll see about 1,000 stars and only a faint Milky Way.')
  expect(homeSkyLine('Tokyo', 9)).toBe('Your sky in Tokyo is very bright (9 of 9), so you’ll see fewer than 100 stars and no Milky Way.')
})

test('a dark home sky (4 or less) is celebrated', () => {
  expect(homeSkyLine('Marfa', 3)).toBe('Your sky is already dark (3 of 9)! The Milky Way should be easy to see from home.')
})

test('Advanced mode gets the brightness range and about-Bortle number', () => {
  expect(advancedLine(7)).toBe('18.38–18.94 mag/arcsec² · about Bortle 7')
})
```

- [ ] **Step 2: Run** `npx vitest run src/map/darkScale.test.js` — Expected: FAIL, module not found.
- [ ] **Step 3: Implement `src/map/darkScale.js`** from the spec's scale table. Sentence words for steps 5–9: `somewhat bright`, `bright`, `bright`, `bright`, `very bright`; Milky Way clauses: 5 `only a faint Milky Way`, 6 `only a very faint Milky Way`, 7–9 `no Milky Way`; stars clause lowercases the table value, step 9 says `fewer than 100 stars`. Use the typographic apostrophe `’`.
- [ ] **Step 4: Run** the same command — Expected: PASS.

---

### Task 2: Steps from pixels, and tile math

**Files:**
- Create: `src/map/lightSteps.js`
- Test: `src/map/lightSteps.test.js`

**Interfaces:**
- Consumes: `toRed(hex)` from `src/map/baseStyle.js`.
- Produces: `TILE = 256`, `STEP_COLORS` (`{ 2: '#2b2a72', … 9: '#f6ead0' }`), `STEP_ALPHAS` (index = step: `[0, 0, 135, 175, 205, 222, 232, 236, 240, 244]`), `stepFor(value) → 1..9`, `stepsFromPixels(blurred: Uint8ClampedArray, sharp: Uint8ClampedArray) → Uint8Array`, `paintSteps(steps: Uint8Array, light: 'normal'|'red') → Uint8ClampedArray`, `tilePoint(lon, lat, z) → { x, y, px, py }`, `stepAt(steps: Uint8Array|null, px, py) → number|null`.

- [ ] **Step 1: Write the failing tests**

```js
const pixel = (r, g, b) => new Uint8ClampedArray([r, g, b, 255])

test('brightness values fall into 9 steps at the mockup’s limits', () => {
  expect([0, 13.9, 14, 22, 32, 46, 64, 88, 120, 165, 300].map(stepFor)).toEqual([1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9])
})

test('a pixel’s step comes from its glow or its core, whichever is brighter', () => {
  expect([...stepsFromPixels(pixel(0, 0, 0), pixel(0, 0, 0))]).toEqual([1])
  expect([...stepsFromPixels(pixel(20, 20, 20), pixel(0, 0, 0))]).toEqual([3])
  expect([...stepsFromPixels(pixel(200, 200, 200), pixel(200, 200, 200))]).toEqual([9])
})

test('steps paint in the picked colors and opacities, step 1 left clear', () => {
  expect([...paintSteps(new Uint8Array([1, 9]), 'normal')]).toEqual([0, 0, 0, 0, 246, 234, 208, 244])
  expect([...paintSteps(new Uint8Array([2]), 'normal')]).toEqual([43, 42, 114, 135])
})

test('in red light the steps paint red, by brightness', () => {
  const red = toRed('#f6ead0')
  const expected = [1, 3, 5].map(i => parseInt(red.slice(i, i + 2), 16))

  expect([...paintSteps(new Uint8Array([9]), 'red')]).toEqual([...expected, 244])
})

test('a point finds its tile and pixel, wrapping at 180° and stopping short of the poles', () => {
  expect(tilePoint(0, 0, 1)).toEqual({ x: 1, y: 1, px: 0, py: 0 })
  expect(tilePoint(-180, 0, 1)).toMatchObject({ x: 0, px: 0 })
  expect(tilePoint(180, 0, 1)).toMatchObject({ x: 0, px: 0 })
  expect(tilePoint(190, 0, 1)).toEqual(tilePoint(-170, 0, 1))
  expect(tilePoint(0, 89, 3)).toMatchObject({ y: 0, py: 0 })
  expect(tilePoint(0, -89, 3)).toMatchObject({ y: 7, py: 255 })
})

test('a step is read from the tile, and missing tiles give no step', () => {
  const steps = new Uint8Array(TILE * TILE)
  steps[TILE * 3 + 2] = 7

  expect(stepAt(steps, 2, 3)).toBe(7)
  expect(stepAt(null, 2, 3)).toBeNull()
})
```

- [ ] **Step 2: Run** `npx vitest run src/map/lightSteps.test.js` — Expected: FAIL, module not found.
- [ ] **Step 3: Implement `src/map/lightSteps.js`.** Limits `[0, 14, 22, 32, 46, 64, 88, 120, 165]`; a pixel's value is `0.5r + 0.4g + 0.1b`; its step is `stepFor(Math.max(glow * 1.6, core * 0.9) - 6)` (the approved mockup's tuning). Web Mercator for `tilePoint`, latitude clamped to ±85.0511, longitude wrapped into [-180, 180), tile numbers clamped to 0…2^z − 1 and pixels to 0–255.
- [ ] **Step 4: Run** the same command — Expected: PASS.

---

### Task 3: Light tiles in the browser

**Files:**
- Create: `src/map/lightTiles.js`
- Modify: `src/components/map/MapCanvas.jsx` (register before `new maplibregl.Map`)
- Test: `src/map/lightTiles.test.js`

**Interfaces:**
- Consumes: Task 2's exports.
- Produces: `lightTileUrl(kind: 'night'|'steps', light) → string` (`starling-lights://night/{z}/{x}/{y}?light=normal`), `readTileUrl(url) → { kind, z, x, y, light }`, `registerLightTiles(maplibregl)` (safe to call twice), `skyStepAt(lon, lat) → Promise<number|null>` (always zoom 7, so the answer doesn't change with the map's zoom).

- [ ] **Step 1: Write the failing tests** (Node can test only the URL pieces; canvas code is checked in Step 5)

```js
test('tile addresses carry the view and the light, so red light gets new tiles', () => {
  expect(lightTileUrl('night', 'normal')).toBe('starling-lights://night/{z}/{x}/{y}?light=normal')
  expect(lightTileUrl('steps', 'red')).toBe('starling-lights://steps/{z}/{x}/{y}?light=red')
  expect(readTileUrl('starling-lights://steps/7/30/48?light=red')).toEqual({ kind: 'steps', z: 7, x: 30, y: 48, light: 'red' })
})
```

- [ ] **Step 2: Run** `npx vitest run src/map/lightTiles.test.js` — Expected: FAIL, module not found.
- [ ] **Step 3: Implement `src/map/lightTiles.js`.**
  - Night lights images are fetched once per tile (cache the promise, keyed `z/x/y` with `x` wrapped); a failed fetch resolves to `null`.
  - `buildSteps(z, x, y)`: draws the 3×3 neighborhood on a 768 px OffscreenCanvas, blurs a copy with `blur(clamp(0.11 · 2^z, 0.8, 40) px)`, passes both center 256 px regions to `stepsFromPixels`. Returns `null` when the center tile is missing. Cache at most 256 tiles of steps (drop the oldest).
  - Night tile: draw the image, fill the tint with `globalCompositeOperation = 'screen'` (`rgb(36 31 94 / 0.55)`; red light `rgb(70 12 10 / 0.55)` and then each pixel becomes `255·l, 143·l, 112·l` by luminance, as in the mockup). Steps tile: `paintSteps`. A missing tile returns a clear tile. Both return PNG `ArrayBuffer`s from `convertToBlob`.
  - `registerLightTiles` calls `maplibregl.addProtocol('starling-lights', …)` once.
  - In `MapCanvas.jsx`, call `registerLightTiles(maplibregl)` right after `setWorkerUrl`.
- [ ] **Step 4: Run** the same command — Expected: PASS.
- [ ] **Step 5: Check in the preview** (after Task 4 adds the layers): with Darkness steps on, St. Louis at zoom 7 shows bright steps over the city fading out to the countryside, and `skyStepAt(-90.2, 38.63)` resolves to 7–9. With the network tab blocking `gibs.earthdata.nasa.gov`, the map shows no light pollution and `skyStepAt` resolves to `null`.

---

### Task 4: The layers on the map

**Files:**
- Modify: `src/map/baseStyle.js`, `src/map/baseStyle.test.js`, `src/map/layers.js`, `src/map/layers.test.js`, `src/pages/SkyMap.jsx`

**Interfaces:**
- Consumes: `lightTileUrl` (Task 3).
- Produces: `starlingStyle(source, { roads, light, lights })` where `lights` is `'off' | 'night' | 'steps'` (default `'off'`). Source and layer ids `night-lights` and `darkness-steps`.

- [ ] **Step 1: Write the failing tests** in `baseStyle.test.js` and `layers.test.js`

```js
test('light pollution sits under the borders and labels, in two views', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal', lights: 'night' })
  const ids = style.layers.map(layer => layer.id)
  const firstBorder = ids.findIndex(id => id.startsWith('boundary'))

  expect(ids.indexOf('night-lights')).toBe(firstBorder - 2)
  expect(ids.indexOf('darkness-steps')).toBe(firstBorder - 1)
  expect(style.sources['night-lights']).toMatchObject({ type: 'raster', tileSize: 256, maxzoom: 8, tiles: [lightTileUrl('night', 'normal')] })
  expect(style.sources['darkness-steps'].tiles).toEqual([lightTileUrl('steps', 'normal')])
  for (const id of ['night-lights', 'darkness-steps']) expect(find(style, id).paint['raster-fade-duration']).toBe(0)
})

test('only the picked view shows, and none when light pollution is off', () => {
  const visible = lights => ['night-lights', 'darkness-steps'].map(id => find(starlingStyle(source, { roads: false, light: 'normal', lights }), id).layout.visibility)

  expect(visible('night')).toEqual(['visible', 'none'])
  expect(visible('steps')).toEqual(['none', 'visible'])
  expect(visible('off')).toEqual(['none', 'none'])
})

test('red light asks for red tiles', () => {
  expect(starlingStyle(source, { roads: false, light: 'red', lights: 'night' }).sources['night-lights'].tiles).toEqual([lightTileUrl('night', 'red')])
})
```

```js
test('light pollution is ready and starts on', () => {
  expect(readyLayers().map(layer => layer.id)).toEqual(['lights', 'roads'])
  expect(startLayers([]).lights).toBe(true)
})
```

- [ ] **Step 2: Run** `npx vitest run src/map` — Expected: the three style tests and the layers test FAIL.
- [ ] **Step 3: Implement.** In `starlingStyle`, add both sources (attribution `NASA Black Marble`) and both raster layers just before the first `boundary` layer. In `layers.js` set `lights` `ready: true`. In `SkyMap.jsx`, add `const [lightsView, setLightsView] = useState('night')` and pass `lights: layers.lights ? lightsView : 'off'` into the style memo (and its deps).
- [ ] **Step 4: Run** `npx vitest run src/map src/components/map src/pages/SkyMap.test.jsx` — Expected: PASS (update the step 1 Layers test that listed only `roads` among ready layers).
- [ ] **Step 5: Check in the preview:** Night lights show violet-tinted city lights by default; turning on red light repaints them dark red; Task 3 Step 5.

---

### Task 5: The view choice and the scale

**Files:**
- Create: `src/components/map/LightScale.jsx`, `src/components/map/LightScale.test.jsx`
- Modify: `src/components/map/LayersMenu.jsx`, `LayersMenu.test.jsx`, `src/components/map/MapPanel.css`, `src/pages/SkyMap.jsx`, `SkyMap.css`, `SkyMap.test.jsx`, `src/pages/Credits.jsx`

**Interfaces:**
- Consumes: `STEPS` (Task 1), `STEP_COLORS` (Task 2), `CALM.land` (baseStyle).
- Produces: `<LightScale view="night"|"steps" />`; `LayerSwitches` and `LayersMenu` take `lightsView` and `onLightsView(view)`; `NIGHT_STOPS` (three hex colors) exported from `LightScale.jsx`.

- [ ] **Step 1: Sample the night-lights legend colors** (build note 4). In the preview, paint a tinted night tile over St. Louis at zoom 7 and read its pixels: the darkest land color, the median color of lit pixels and the brightest pixel. Record them as `NIGHT_STOPS` (the first should be about `#141134`, tint over black).
- [ ] **Step 2: Write the failing tests**

```js
test('the Night lights scale names what it shows, from dark to brightest lights', () => {
  const html = renderToStaticMarkup(<LightScale view="night" />)

  expect(html).toContain('Night lights seen from space')
  expect(html).toContain('Dark')
  expect(html).toContain('Brightest lights')
  expect(html).toContain(NIGHT_STOPS[0])
})

test('the Darkness steps scale lists all 9 steps in words, with the colors seen on the map', () => {
  const html = renderToStaticMarkup(<LightScale view="steps" />)

  expect(html.match(/<li/g)).toHaveLength(9)
  for (const s of STEPS) expect(html).toContain(`${s.step}<span class="visually-hidden"> ${s.word}</span>`)
  expect(html).toContain(STEP_COLORS[9])
  expect(html).toContain('Estimated from NASA’s night lights')
})
```

```js
test('with light pollution on, a choice of two views sits under its switch', () => {
  const html = renderToStaticMarkup(<LayerSwitches layers={startLayers([])} lightsView="night" onChange={() => {}} onLightsView={() => {}} />)

  expect(html).toContain('<legend>Show light pollution as</legend>')
  expect(html).toMatch(/type="radio"[^>]*value="night"[^>]*checked/)
  expect(html).toContain('Darkness steps')
})

test('with light pollution off, the view choice goes away', () => {
  const html = renderToStaticMarkup(<LayerSwitches layers={{ ...startLayers([]), lights: false }} lightsView="night" onChange={() => {}} onLightsView={() => {}} />)

  expect(html).not.toContain('Show light pollution as')
})

test('the Layers card explains how the scale works', () => {
  const html = renderToStaticMarkup(<LayerSwitches layers={startLayers([])} lightsView="steps" onChange={() => {}} onLightsView={() => {}} />)

  expect(html).toContain('<summary>How the scale works</summary>')
  expect(html).toContain('Higher means more light.')
})
```

```js
test('the scale chip sits beside the panel, or the corner when it’s closed, and moves into Layers on phones', () => {
  expect(css).toMatch(/\.map-bottom-bar\[data-panel="closed"\]\s*{[^}]*left: 16px/)
  expect(css).toMatch(/@media \(width < 700px\)[\s\S]*\.map-bottom-bar \.map-scale\s*{[^}]*display: none/)
})
```

- [ ] **Step 3: Run** `npx vitest run src/components/map src/pages/SkyMap.test.jsx` — Expected: the new tests FAIL.
- [ ] **Step 4: Implement.**
  - `LightScale`: night view is a gradient bar of `NIGHT_STOPS` with "Dark" and "Brightest lights" under its ends; steps view is an `<ol>` of 9 swatches (step 1 uses `CALM.land`, others `STEP_COLORS` at their opacity), each with its number and a visually-hidden word, "Darkest" and "Very bright" under the ends, then a small line: "Estimated from NASA’s night lights until our sky-brightness atlas is added."
  - `LayerSwitches`: under the Light pollution switch, while it's on, a `<fieldset>` with `<legend>Show light pollution as</legend>` and two native radio inputs, "Night lights" and "Darkness steps", styled as two 44 px pills; below the key, `<LightScale>` while lights are on (CSS shows it only on phones), then a `<details>` "How the scale works": "Higher means more light. 1 is the darkest sky on Earth, 9 a city center. For now the steps are estimated from NASA’s pictures of night lights seen from space, so treat them as a guide."
  - `SkyMap.jsx`: pass `lightsView`/`setLightsView` to `LayersMenu`; render `<LightScale view={lightsView} />` inside `.map-bottom-bar` while lights are on, and give the bar `data-panel={open ? 'open' : 'closed'}`. Remove the bar's `:empty` hiding only if the chip makes it wrong.
  - `Credits.jsx`: add `{ text: 'Night lights imagery from NASA GIBS', href: 'https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api' }` to the map entry.
- [ ] **Step 5: Run** `npx vitest run src/components/map src/pages` — Expected: PASS.
- [ ] **Step 6: Check in the preview:** the chip beside the open panel and in the corner when closed; switching views swaps the map and the chip; on a 375 px wide window the chip is gone and the scale shows in the Layers card; red light turns the chip red.

---

### Task 6: Your sky at home

**Files:**
- Modify: `src/components/map/ListView.jsx`, `src/components/map/MapPanel.test.jsx`, `src/pages/SkyMap.jsx`, `src/components/map/MapPanel.css`

**Interfaces:**
- Consumes: `homeSkyLine` (Task 1), `skyStepAt` (Task 3), `shortName`'s town part (`place.name`).
- Produces: `ListView` takes `homeStep: number|null` and `placeName: string`.

- [ ] **Step 1: Write the failing tests**

```js
test('with a place set, the list opens with how dark the sky is at home', () => {
  const html = renderToStaticMarkup(<ListView isSample={false} placeName="St. Louis" homeStep={8} onSetPlace={none} onTown={none} onPlace={none} />)

  expect(html).toContain('<p class="map-home-sky">Your sky in St. Louis is bright (8 of 9), so you’ll see about 200 stars and no Milky Way.</p>')
})

test('while the step is unknown or failed, or with no place set, there is no sky line', () => {
  expect(renderToStaticMarkup(<ListView isSample={false} placeName="St. Louis" homeStep={null} onSetPlace={none} onTown={none} onPlace={none} />)).not.toContain('map-home-sky')
  expect(renderToStaticMarkup(<ListView isSample placeName="Anywhere" homeStep={3} onSetPlace={none} onTown={none} onPlace={none} />)).not.toContain('map-home-sky')
})
```

- [ ] **Step 2: Run** `npx vitest run src/components/map/MapPanel.test.jsx` — Expected: FAIL.
- [ ] **Step 3: Implement.** `ListView` shows the line under the search box. `SkyMap.jsx` keeps `homeStep` state, set from `skyStepAt(place.longitude, place.latitude)` whenever `placeKey` changes and the place isn't the sample; a newer place ignores an older answer.
- [ ] **Step 4: Run** the same command — Expected: PASS.
- [ ] **Step 5: Check in the preview** with St. Louis saved: the line appears within a few seconds, and doesn't change when the map zooms.

---

### Task 7: This spot

**Files:**
- Create: `src/map/spotWords.js`, `src/map/spotWords.test.js`, `src/map/spotClouds.js`, `src/map/spotClouds.test.js`, `src/components/map/SpotView.jsx`, `src/components/map/SpotView.test.jsx`, `src/components/map/spotMarker.js`
- Modify: `src/pages/SkyMap.jsx`, `src/components/map/MapPanel.css`

**Interfaces:**
- Consumes: `skyFacts`, `advancedLine` (Task 1); `skyStepAt` (Task 3); `wideCompass` from `src/sky/words.js`; `weatherUrl`, `nightWeather` (`src/sky/weather.js`), `buildNight` (`src/sky/night.js`), `bestWindow`, `shortVerdict` (`src/sky/best.js`).
- Produces: `usesMiles(country) → boolean`; `coordinates(lat, lon) → string`; `fromHome(home, spot) → string`; `spotClouds(spot, now, { signal, fetcher }) → Promise<string>`; `<SpotView spot step clouds home advanced onBack backRef />`; `addSpotMarker(maplibregl, map, spot) → Marker`.

- [ ] **Step 1: Write the failing tests**

```js
test('miles in the US, UK, Liberia and Myanmar; kilometers elsewhere', () => {
  expect(['US', 'GB', 'LR', 'MM'].every(usesMiles)).toBe(true)
  expect(usesMiles('FR')).toBe(false)
})

test('coordinates read with hemispheres', () => {
  expect(coordinates(38.627, -90.199)).toBe('38.63° N, 90.20° W')
  expect(coordinates(-33.9, 151.2)).toBe('33.90° S, 151.20° E')
})

test('distance from home comes with a direction, in the home’s units', () => {
  const stLouis = { country: 'US', latitude: 38.63, longitude: -90.2 }
  const lyon = { country: 'FR', latitude: 45.76, longitude: 4.84 }

  expect(fromHome(stLouis, { latitude: 37.83, longitude: -90.2 })).toBe('55 mi south of home')
  expect(fromHome(lyon, { latitude: 45.76, longitude: 5.84 })).toBe('78 km east of home')
  expect(fromHome(stLouis, { latitude: 38.631, longitude: -90.2 })).toBe('At home')
})
```

```js
test('tonight’s clouds at a spot use the spot’s own time zone and Tonight’s wording', async () => {
  const asked = []
  const fetcher = async url => { asked.push(url); return { ok: true, json: async () => clearNight } }
  const sentence = await spotClouds({ latitude: 38.63, longitude: -90.2 }, NOW, { fetcher })

  expect(asked[0]).toContain('timezone=auto')
  expect(sentence).toMatch(/^Clear and dark from /)
})

test('if the forecast fails, the spot says so plainly', async () => {
  const fetcher = async () => ({ ok: false, status: 500 })

  await expect(spotClouds({ latitude: 38.63, longitude: -90.2 }, NOW, { fetcher })).resolves.toBe('Clouds unavailable right now.')
})
```

(`clearNight` is a small Open-Meteo-shaped fixture built in the test file: `timezone: 'America/Chicago'`, `utc_offset_seconds`, hourly `time` covering the night after `NOW`, `cloud_cover` all 0, and `hourly_units`.)

```js
test('This spot shows its facts in words, with the safety note', () => {
  const html = view({ step: 7, clouds: 'Clear and dark from 7:12pm to 5:40am.' })

  expect(html).toContain('<h2 id="spot-title">This spot</h2>')
  expect(html).toContain('aria-label="Back to all places"')
  expect(html).toContain('38.63° N, 90.20° W')
  expect(html).toContain('55 mi south of home')
  expect(html).toContain('Bright · 7 of 9')
  expect(html).toContain('Not visible')
  expect(html).toContain('About 400')
  expect(html).toContain('Clear and dark from 7:12pm to 5:40am.')
  expect(html).toContain('Not a known place. Make sure it’s somewhere you’re allowed to be at night.')
  expect(html).not.toContain('mag/arcsec²')
})

test('while the step loads or fails, This spot says so instead of guessing', () => {
  expect(view({ step: undefined })).toContain('Checking…')
  expect(view({ step: null })).toContain('Light pollution unavailable right now.')
})

test('Advanced mode adds the brightness range; no home means no distance', () => {
  expect(view({ step: 7, advanced: true })).toContain('18.38–18.94 mag/arcsec² · about Bortle 7')
  expect(view({ step: 7, home: null })).not.toContain('of home')
})
```

(`view(props)` renders `SpotView` with the St. Louis home, a spot at 37.83, -90.2, `clouds: 'Checking…'` and `advanced: false` unless given.)

- [ ] **Step 2: Run** `npx vitest run src/map/spotWords.test.js src/map/spotClouds.test.js src/components/map/SpotView.test.jsx` — Expected: FAIL.
- [ ] **Step 3: Implement the pure parts.** `fromHome`: great-circle distance and initial bearing, rounded to whole units, "At home" under 1 unit. `spotClouds`: `weatherUrl({ latitude, longitude, timeZone: 'auto' })`, then `buildNight({ …spot, timeZone: raw.timezone }, 0, now)`, `nightWeather`, `bestWindow`, `shortVerdict`; any failure except an abort gives `'Clouds unavailable right now.'`.
- [ ] **Step 4: Implement `SpotView`, `spotMarker` and the wiring.**
  - `SpotView`: teal circle back arrow (the `ToolTitle` arrow's look, a `<button>` named "Back to all places"), `<h2>`, coordinates, distance (when there's a home), then tiles: Light pollution (word · n of 9), Milky Way, Stars you can see, Clouds tonight; Advanced line; the safety note. The panel's live region announces "Showing this spot".
  - `spotMarker`: a cream pin `span`, `role="img"`, `aria-label="This spot"`, colored from a theme token so red light works.
  - `SkyMap.jsx`: `map.on('click')` on empty map and Enter on the focused map canvas (its center) open the spot: drop or move the pin, show `SpotView` instead of `ListView`, grow the phone sheet, move focus to the back arrow, look up the step and the clouds (aborting the previous spot's request). Back removes the pin, shows the list and returns focus to the map canvas.
- [ ] **Step 5: Run** `npx vitest run src/map src/components/map src/pages` — Expected: PASS.
- [ ] **Step 6: Check in the preview:** clicking the countryside south of St. Louis shows a darker step than the city; two quick clicks end with the second spot's facts; clicking the home dot, the Layers button or the zoom buttons opens nothing; Enter on the focused map opens its center; Back returns focus to the map; on a phone-size window the sheet grows to show the spot.

---

### Task 8: Whole check

- [ ] **Step 1: Run** `npm test` and `npm run lint` — Expected: all tests pass; no new lint warnings in `src/map`, `src/components/map` or `src/pages/SkyMap*` beyond the existing intentional effect-dependency ones.
- [ ] **Step 2: Preview pass** with Pause animations on and off, red light on and off, desktop and 375 px: both views, the chip, the home line, This spot, and the Review Focus list.
- [ ] **Step 3: Update** the ledger at `.superpowers/sdd/2026-12-03-sky-map-step-2/progress.md` and the `tool-map` memory, then hand back to the user for review (no commit).

---

## Later, not in this plan

- Switching to the Falchi atlas when the file arrives: a build script makes 9-color pictures (zoom 0–7), and `buildSteps` reads them instead of estimating from night lights; nothing else changes. The "Estimated from NASA’s night lights" line then becomes "Sky brightness from the 2016 World Atlas (data from 2014)".
- The full answer sentence ("The nearest dark sky is…") and light pollution pills on places come with step 3 (places).
