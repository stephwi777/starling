# Sky map, step 1: base map and page. Implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the `/map` placeholder with the real Sky map page: a full-screen calm MapLibre map under the site header, the side panel (bottom sheet on phones), search, the home dot, the no-location state, the Layers menu (Roads only for now), links into the map, and the footer below.

**Architecture:** Pure logic lives in `src/map/` (the Starling base map style, layer list, address reading and writing, start view and moves, search) and is tested in Node. React pieces live in `src/components/map/` and the page in `src/pages/SkyMap.jsx`; they are tested with `renderToStaticMarkup` like the rest of the site, and MapLibre itself is loaded with a dynamic `import()` inside an effect, so tests never load it and it stays out of every other page's code.

**Tech Stack:** React 19, React Router 8, Vite 8, Vitest 5 (Node, no DOM), MapLibre GL JS 6.x (new package, needs the user's OK), OpenFreeMap vector tiles.

**Spec:** `docs/superpowers/specs/2026-11-26-map-tool-design.md` (read "How it works", "Accessibility", "Notes for the build" and build step 1). Look reference: `mockups/tool-map.html` (round 2, approved).

## Global Constraints

- Code style (user): uppercase section headers (`// MAIN CONTENT`, `/* PANEL */`, `{/* SEARCH */}`), several blank lines between sections, **no other comments**, as few CSS classes as possible.
- `maplibre-gl` is installed **only after the user says yes** in chat. No other packages.
- Don't touch `src/components/tools/toolList.js`, `src/pages/Tools.test.jsx` or other tools' files: another session has uncommitted changes there. The map tile stays "not ready" until step 3.
- **No commits** until the user has seen the page; each task ends with its tests passing instead.
- Page name "Sky map"; route `/map` (not `/tools/map`); page title `Sky map | Starling`.
- Calm base colors (mockup base 3): land `#141738`, water `#080a1f`, green `#141738`, town `#141738`, road `#262960`, major `#2f3170`, motorway `#2c2e6c`, border `#3a3680`, label `#c9cbea`, faint `#8f91c4`, halo `#0d0f28`.
- Solid controls (`--high` fill, about 22px corners, soft shadow), no glass, no borders. Every target at least 44px. Colors from theme tokens so red light works.
- No fly or slide animation when `prefers-reduced-motion: reduce` matches or the root has the `still` class (Pause animations).
- The address never contains the visitor's home location.
- Night lights, light pollution, places, aurora and clouds are later steps. Their switches stay hidden here.

## Review Focus

1. **No saved place** (sample place): the map opens on the world, no home dot, no "Back to my place", the panel says "Set your location to see places near you", and search still works. Tests in Tasks 3, 6 and 7.
2. **Broken or hand-typed links** (`?at=abc`, `?at=95,0,4`, `?layers=lasers`, `?place=<script>`): ignored quietly, the page opens normally. Tests in Task 2.
3. **Search when the network is down**, or the visitor types fast: a plain "Search isn't working right now" line, no stale results from an earlier word. Tests in Task 4.
4. **Red light switched on while the map is open:** the base map recolors right away with no blue left. Tests in Task 1, check in Task 9.
5. **Reaching the footer:** the wheel over the map zooms the map, but scrolling the panel to its end carries on to the page, so the footer is reachable on computers and phones, and the map never hides under the header (even when the header wraps on small screens). Check in Task 9.

---

### Task 1: The Starling base map style

**Files:**
- Create: `src/map/openfreemap-dark.json` (saved copy of OpenFreeMap's Dark style)
- Create: `src/map/baseStyle.js`
- Test: `src/map/baseStyle.test.js`
- Modify: `package.json`, `package-lock.json` (only `maplibre-gl`, after the user's OK)

**Interfaces:**
- Produces: `CALM` (palette object, keys `land water green town road major motorway border label faint halo`), `toRed(hex: string) -> string`, `paletteFor(light: 'normal' | 'red') -> palette`, `starlingStyle(source: StyleSpec, { roads: boolean, light: 'normal' | 'red' }) -> StyleSpec`.

- [ ] **Step 1: Ask the user to OK installing `maplibre-gl`, then install it**

Run: `npm install maplibre-gl@6`
Expected: `package.json` lists `maplibre-gl` under dependencies.

- [ ] **Step 2: Save the OpenFreeMap Dark style**

Run: `curl -s https://tiles.openfreemap.org/styles/dark -o src/map/openfreemap-dark.json && node -e "JSON.parse(require('fs').readFileSync('src/map/openfreemap-dark.json','utf8')).layers.length"`
Expected: prints a layer count (no JSON error).

- [ ] **Step 3: Write the failing tests**

```js
import source from './openfreemap-dark.json'
import { CALM, paletteFor, starlingStyle, toRed } from './baseStyle.js'

const find = (style, id) => style.layers.find(layer => layer.id === id)
const starting = (style, start) => style.layers.filter(layer => layer.id.startsWith(start))

test('the saved style still has every layer the Starling rules name', () => {
  for (const id of ['background', 'water', 'waterway', 'landuse_residential', 'landuse_park', 'water_name', 'place_other', 'place_suburb', 'place_village', 'place_town', 'place_city', 'place_city_large', 'place_state']) expect(find(source, id), id).toBeTruthy()
  for (const start of ['landcover', 'highway_motorway', 'highway_major', 'highway', 'boundary', 'building', 'road_']) expect(starting(source, start).length, start).toBeGreaterThan(0)
})

test('the calm map is deep night colors with no roads, buildings, rails or quiet labels', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal' })
  expect(find(style, 'background').paint['background-color']).toBe(CALM.land)
  expect(find(style, 'water').paint['fill-color']).toBe(CALM.water)
  for (const layer of style.layers.filter(l => /^(highway|building|aeroway|railway|road_)/.test(l.id))) expect(layer.layout.visibility, layer.id).toBe('none')
  for (const id of ['water_name', 'place_other', 'place_suburb', 'place_village']) expect(find(style, id).layout.visibility).toBe('none')
  expect(find(style, 'ne2_shaded')).toBeUndefined()
  expect(style.sources.ne2_shaded).toBeUndefined()
})

test('towns, cities and states get bigger bold labels with a night halo', () => {
  const style = starlingStyle(source, { roads: false, light: 'normal' })
  expect(find(style, 'place_city_large').layout['text-size']).toBe(17)
  expect(find(style, 'place_city').layout['text-size']).toBe(16)
  expect(find(style, 'place_town').layout['text-size']).toBe(14)
  expect(find(style, 'place_state').layout['text-size']).toBe(13)
  expect(find(style, 'place_city').layout['text-font']).toEqual(['Noto Sans Bold'])
  expect(find(style, 'place_city').paint['text-color']).toBe(CALM.label)
  expect(find(style, 'place_state').paint['text-color']).toBe(CALM.faint)
  for (const layer of style.layers.filter(l => l.type === 'symbol')) {
    expect(layer.paint['text-halo-color']).toBe(CALM.halo)
    expect(layer.paint['text-halo-width']).toBe(1.6)
    expect(layer.layout['text-transform']).toBe('none')
  }
})

test('the Roads switch brings back highway lines in three quiet shades, never their labels', () => {
  const style = starlingStyle(source, { roads: true, light: 'normal' })
  const lines = style.layers.filter(l => l.id.startsWith('highway') && l.type === 'line')
  expect(lines.every(l => l.layout.visibility === 'visible')).toBe(true)
  expect(starting(style, 'highway_motorway').find(l => l.type === 'line').paint['line-color']).toBe(CALM.motorway)
  expect(starting(style, 'highway_major').find(l => l.type === 'line').paint['line-color']).toBe(CALM.major)
  expect(style.layers.filter(l => l.id.startsWith('highway') && l.type === 'symbol').every(l => l.layout.visibility === 'none')).toBe(true)
})

test('red light turns every color into the same red, by brightness', () => {
  expect(toRed('#ffffff')).toBe('#ff8f70')
  expect(toRed('#000000')).toBe('#000000')
  expect(paletteFor('red').land).toBe(toRed(CALM.land))
  expect(find(starlingStyle(source, { roads: false, light: 'red' }), 'background').paint['background-color']).toBe(toRed(CALM.land))
})

test('the saved style is never changed', () => {
  const before = JSON.stringify(source)
  starlingStyle(source, { roads: true, light: 'red' })
  expect(JSON.stringify(source)).toBe(before)
})
```

- [ ] **Step 4: Run the tests to make sure they fail**

Run: `npx vitest run src/map/baseStyle.test.js`
Expected: FAIL, `baseStyle.js` not found. (If the first test fails on a layer id after it exists, OpenFreeMap renamed a layer: tell the user and match the new id.)

- [ ] **Step 5: Write `src/map/baseStyle.js`**

`starlingStyle` deep-copies `source` (`structuredClone`), deletes the `ne2_shaded` layer and source, then applies the mockup's `recolor()` rules (`mockups/tool-map.html`, `function recolor`) to each layer's `paint`/`layout` objects, creating them when missing. `toRed` is the mockup's formula, unchanged:

```js
export function toRed(hex) {
  const n = parseInt(hex.slice(1), 16)
  const l = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255
  const k = Math.pow(l, 0.85)
  const c = v => Math.round(v * k).toString(16).padStart(2, '0')

  return `#${c(255)}${c(143)}${c(112)}`
}
```

- [ ] **Step 6: Run the tests to make sure they pass**

Run: `npx vitest run src/map/baseStyle.test.js`
Expected: PASS (6 tests).

---

### Task 2: Layers list and the map's address

**Files:**
- Create: `src/map/layers.js`, `src/map/mapAddress.js`
- Test: `src/map/layers.test.js`, `src/map/mapAddress.test.js`

**Interfaces:**
- Produces:
  - `LAYERS: Array<{ id, name, note, on: boolean, ready: boolean }>`, in this order and with this copy:
    - `lights`, "Light pollution", "How bright the sky is", on, not ready
    - `roads`, "Roads", "Highways and main roads", off, **ready**
    - `places`, "Stargazing places", "Dark-sky places, parks and viewpoints", on, not ready
    - `observatories`, "Observatories", "Observatories and planetariums", on, not ready
    - `aurora`, "Aurora", "Where the aurora is right now", off, not ready
    - `clouds`, "Clouds", "Satellite, then forecast clouds", off, not ready
  - `readyLayers() -> Layer[]`
  - `startLayers(linked: string[]) -> Record<id, boolean>`: the `on` defaults, plus every linked id turned on.
  - `readMapAddress(search: string) -> { at: { lat, lon, zoom } | null, layers: string[], place: string | null }`
  - `writeMapAddress({ layers: Record<id, boolean>, place: string | null }) -> string` (`''` or a string starting with `?`).

- [ ] **Step 1: Write the failing tests**

```js
test('only Roads is ready in step 1', () => {
  expect(readyLayers().map(layer => layer.id)).toEqual(['roads'])
})

test('a link turns layers on over the defaults', () => {
  expect(startLayers(['roads'])).toEqual({ lights: true, roads: true, places: true, observatories: true, aurora: false, clouds: false })
})
```

```js
test('a view link opens there, with the zoom kept between 1 and 13', () => {
  expect(readMapAddress('?at=38.63,-90.2,9').at).toEqual({ lat: 38.63, lon: -90.2, zoom: 9 })
  expect(readMapAddress('?at=38.63,-90.2,20').at.zoom).toBe(13)
})

test('broken view links are ignored', () => {
  for (const at of ['abc', '95,0,4', '38,-200,4', '38,-90', '']) expect(readMapAddress(`?at=${at}`).at, at).toBeNull()
})

test('layer links keep known layers that start off, once each, in menu order', () => {
  expect(readMapAddress('?layers=clouds,aurora,clouds,lasers,lights').layers).toEqual(['aurora', 'clouds'])
})

test('place ids are plain words with dashes, anything else is ignored', () => {
  expect(readMapAddress('?place=stacy-park').place).toBe('stacy-park')
  expect(readMapAddress('?place=%3Cscript%3E').place).toBeNull()
})

test('the address lists only the layers turned on beyond the defaults, and the open place', () => {
  expect(writeMapAddress({ layers: startLayers([]), place: null })).toBe('')
  expect(writeMapAddress({ layers: startLayers(['roads']), place: 'stacy-park' })).toBe('?layers=roads&place=stacy-park')
})

test('the address never holds a view, so it can never hold home', () => {
  expect(writeMapAddress({ layers: startLayers(['roads', 'clouds']), place: null })).not.toContain('at=')
})
```

- [ ] **Step 2: Run the tests to make sure they fail**

Run: `npx vitest run src/map/layers.test.js src/map/mapAddress.test.js`
Expected: FAIL, modules not found.

- [ ] **Step 3: Write `layers.js` and `mapAddress.js`**

The linkable ids are the `LAYERS` with `on: false`, so the two files never disagree. Place ids match `/^[a-z0-9-]{1,80}$/`. `at` needs three finite numbers, latitude within ±90 and longitude within ±180.

- [ ] **Step 4: Run the tests to make sure they pass**

Run: `npx vitest run src/map/layers.test.js src/map/mapAddress.test.js`
Expected: PASS (9 tests).

---

### Task 3: Where the map opens, and moving it gently

**Files:**
- Create: `src/map/view.js`
- Test: `src/map/view.test.js`

**Interfaces:**
- Produces:
  - `WORLD = { center: [0, 20], zoom: 1.4 }`, `HOME_ZOOM = 6.5`, `TOWN_ZOOM = 9`
  - `startView({ place, isSample, at }) -> { center: [lon, lat], zoom }`
  - `motionOff(root = document.documentElement, media = globalThis.matchMedia) -> boolean`
  - `moveMap(map, { center, zoom }, still: boolean) -> void`

- [ ] **Step 1: Write the failing tests**

```js
const stLouis = { name: 'St. Louis', latitude: 38.63, longitude: -90.2 }

test('a view link wins, then home, then the whole world when no place is set', () => {
  expect(startView({ place: stLouis, isSample: false, at: { lat: 10, lon: 20, zoom: 5 } })).toEqual({ center: [20, 10], zoom: 5 })
  expect(startView({ place: stLouis, isSample: false, at: null })).toEqual({ center: [-90.2, 38.63], zoom: HOME_ZOOM })
  expect(startView({ place: stLouis, isSample: true, at: null })).toEqual(WORLD)
})

test('moves jump with no animation when motion is off, and fly otherwise', () => {
  const calls = []
  const map = { jumpTo: o => calls.push(['jump', o]), flyTo: o => calls.push(['fly', o]) }
  moveMap(map, { center: [1, 2], zoom: 9 }, true)
  moveMap(map, { center: [1, 2], zoom: 9 }, false)
  expect(calls.map(call => call[0])).toEqual(['jump', 'fly'])
})

test('Pause animations and the reduced motion setting both turn motion off', () => {
  const root = still => ({ classList: { contains: name => still && name === 'still' } })
  const media = reduce => () => ({ matches: reduce })
  expect(motionOff(root(true), media(false))).toBe(true)
  expect(motionOff(root(false), media(true))).toBe(true)
  expect(motionOff(root(false), media(false))).toBe(false)
})
```

- [ ] **Step 2: Run the tests to make sure they fail**

Run: `npx vitest run src/map/view.test.js`
Expected: FAIL, module not found.

- [ ] **Step 3: Write `src/map/view.js`**

`moveMap` uses `flyTo({ center, zoom, duration: 1200 })` when moving and `jumpTo({ center, zoom })` when still.

- [ ] **Step 4: Run the tests to make sure they pass**

Run: `npx vitest run src/map/view.test.js`
Expected: PASS (3 tests).

---

### Task 4: Search towns (and later, our own places)

**Files:**
- Create: `src/map/mapSearch.js`, `src/place/searchWords.js`, `src/components/map/MapSearch.jsx`
- Modify: `src/components/PlaceDialog.jsx` (import `foundMessage` and `searchFailed` from `searchWords.js` instead of keeping its own copies), `src/components/ui/SearchGlyph.jsx` (add `size = 16`)
- Test: `src/map/mapSearch.test.js`, `src/place/searchWords.test.js`, `src/components/map/MapSearch.test.jsx`

**Interfaces:**
- Consumes: `searchPlaces(query, signal)` and `SearchError` from `src/place/placeApi.js`; `moveMap`, `TOWN_ZOOM` from Task 3.
- Produces:
  - `searchMap(query: string, { signal, places = [], findTowns = searchPlaces }) -> Promise<Result[]>`, where a place is `{ id, name, kindName, latitude, longitude }` and a Result is `{ kind: 'place' | 'town', id, name, detail, latitude, longitude }`. Our places come first; town ids are `` `${name} ${latitude} ${longitude}` ``; town `detail` is region and country joined by ", "; place `detail` is `kindName`.
  - `foundMessage(count, text) -> string`, `searchFailed: string` (moved word for word from `PlaceDialog.jsx`).
  - `<MapSearch places onTown={result => …} onPlace={result => …} />`
  - `<SearchGlyph size={20} />`

- [ ] **Step 1: Write the failing tests**

```js
const stacy = { id: 'stacy-park', name: 'Stacy Park', kindName: 'Urban night sky place', latitude: 38.67, longitude: -90.39 }
const cote = { id: 'cote-park', name: 'Côté Park', kindName: 'Park', latitude: 45, longitude: -73 }
const town = { name: 'Stacyville', region: 'Maine', country: 'US', latitude: 46.1, longitude: -68.5 }

test('our own places come before towns', async () => {
  const results = await searchMap('stacy', { places: [stacy], findTowns: async () => [town] })
  expect(results.map(r => r.kind)).toEqual(['place', 'town'])
  expect(results[1]).toMatchObject({ name: 'Stacyville', detail: 'Maine, US' })
})

test('place names match without accents or capitals', async () => {
  expect((await searchMap('COTE', { places: [cote], findTowns: async () => [] }))[0].id).toBe('cote-park')
})

test('one letter searches nothing', async () => {
  let asked = false
  expect(await searchMap('s', { places: [stacy], findTowns: async () => { asked = true; return [] } })).toEqual([])
  expect(asked).toBe(false)
})

test('when town search fails, our places still show, and with none it says search failed', async () => {
  const broken = async () => { throw new SearchError() }
  expect((await searchMap('stacy', { places: [stacy], findTowns: broken })).length).toBe(1)
  await expect(searchMap('zzz', { places: [stacy], findTowns: broken })).rejects.toBeInstanceOf(SearchError)
})

test('a search replaced by a newer one stops quietly', async () => {
  const aborted = async () => { throw new DOMException('stop', 'AbortError') }
  await expect(searchMap('stacy', { findTowns: aborted })).rejects.toMatchObject({ name: 'AbortError' })
})
```

```js
test('found messages read plainly', () => {
  expect(foundMessage(0, 'zzz')).toBe('No places match ‘zzz’. Check the spelling or try a nearby town.')
  expect(foundMessage(1, 'x')).toBe('1 place found')
  expect(foundMessage(3, 'x')).toBe('3 places found')
})
```

```jsx
test('the map search looks like the site’s other search boxes, with a bigger glass', () => {
  const html = renderToStaticMarkup(<MapSearch places={[]} onTown={() => {}} onPlace={() => {}} />)
  expect(html).toContain('role="search"')
  expect(html).toContain('placeholder="Search a place"')
  expect(html).toContain('width="20"')
  expect(html).toContain('aria-live="polite"')
})
```

- [ ] **Step 2: Run the tests to make sure they fail**

Run: `npx vitest run src/map/mapSearch.test.js src/place/searchWords.test.js src/components/map/MapSearch.test.jsx`
Expected: FAIL, modules not found.

- [ ] **Step 3: Write the code**

- `searchMap` folds names with `normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()` and keeps places whose folded name includes the folded query. It lets `AbortError` through. On any other town failure it returns the places it found, or throws `SearchError` if there are none.
- `MapSearch` behaves like `PlaceDialog`'s search: 300 ms wait, the earlier request aborted, the status line (`foundMessage` / `searchFailed`) in an `aria-live="polite"` paragraph, and results as a list of buttons (name in `<strong>`, detail in a `<span>`).
- Choosing a town calls `onTown` and clears the box. The page then moves the map there (`TOWN_ZOOM`) and announces "Showing {name}". The visitor's saved place never changes.
- Escape clears the box.
- Look: the pill from `.calendar-search` in `src/pages/Calendar.css` (same fills, hover, beak focus ring, 44px height), copied into `src/components/map/MapPanel.css` as `.map-search`, with the left padding widened for the 20px glass.

- [ ] **Step 4: Run the tests to make sure they pass, including the location window's**

Run: `npx vitest run src/map src/place src/components/map`
Expected: PASS.

---

### Task 5: The header slides into place on the map

Claude's reading of the user's note, to confirm when they review this plan: on `/map` the header becomes a compact solid bar across the full width, as in the mockup. The logo and location button glide out to the edges and the bar slims down, instead of jumping.

**Files:**
- Modify: `src/fullScreen.js`, `src/components/Header.jsx`, `src/components/Header.css`
- Test: `src/fullScreen.test.js`, `src/components/Header.test.js` → rename to `Header.test.jsx`

**Interfaces:**
- Produces: `isMapPage(pathname: string) -> boolean`; the header gets the class `on-map` on the map page.

- [ ] **Step 1: Write the failing tests**

```js
test('the map page is /map, with or without a trailing slash, and nothing else', () => {
  expect(isMapPage('/map')).toBe(true)
  expect(isMapPage('/map/')).toBe(true)
  expect(isMapPage('/mapping')).toBe(false)
  expect(isMapPage('/tools/map')).toBe(false)
})
```

Keep the existing "header menu styles only apply inside the header" test in the renamed file.

```jsx
function header(path) {
  const place = { place: SAMPLE_PLACE, isSample: true, openPicker: () => {} }
  return renderToStaticMarkup(<MemoryRouter initialEntries={[path]}><PlaceContext value={place}><Header /></PlaceContext></MemoryRouter>)
}

test('the header turns into the slim map bar only on the map', () => {
  expect(header('/map')).toContain('class="header on-map"')
  expect(header('/tonight')).toContain('class="header"')
})

test('the map bar slides with a transition that reduced motion turns off', () => {
  const css = readFileSync(new URL('./Header.css', import.meta.url), 'utf8')
  expect(css).toMatch(/\.header\.on-map \.bar\s*{[^}]*max-width/)
  expect(css).toMatch(/\.bar\s*{[^}]*transition/)
  expect(css).toMatch(/prefers-reduced-motion[\s\S]*\.bar/)
})
```

- [ ] **Step 2: Run the tests to make sure they fail**

Run: `npx vitest run src/fullScreen.test.js src/components/Header.test.jsx`
Expected: FAIL, `isMapPage` not exported and no `on-map` class.

- [ ] **Step 3: Write the code**

`Header` reads `useLocation().pathname`, and its class is built from `scrolled` and `isMapPage`. CSS for `.header.on-map`:
- Background `var(--zenith)` at every width.
- `.bar`: `max-width: calc(100vw - 48px)`, `padding: 10px 24px`.
- Logo: `font-size: 1.4rem`, `svg` height `38px`.
- `.bar`, `.logo` and `.logo svg` get `transition: max-width 0.35s ease, padding 0.35s ease, font-size 0.35s ease, height 0.35s ease`.
- Add `.bar`, `.logo` and `.logo svg` to the existing reduced-motion block. `.still *` in `MotionToggle.css` already covers Pause animations; check that it turns off transitions, and add a rule if it doesn't.

- [ ] **Step 4: Run the tests to make sure they pass**

Run: `npx vitest run src/fullScreen.test.js src/components/Header.test.jsx`
Expected: PASS.

---

### Task 6: The map stage, the route and the home dot

**Files:**
- Create: `src/pages/SkyMap.jsx`, `src/pages/SkyMap.css`, `src/components/map/MapCanvas.jsx`, `src/components/map/homeMarker.js`, `src/components/map/MapButtons.jsx`
- Modify: `src/App.jsx` (lazy `SkyMap` replaces the `map` Placeholder route)
- Test: `src/pages/SkyMap.test.jsx`

**Interfaces:**
- Consumes: `starlingStyle` (Task 1); `startLayers`, `readMapAddress`, `writeMapAddress` (Task 2); `startView`, `moveMap`, `motionOff` (Task 3); `usePlace`, `useSettings` (`light`), `shortName`.
- Produces:
  - `<MapCanvas view style onMap={(map, maplibregl) => …} />`: renders `<div className="map-canvas">`. In an effect it runs `import('maplibre-gl')`, then creates the map with:
    - `minZoom: 1`, `maxZoom: 13`
    - `attributionControl: { compact: true }`
    - `locale: { 'Map.Title': 'Map. Arrow keys move it, plus and minus zoom.' }`
    - It skips creating the map if it was unmounted first, and calls `map.remove()` on unmount.
    - When `style` changes it calls `map.setStyle(style, { diff: true })`.
  - `addHomeMarker(maplibregl, map, place) -> Marker`: a `span.home-dot` with `role="img"` and `aria-label` `Your place: {shortName(place)}`, an 18px solid `var(--beak)` dot with a 3px `var(--zenith)` ring.
  - `<MapButtons home={boolean} onZoomIn onZoomOut onHome />`: labels "Zoom in", "Zoom out", "Back to my place". The last shows only when `home` is true. 44px round solid buttons, bottom right; zoom buttons hidden under 700px.
  - Page markup: `<main className="map-page">` › `<section className="map-stage" aria-label="Map of stargazing places and light pollution">` holding `MapCanvas`, the panel slot (Task 7), the Layers slot (Task 8), an empty `<div className="map-bottom-bar" />` for the clouds timeline, and `MapButtons`.

- [ ] **Step 1: Write the failing tests**

```jsx
beforeAll(() => vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })))

function page(address = '', isSample = true) {
  const place = { place: { ...SAMPLE_PLACE, name: 'St. Louis', latitude: 38.63, longitude: -90.2 }, isSample, openPicker: () => {} }
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/map${address}`]}>
      <PlaceContext value={place}><SettingsContext value={{ mode: 'hobbyist', light: 'normal' }}><SkyMap /></SettingsContext></PlaceContext>
    </MemoryRouter>,
  )
}

test('the page is the Sky map, with the map named for screen readers', () => {
  const html = page()
  expect(html).toContain('<title>Sky map | Starling</title>')
  expect(html).toContain('aria-label="Map of stargazing places and light pollution"')
})

test('without a place there is no way back home; with one there is', () => {
  expect(page('', true)).not.toContain('Back to my place')
  expect(page('', false)).toContain('Back to my place')
})

test('zoom buttons are there, and room is kept for the clouds timeline', () => {
  const html = page()
  expect(html).toContain('aria-label="Zoom in"')
  expect(html).toContain('aria-label="Zoom out"')
  expect(html).toContain('class="map-bottom-bar"')
})
```

- [ ] **Step 2: Run the tests to make sure they fail**

Run: `npx vitest run src/pages/SkyMap.test.jsx`
Expected: FAIL, `SkyMap.jsx` not found.

- [ ] **Step 3: Write the code**

- **Address.** `SkyMap` reads the address once, in a `useState` initializer: `readMapAddress(location.search)`. The `at` view is used only to open the map. An effect writes `writeMapAddress({ layers, place: null })` with `navigate({ search }, { replace: true })` whenever layers change, starting on mount, so a view link drops out of the address after it's used.
- **Style.** The style is `useMemo(() => starlingStyle(source, { roads: layers.roads, light }), [layers.roads, light])`.
- **Home dot.** On `onMap`, the page adds the home dot when `!isSample`. When the saved place changes after the first render, it moves the dot and calls `moveMap` to the new home.
- **Buttons.** Zoom calls `map.zoomIn({ animate: !motionOff() })` and `map.zoomOut` the same way. "Back to my place" calls `moveMap` to `startView({ place, isSample: false, at: null })`.
- **Layout (`SkyMap.css`).**
  - `.map-page { padding-top: var(--header-height) }`.
  - `.map-stage { position: relative; height: calc(100dvh - var(--header-height)); overflow: hidden; background: var(--zenith) }`.
  - `.map-canvas { position: absolute; inset: 0 }`.
  - Import `maplibre-gl/dist/maplibre-gl.css` here.
  - Restyle the attribution in tokens: small `--mist` text on `--high`.
  - `.map-bottom-bar:empty { display: none }`. When filled, it sits bottom center between the panel's right edge (386px) and the buttons.
- **Route.** In `App.jsx`, add `const SkyMap = lazy(() => import('./pages/SkyMap.jsx'))`, and `/map` renders `<SkyMap />`. The footer still shows (the map isn't in `FULL_SCREEN`).

- [ ] **Step 4: Run the tests to make sure they pass**

Run: `npx vitest run src/pages/SkyMap.test.jsx`
Expected: PASS.

- [ ] **Step 5: See it in the browser**

Start the `dev` preview and open `/starling/map`.
Expected: the calm deep-night map under the slim header, bold town labels, no roads, the yellow home dot on St. Louis (or the world with no dot), and no console errors.

---

### Task 7: The side panel, the bottom sheet and the list view

**Files:**
- Create: `src/components/map/MapPanel.jsx`, `src/components/map/ListView.jsx`, `src/components/map/MapPanel.css`
- Modify: `src/pages/SkyMap.jsx`
- Test: `src/components/map/MapPanel.test.jsx`, `src/pages/SkyMap.test.jsx`

**Interfaces:**
- Consumes: `MapSearch` (Task 4), `moveMap`, `TOWN_ZOOM`, `motionOff` (Task 3), `usePlace().openPicker`, `PressButton`, `Chevron`.
- Produces:
  - `<MapPanel sheet open expanded onClose onExpand closeRef>{children}</MapPanel>`: an `<aside aria-labelledby="map-title">` with `<h1 id="map-title">Sky map</h1>`.
    - Side panel: a ✕ button with `aria-label="Close the panel"`.
    - Bottom sheet (`sheet`): a handle button with `aria-expanded` and the text "Show more" / "Show less" instead of ✕.
  - `<ListView isSample onSetPlace onTown onPlace />`, in this order:
    1. `MapSearch`.
    2. When `isSample`: a paragraph "Set your location to see places near you" and `<PressButton onClick={onSetPlace}>Set your location</PressButton>`.
    3. A link "Find star parties near you" to NASA Night Sky Network's event search (`https://nightsky.jpl.nasa.gov/event-search.cfm`; check that this address still opens the search before using it), `target="_blank" rel="noreferrer"`, ending in `<Chevron />`.
  - Page: a "Places near you" opener button, shown only when the side panel is closed.

- [ ] **Step 1: Write the failing tests**

```jsx
const list = isSample => renderToStaticMarkup(<ListView isSample={isSample} onSetPlace={() => {}} onTown={() => {}} onPlace={() => {}} />)

test('the side panel has the Sky map heading and a named close button', () => {
  const html = renderToStaticMarkup(<MapPanel sheet={false} open expanded={false} onClose={() => {}} onExpand={() => {}}>x</MapPanel>)
  expect(html).toContain('<h1 id="map-title">Sky map</h1>')
  expect(html).toContain('aria-label="Close the panel"')
})

test('on phones the panel is a sheet that grows with its handle, never closed', () => {
  const html = renderToStaticMarkup(<MapPanel sheet open expanded={false} onClose={() => {}} onExpand={() => {}}>x</MapPanel>)
  expect(html).toContain('aria-expanded="false"')
  expect(html).toContain('Show more')
  expect(html).not.toContain('Close the panel')
})

test('with no place set, the list asks for one with the site’s button', () => {
  const html = list(true)
  expect(html).toContain('Set your location to see places near you')
  expect(html).toContain('class="press"')
})

test('with a place set, the list doesn’t ask', () => {
  expect(list(false)).not.toContain('Set your location')
})

test('star parties open NASA’s Night Sky Network in a new tab, with the site’s chevron', () => {
  const html = list(false)
  expect(html).toMatch(/<a [^>]*href="https:\/\/nightsky\.jpl\.nasa\.gov[^"]*"[^>]*target="_blank"/)
  expect(html).toContain('Find star parties near you')
  expect(html).toContain('class="chevron"')
})
```

In `SkyMap.test.jsx`:

```jsx
test('the panel starts open on wide screens, so its opener is hidden', () => {
  expect(page()).toContain('aria-label="Close the panel"')
  expect(page()).not.toContain('Places near you')
})
```

- [ ] **Step 2: Run the tests to make sure they fail**

Run: `npx vitest run src/components/map/MapPanel.test.jsx src/pages/SkyMap.test.jsx`
Expected: FAIL.

- [ ] **Step 3: Write the code**

- **Sheet or side panel.** `sheet` comes from `useMedia('(max-width: 699px)')`.
- **Focus.** Closing moves focus to the opener; opening moves it to ✕ (refs).
- **Side panel look.** 370px wide; top, left and bottom at 16px; `background: var(--high)`, `border-radius: 22px`, soft shadow, no border. Its list scrolls inside with `overflow-y: auto` and the default `overscroll-behavior`, so scrolling past its end carries on to the page. Closed: `transform: translateX(calc(-100% - 24px))` with a `0.35s ease` transition (none with reduced motion or `.still`). The opener sits in the same top-left corner.
- **Bottom sheet look.** Under 700px the panel is a bottom sheet, full width with a 22px top radius. Collapsed it shows the heading row and the search box; expanded it's 70% of the stage, with the same transition rule.
- **"Back to my place".** On phones it sits just above the sheet.

- [ ] **Step 4: Run the tests to make sure they pass**

Run: `npx vitest run src/components/map src/pages/SkyMap.test.jsx`
Expected: PASS.

---

### Task 8: The Layers menu with the Roads switch

**Files:**
- Create: `src/components/map/LayersMenu.jsx` (CSS in `MapPanel.css`)
- Modify: `src/pages/SkyMap.jsx`
- Test: `src/components/map/LayersMenu.test.jsx`

**Interfaces:**
- Consumes: `readyLayers()` (Task 2); the page's `layers` state and the address writer (Task 6).
- Produces:
  - `<LayersMenu layers onChange={(id, on) => …} />`: a top-right button "Layers" with `aria-expanded` and `aria-controls="map-layers"`, and the menu when open.
  - `export function LayerSwitches({ layers, onChange })`: a list with one `<button role="switch" aria-checked>` per ready layer (name, then its note on a second line), then a key headed "On the map" with the home dot and "Your place".

- [ ] **Step 1: Write the failing tests**

```jsx
const draw = layers => renderToStaticMarkup(<LayerSwitches layers={layers} onChange={() => {}} />)

test('only layers that exist get a switch', () => {
  const html = draw(startLayers([]))
  expect(html).toContain('Roads')
  expect(html).toContain('Highways and main roads')
  for (const later of ['Light pollution', 'Aurora', 'Clouds', 'Observatories']) expect(html).not.toContain(later)
})

test('switches say whether they’re on', () => {
  expect(draw(startLayers([]))).toContain('role="switch" aria-checked="false"')
  expect(draw(startLayers(['roads']))).toContain('role="switch" aria-checked="true"')
})

test('the key shows the home dot in words', () => {
  expect(draw(startLayers([]))).toContain('Your place')
})

test('the menu starts closed behind its button', () => {
  const html = renderToStaticMarkup(<LayersMenu layers={startLayers([])} onChange={() => {}} />)
  expect(html).toContain('aria-expanded="false"')
  expect(html).not.toContain('role="switch"')
})
```

- [ ] **Step 2: Run the tests to make sure they fail**

Run: `npx vitest run src/components/map/LayersMenu.test.jsx`
Expected: FAIL.

- [ ] **Step 3: Write the code**

- **Closing.** Escape inside the menu closes it and returns focus to the button. A pointer press outside the menu and button closes it.
- **Look.** Solid `--high` card, 22px corners, `max-height: calc(100% - 140px)` with its own scroll, so it never covers the zoom buttons. Switches look like the Star dome's layer switches (`src/components/dome/LayersSheet.jsx`); check it in red light.
- **Wiring.** The page's `onChange` updates `layers`. That restyles the map (Task 6's memo) and rewrites the address (`?layers=roads`).

- [ ] **Step 4: Run the tests to make sure they pass**

Run: `npx vitest run src/components/map/LayersMenu.test.jsx`
Expected: PASS.

---

### Task 9: Credits and a full check in the browser

**Files:**
- Modify: `src/pages/Credits.jsx` (the "Leaflet, Black Marble and OpenStreetMap" entry)

- [ ] **Step 1: Update the credit**

The entry becomes "MapLibre, OpenFreeMap and OpenStreetMap"; use "The Sky map, Earth's city lights at night, and nearby observatories." Its credits:
- "MapLibre GL JS, BSD 3-Clause License" (https://maplibre.org)
- "Map: OpenFreeMap © OpenMapTiles" (https://openfreemap.org)
- the existing Black Marble line
- the existing OpenStreetMap line

Keep the planet size, and check in the browser that the text stays inside the planet.

- [ ] **Step 2: Run everything**

Run: `npm test && npm run lint && npm run build`
Expected: all tests pass, no lint errors, and the build succeeds. Then run `grep -l maplibre dist/assets/index-*.js`. Expected: no output (MapLibre is only in the map's own files).

- [ ] **Step 3: Browser check with the preview tools, each item seen, not assumed**

1. Clicking Map from Tonight: the header glides into the slim bar. With Pause animations on, it changes at once.
2. Keyboard order: panel (search, then its links), Layers, the map (arrow keys pan, + and − zoom), then the zoom buttons and "Back to my place". Escape closes Layers.
3. Search "Springfield": results appear and choosing one flies there (it jumps with Pause animations on). The header still shows the saved place.
4. Turn the network off in DevTools and search: the plain failure line shows and the panel still works.
5. Roads on and off: the highways appear and go, and the address shows and drops `?layers=roads`.
6. Open `/starling/map?at=48.85,2.35,8`: the map opens on Paris and the address drops `at`.
7. Red light: the map, panel, buttons and menu all turn red, with no blue left. Ask the user how it looks (it's still an open question).
8. At 375 × 812: the bottom sheet starts small and the handle grows it. Zoom buttons are hidden, "Back to my place" sits above the sheet, and Layers stays top right.
9. Footer: scroll the panel to its end and the page carries on to the footer. The map never sits under the header, including at 860px when the nav wraps.
10. At 200% browser zoom: the sheet layout takes over and nothing covers the close or zoom buttons.
11. With no saved place (clear `localStorage` in the preview): the world view, no dot, "Set your location", and "Set your location" opens the location window.
12. The console shows no errors on any of the above.

- [ ] **Step 4: Show the user**

Send screenshots of the wide and phone views, plus red light, and ask the user to try it. Commit only when they say so.
