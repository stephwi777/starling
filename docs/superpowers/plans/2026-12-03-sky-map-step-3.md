# Sky Map Step 3a: Certified Places Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put every DarkSky-certified place in the world on `/map`: star markers that group when zoomed out, the answer sentence ("The nearest dark sky is…"), "Stargazing places near you", a place view with tonight's facts and directions, place search, `?place=` links and a quiet "Suggest a place we missed" link.

**Architecture:** A hand-run script (`npm run places-certified`) builds `src/map/places/certified.json` once: facts from DarkSky's own public place list, coordinates from Wikidata or, failing that, OpenStreetMap's geocoder (saved so they're asked only once and can be fixed by hand), each place's time zone, and its light pollution step worked out in Node from the same NASA pictures and formula the map uses. The page never looks anything up from DarkSky, Wikidata or the geocoder. All words, distances and grouping are pure modules tested in Node; markers and wiring are checked in the preview.

**Split:** Step 3 is done in two plans. This one (3a) is certified places plus everything the page needs to show places. **3b** adds parks, campgrounds and viewpoints (US and Canada), observatories and planetariums, star-night lines and the completeness check. 3b reads OpenStreetMap extracts, which needs a tool installed (osmium, through Homebrew), so it gets its own plan once the user OKs the install. **C** (places recommended by stargazers) stays for Phase 7.

**Tech Stack:** React 19, MapLibre GL JS 6.20 (HTML markers), Node 22 built-ins only for the script (`fetch`, `zlib`, `fs`), astronomy-engine through existing `src/sky/` code, Vitest 5 in Node.

**Spec:** `docs/superpowers/specs/2026-11-26-map-tool-design.md` (sections "The answer sentence", "Places in the list", "Place view", "Markers", "Search", "Links into the map", "Units", "Places data", "Data sources and licenses", "Accessibility"). Earlier plans: `2026-12-03-sky-map-step-1.md`, `2026-12-03-sky-map-step-2.md`.

## Global Constraints

- No new packages. The script uses Node's own `fetch`, `zlib` and `fs`.
- Nothing is committed until the user says so; tasks end at a green test run.
- Don't edit `src/components/tools/toolList.js` or `src/pages/Tools.test.jsx` (another session's work).
- Code style: uppercase section headers (`// SETTINGS`, `/* PLACES */`, `{/* LIST */}`), several blank lines between sections, no other comments, few classes.
- Accessibility first: markers are real `<button>`s at least 44px, named in full ("Stacy Park, urban night sky place, bright, 11 mi west"); shape tells the kind, never color alone; words on every pill; keyboard and screen reader reach everything; reduced motion and Pause animations (`.still`) mean no fly-to; red light from tokens (`--teal`, `--lilac`, `--bronze`, `--zenith`, `--beak`).
- Marker edges match the home dot and pin: `var(--mark-edge)` in `var(--zenith)` (user, 2026-12-03).
- DarkSky: **facts only** (name, kind, year, address-derived position, links). No descriptions, photos or logos copied. Every certified place links back to its DarkSky page.
- The page address never contains the visitor's home location; `?place=<id>` is fine.
- "Dark" means step 4 or less (`DARK` in `src/map/darkScale.js`). "Near you" means within 300 miles (483 km). The list shows 12, then "Show more".
- Places are never hidden for being bright (Stacy Park rule).
- The geocoder (Nominatim) is asked at most once a second, with the User-Agent `Starling stargazing map builder (class project)`, and nothing personal in any request.
- Miles for saved places in `US`, `GB`, `LR`, `MM`; kilometers elsewhere.

## Review Focus

1. **Home's step still loading or failed:** the answer still names the nearest dark place, just without the "Your sky…" line, and never claims "1 of 9". Test in Task 3.
2. **Places across the 180° line** (Niue, Aotea Great Barrier Island, Fiji): distance and direction take the short way round, and grouping doesn't split one cluster into two far-apart bubbles. Tests in Tasks 3 and 5.
3. **A link to a place that doesn't exist** (`?place=old-name`, a typo): the map opens normally, the address drops the bad id, nothing crashes. Test in Task 7.
4. **Switching quickly between a place, a spot and back:** focus goes back to the row or marker that opened the place; an old place's clouds never land in the new view; the spot "hold" from the earlier fix only ever holds between two spots. Test in Task 7, checked in the preview.
5. **Nothing dark within 300 miles** (or a home in the middle of the ocean): the sentence names the nearest dark place however far away, and the list says plainly that no certified places are within 300 miles. Test in Tasks 3 and 6.

---

## File Structure

| File | Job |
|---|---|
| `src/map/lightSteps.js` | Adds `lightNear`, the Gaussian glow at one pixel, for the script |
| `scripts/places/png.mjs` (new) | Reads NASA's RGB PNG tiles in Node |
| `scripts/places/nightSteps.mjs` (new) | Light pollution step for any point in Node, with tiles cached on disk |
| `scripts/places/certified.mjs` (new) | Pure: DarkSky list items to place facts, ids, matching, merging positions |
| `scripts/build-certified.mjs` (new) | The hand-run script; writes `src/map/places/certified.json` |
| `scripts/places/certified-found.json` (new, kept in git) | Positions and time zones already looked up, so reruns don't ask again |
| `scripts/places/certified-fixes.json` (new, kept in git) | Hand corrections; always win |
| `src/map/places/certified.json` (made by the script) | The certified places the page loads |
| `src/map/spotWords.js` | Gains `awayFrom`; `fromHome` uses it |
| `src/map/placeWords.js` (new) | Kind words, list lines, marker names, nearby list, the answer sentence |
| `src/map/placeSky.js` (new) | Tonight's Moon and darkness at a place |
| `src/map/placeGroups.js` (new) | Groups markers that would overlap |
| `src/components/map/placeMarkers.js` (new) | Star and group markers as buttons |
| `src/components/map/ListView.jsx` | Answer sentence, nearby list, Suggest link |
| `src/components/map/PlaceView.jsx` (new) | The place view |
| `src/components/map/StepPill.jsx` (new) | The light pollution pill in words and color |
| `src/pages/SkyMap.jsx`, `SkyMap.css`, `src/components/map/MapPanel.css` | Wiring and looks |
| `src/map/layers.js` | "Stargazing places" becomes ready |
| `src/pages/Contact.jsx` | `?topic=suggestion` picks "Suggestion or feedback" |
| `src/pages/Credits.jsx` | DarkSky, Wikidata and geocoder credits |
| `package.json` | `"places-certified": "node scripts/build-certified.mjs"` |
| `.gitignore` | `.cache/` (night-light tiles the script downloads) |

---

### Task 1: Light pollution steps in Node

**Files:**
- Modify: `src/map/lightSteps.js`, `src/map/lightSteps.test.js`, `.gitignore`
- Create: `scripts/places/png.mjs`, `scripts/places/png.test.js`, `scripts/places/nightSteps.mjs`

**Interfaces:**
- Consumes: `blurPlane`, `skyLight`, `stepFor`, `lightOf`, `tilePoint`, `TILE` (step 2).
- Produces: `lightNear(plane: Float32Array, side: number, px: number, py: number, sigma: number) → number`; `readPng(bytes: Uint8Array) → { width, height, pixels: Uint8ClampedArray }` (RGBA out); `nightStep(lon, lat) → Promise<number|null>` (zoom 7, same mix and blurs as `lightTiles.js` at zoom 7, `null` when a needed tile is missing).

- [ ] **Step 1: Write the failing tests**

```js
test('the glow at one pixel matches the full blur at that pixel', () => {
  const side = 64
  const plane = new Float32Array(side * side)
  plane[20 * side + 30] = 1000
  plane[40 * side + 10] = 400
  const full = blurPlane(plane, side, 5)

  for (const [x, y] of [[30, 20], [33, 24], [10, 40], [50, 50]]) {
    expect(lightNear(plane, side, x, y, 5)).toBeCloseTo(full[y * side + x], 3)
  }
})
```

```js
test('reads an 8-bit RGB PNG with every row filter', () => {
  const png = makePng(3, 5, [0, 1, 2, 3, 4])
  const { width, height, pixels } = readPng(png)

  expect([width, height]).toEqual([3, 5])
  expect([...pixels.slice(0, 4)]).toEqual([10, 20, 30, 255])
  expect([...pixels.slice(-4)]).toEqual([28, 38, 48, 255])
})

test('refuses PNGs it can’t read instead of guessing', () => {
  expect(() => readPng(makePng(2, 2, [0, 0], { colorType: 3 }))).toThrow('Unsupported PNG')
})
```

(`makePng(width, height, filters, { colorType = 2 })` lives in the test file: pixel (x, y) is `[10 + x + 4y, 20 + x + 4y, 30 + x + 4y]`, each row encoded with its filter, deflated with `zlib.deflateSync`, wrapped in IHDR/IDAT/IEND chunks; CRCs may be zeros since the reader doesn't check them.)

- [ ] **Step 2: Run** `npx vitest run src/map/lightSteps.test.js scripts/places/png.test.js` — Expected: FAIL (`lightNear`, `readPng` not defined).
- [ ] **Step 3: Implement.** `lightNear` sums `plane` × the same normalized `kernel(sigma)` in both directions around (px, py), treating outside pixels as 0, exactly as `blurPlane` does. `readPng`: check the signature, read IHDR (only bit depth 8, color type 2, no interlace, else `throw new Error('Unsupported PNG')`), join IDAT, `inflateSync`, undo filters 0–4 (Paeth as in the PNG spec), write RGBA. `nightStep`: like `lightTiles.js` but in Node: fetch the 3×3 zoom-7 tiles around the point from the night-lights URL (cache files under `.cache/night-lights/7/{y}/{x}.png`, missing tiles cached as an empty file and read as missing), check `allAround`, build the warmth planes of the 768×768 mosaic with `lightOf`, then `stepFor(skyLight({ local: lightNear(…, localSigma), wide: lightNear(…, wideSigma), core: lightOf(centerPixel) }))` with the zoom-7 sigmas from `BLUR` in `lightTiles.js` (move `BLUR` and the sigma rule to `lightSteps.js` so both use one copy). Add `.cache/` to `.gitignore`.
- [ ] **Step 4: Run** the same command — Expected: PASS.
- [ ] **Step 5: Check against the calibration table:** a throwaway `node -e` calling `nightStep` for St. Louis (38.627, −90.199), Chicago (41.88, −87.63), Columbia MO (38.95, −92.33), Rolla (37.95, −91.77), Marfa (30.31, −104.02), Big Bend (29.25, −103.25) — Expected: 8, 9, 5, 4, 3, 1, the same as the map's "This spot". Any one step off goes in the ledger with both numbers (the map blurs a shrunk copy; the script blurs exactly).

---

### Task 2: The certified places file

**Files:**
- Create: `scripts/places/certified.mjs`, `scripts/places/certified.test.js`, `scripts/build-certified.mjs`, `scripts/places/certified-found.json`, `scripts/places/certified-fixes.json`, `src/map/places/certified.json`
- Modify: `package.json`

**Interfaces:**
- Consumes: `nightStep` (Task 1).
- Produces: `KINDS` (DarkSky type slug → `'reserve'|'park'|'sanctuary'|'community'|'urban'`); `fromDarkSky(item, typeSlug) → { id, name, kind, year, address, website, darkSky }`; `placeId(slug) → string`; `nameKey(name) → string`; `placePosition(place, { fixes, wikidata, found }) → { latitude, longitude, country, timeZone, from }|null`; and the file `src/map/places/certified.json`: an array sorted by `id` of `{ id, name, kind, latitude, longitude, country, timeZone, year, website, darkSky, step }`, with `step` a number or `null`.

- [ ] **Step 1: Write the failing tests**

```js
test('a DarkSky place becomes plain facts, with no description copied', () => {
  const place = fromDarkSky(stacyItem, 'urban-night-sky-place')

  expect(place).toEqual({
    id: 'stacy-park-urban-night-sky-place',
    name: 'Stacy Park',
    kind: 'urban',
    year: 2021,
    address: '9750 Old Bonhomme Rd. Olivette, MO 63132',
    website: 'https://www.olivetteparksandrec.com/stacy-park.html',
    darkSky: 'https://darksky.org/places/stacy-park-urban-night-sky-place/',
  })
})

test('names lose their HTML entities and ids stay link-safe', () => {
  expect(fromDarkSky({ ...stacyItem, title: { rendered: 'Parc national du Mont-M&#233;gantic &#8211; R&#233;serve' } }, 'international-dark-sky-reserve').name).toBe('Parc national du Mont-Mégantic – Réserve')
  expect(placeId('mont-m%c3%a9gantic-reserve')).toBe('mont-megantic-reserve')
  expect(placeId('a'.repeat(120))).toHaveLength(80)
})

test('only the five certified kinds count; approved lodging does not', () => {
  expect(Object.keys(KINDS).sort()).toEqual(['international-dark-sky-community', 'international-dark-sky-park', 'international-dark-sky-reserve', 'international-dark-sky-sanctuary', 'urban-night-sky-place'])
})

test('names match across sources without the certification words', () => {
  expect(nameKey('Big Bend National Park International Dark Sky Park')).toBe(nameKey('Big Bend National Park'))
  expect(nameKey('Parc du Mont-Mégantic')).toBe('parc du mont megantic')
})

test('a hand fix beats Wikidata, which beats the geocoder; no position means left out', () => {
  const place = { id: 'stacy-park-urban-night-sky-place', name: 'Stacy Park' }
  const wikidata = new Map([['stacy park', { latitude: 38.6708, longitude: -90.3922, country: 'US' }]])
  const found = { 'stacy-park-urban-night-sky-place': { latitude: 38.67, longitude: -90.39, country: 'US', timeZone: 'America/Chicago' } }
  const fixes = { 'stacy-park-urban-night-sky-place': { latitude: 38.671, longitude: -90.393 } }

  expect(placePosition(place, { fixes, wikidata, found })).toEqual({ latitude: 38.671, longitude: -90.393, country: 'US', timeZone: 'America/Chicago', from: 'fix' })
  expect(placePosition(place, { fixes: {}, wikidata, found }).from).toBe('wikidata')
  expect(placePosition(place, { fixes: {}, wikidata: new Map(), found }).from).toBe('geocoder')
  expect(placePosition(place, { fixes: {}, wikidata: new Map(), found: {} })).toBeNull()
})
```

(`stacyItem` is a trimmed copy of DarkSky's public JSON for Stacy Park: `slug`, `title.rendered`, `link`, and a `content.rendered` holding only the "Designated 2021", "Category Urban Night Sky Place", "Address 9750 Old Bonhomme Rd.<br>Olivette, MO 63132" blocks and the links to `darksky.org/our-work/…/finder/`, `goo.gl/maps/…`, `mailto:…`, the park's site and `darksky.box.com/…`. No description text in the fixture.)

- [ ] **Step 2: Run** `npx vitest run scripts/places/certified.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement the pure helpers.** `website` is the first link that isn't darksky.org, darksky.box.com, goo.gl, google, or `mailto:`; `null` if none. `year` is the four digits after "Designated". `nameKey`: fold accents, lower case, drop the words "international", "dark sky", "dark-sky", "park"/"reserve"/"sanctuary"/"community" only when they follow "dark sky", and "urban night sky place", then squeeze spaces and punctuation to single spaces. `placePosition` takes the position from the first source that has one and fills `country` and `timeZone` from whichever sources have them (fix, then found, then Wikidata).
- [ ] **Step 4: Run** the same command — Expected: PASS.
- [ ] **Step 5: Write `scripts/build-certified.mjs`** and add `"places-certified": "node scripts/build-certified.mjs"` to `package.json`. In order:
  1. DarkSky: `https://darksky.org/wp-json/wp/v2/darksky_place?per_page=100&page=N&idsp_type=<ids>&_fields=slug,title,link,content,idsp_type` (type ids from `/wp-json/wp/v2/idsp_type`, kept only for `KINDS` slugs), all pages.
  2. Wikidata: one SPARQL query for items whose `P1435` or `P31` is International Dark Sky Park `Q72114249`, Community `Q72114283`, Reserve `Q52216504`, Sanctuary `Q72114299`, Urban Night Sky Place `Q72114320` or dark-sky preserve `Q3457162`, with `P625` position, the `P297` code of their `P17` country, keyed by `nameKey` of the English label.
  3. For each place with no fix and no Wikidata match and not yet in `certified-found.json`: Nominatim search by its address (then by name if that finds nothing), one request a second, keeping `lat`, `lon`, `address.country_code` upper-cased; then for every place still missing a `timeZone`, Open-Meteo `forecast?latitude=…&longitude=…&timezone=auto&forecast_days=1&current=is_day`, keeping `timezone`. Both saved back into `certified-found.json` (sorted keys) as they come in.
  4. `step` from `nightStep`.
  5. Write `src/map/places/certified.json` (sorted by id, 2-space JSON) and print: how many places per kind, how many from fix / Wikidata / geocoder, and every place left out for having no position, by name.
- [ ] **Step 6: Run** `npm run places-certified` — Expected: about 280 places written (DarkSky listed 280 certified places on 2026-12-03); Stacy Park present at about 38.67, −90.39 with step 7 or 8. Spot-check five places from different continents against their DarkSky pages' Google Maps link by hand; wrong ones go in `certified-fixes.json` and the script runs again. Places left out are listed in the ledger for the user.

---

### Task 3: Words for places

**Files:**
- Create: `src/map/placeWords.js`, `src/map/placeWords.test.js`
- Modify: `src/map/spotWords.js`, `src/map/spotWords.test.js`

**Interfaces:**
- Consumes: `usesMiles` (step 2), `skyFacts`, `homeSkyLine`, `DARK` (step 2), `wideCompass`.
- Produces: `awayFrom(home, point) → { distance: number, unit: 'mi'|'km', direction: string }` (`fromHome` now built on it); `NEAR = { mi: 300, km: 483 }`; `kindWord(kind) → string`; `placeLine(place, home|null) → string`; `markerName(place, home|null) → string`; `nearPlaces(home, places) → Array<place & { away }>` (within `NEAR`, nearest first, never filtered by step); `answerLines({ home, homeStep, places }) → { first: string, second: string|null }|null`.

- [ ] **Step 1: Write the failing tests**

```js
const stLouis = { name: 'St. Louis', country: 'US', latitude: 38.63, longitude: -90.2 }
const hawn = { id: 'hawn', name: 'Hawn State Park', kind: 'park', latitude: 37.83, longitude: -90.2, step: 3 }
const stacy = { id: 'stacy', name: 'Stacy Park', kind: 'urban', latitude: 38.6708, longitude: -90.3922, step: 8 }
const bigBend = { id: 'big-bend', name: 'Big Bend National Park', kind: 'park', latitude: 29.25, longitude: -103.25, step: 1 }

test('kinds read as plain words', () => {
  expect(['reserve', 'park', 'sanctuary', 'community', 'urban'].map(kindWord)).toEqual(['Dark sky reserve', 'Dark sky park', 'Dark sky sanctuary', 'Dark sky community', 'Urban night sky place'])
})

test('a list line gives the kind, distance and direction', () => {
  expect(placeLine(hawn, stLouis)).toBe('Dark sky park · 55 mi south')
  expect(placeLine(hawn, null)).toBe('Dark sky park')
})

test('markers are named in full for screen readers', () => {
  expect(markerName(stacy, stLouis)).toBe('Stacy Park, urban night sky place, city, 11 mi west')
  expect(markerName({ ...hawn, step: null }, null)).toBe('Hawn State Park, dark sky park')
})

test('places near you are the ones within 300 miles, nearest first, bright ones included', () => {
  expect(nearPlaces(stLouis, [bigBend, hawn, stacy]).map(place => place.id)).toEqual(['stacy', 'hawn'])
})

test('distance takes the short way round the 180° line', () => {
  const auckland = { country: 'NZ', latitude: -36.85, longitude: 174.76 }

  expect(awayFrom(auckland, { latitude: -19.05, longitude: -169.87 })).toEqual({ distance: 2482, unit: 'km', direction: 'northeast' })
})

test('with a dark place in reach, the answer names it and compares it with home', () => {
  expect(answerLines({ home: stLouis, homeStep: 8, places: [stacy, hawn, bigBend] })).toEqual({
    first: 'The nearest dark sky is Hawn State Park, 55 miles south.',
    second: 'Your sky in St. Louis is bright (8 of 9), so you’ll see about 200 stars and no Milky Way. At Hawn State Park you’d see it easily.',
  })
})

test('a dark home says so first', () => {
  expect(answerLines({ home: stLouis, homeStep: 3, places: [hawn] }).first).toBe('Your sky is already dark (3 of 9)! The Milky Way should be easy to see from home.')
})

test('with nothing dark within 300 miles, the answer names the nearest one however far', () => {
  expect(answerLines({ home: stLouis, homeStep: 8, places: [stacy, bigBend] }).first).toBe('The nearest dark sky is far away: Big Bend National Park, 988 miles southwest.')
  expect(answerLines({ home: stLouis, homeStep: 8, places: [stacy, bigBend] }).second).toBe('Your sky in St. Louis is bright (8 of 9), so you’ll see about 200 stars and no Milky Way.')
})

test('while home’s step is unknown, the answer still names the place, without the home line', () => {
  expect(answerLines({ home: stLouis, homeStep: null, places: [hawn] })).toEqual({ first: 'The nearest dark sky is Hawn State Park, 55 miles south.', second: null })
})

test('no home or no dark places means no answer', () => {
  expect(answerLines({ home: null, homeStep: null, places: [hawn] })).toBeNull()
  expect(answerLines({ home: stLouis, homeStep: 8, places: [stacy] })).toBeNull()
})
```

(The distances above (55, 11, 988 mi; 2,482 km) were checked against `fromHome` on 2026-12-03. The second line is `homeSkyLine` as it is today, plus "At … you’d see it easily." only when the place is within 300 miles; the far-away case keeps just the home line until 3b's star-night places can add "Closer to home, try…". Ties at equal distance go to the certified place, which matters once 3b adds parks.)

- [ ] **Step 2: Run** `npx vitest run src/map/placeWords.test.js src/map/spotWords.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement.** Sentences spell units out ("miles", "kilometers"); list lines and marker names use "mi"/"km". Numbers over 999 get commas (`toLocaleString('en-US')`). `nearPlaces` attaches `away` so rows don't recompute it.
- [ ] **Step 4: Run** the same command — Expected: PASS.

---

### Task 4: Tonight at a place

**Files:**
- Create: `src/map/placeSky.js`, `src/map/placeSky.test.js`

**Interfaces:**
- Consumes: `buildNight` (`src/sky/night.js`), `trackObject` (`src/sky/tracks.js`), `MOON` (`src/sky/catalog/planets.js`), `moonTiming` (`src/sky/moon.js`), `darknessWords` (`src/sky/darkness.js`).
- Produces: `placeTonight(place, now) → { moon: string, dark: string }`.

- [ ] **Step 1: Write the failing tests**

```js
test('the Moon and full darkness at a place use its own time zone', () => {
  const stacy = { latitude: 38.6708, longitude: -90.3922, timeZone: 'America/Chicago' }

  expect(placeTonight(stacy, new Date('2026-12-10T18:00:00Z'))).toEqual({ moon: 'Sets at 5:54pm', dark: '6:15pm' })
})

test('a place in midnight sun says so instead of a time', () => {
  const svalbard = { latitude: 78.22, longitude: 15.65, timeZone: 'Arctic/Longyearbyen' }

  expect(placeTonight(svalbard, new Date('2026-06-21T12:00:00Z')).dark).toBe('Daylight')
})
```

- [ ] **Step 2: Run** `npx vitest run src/map/placeSky.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** with `buildNight(place, 0, now)`, `trackObject(MOON, night, night.observer)`, `moonTiming(…, place.timeZone)` and `darknessWords(night, place.timeZone).value`.
- [ ] **Step 4: Run** the same command — Expected: PASS.

---

### Task 5: Markers and grouping

**Files:**
- Create: `src/map/placeGroups.js`, `src/map/placeGroups.test.js`, `src/components/map/placeMarkers.js`, `src/components/map/placeMarkers.test.js`
- Modify: `src/pages/SkyMap.css`, `src/map/layers.js`, `src/map/layers.test.js`, `src/components/map/LayersMenu.jsx` (key)

**Interfaces:**
- Consumes: `markerName` (Task 3), `motionOff` (step 1).
- Produces: `GAP = 44`; `groupPlaces(points: Array<{ place, x, y }>, gap) → Array<{ places, x, y }>`; `starMarkup() → string`; `groupLabel(count) → string`; `showPlaces(maplibregl, map, places, { home, chosen, onChoose }) → { update(chosen), remove() }`.

- [ ] **Step 1: Write the failing tests**

```js
test('places closer than a marker’s width share one group; others stand alone', () => {
  const at = (id, x, y) => ({ place: { id }, x, y })
  const groups = groupPlaces([at('a', 0, 0), at('b', 20, 10), at('c', 200, 0)], 44)

  expect(groups.map(group => group.places.map(place => place.id))).toEqual([['a', 'b'], ['c']])
  expect(groups[0]).toMatchObject({ x: 10, y: 5 })
})

test('grouping is the same whatever order the places come in', () => {
  const points = [['a', 0, 0], ['b', 30, 0], ['c', 60, 0]].map(([id, x, y]) => ({ place: { id }, x, y }))

  expect(groupPlaces(points, 44)).toEqual(groupPlaces([...points].reverse(), 44))
})

test('a group says how many places it holds', () => {
  expect(groupLabel(12)).toBe('12 places, zoom in to see them')
})

test('the star marker draws a star with the shared dark edge', () => {
  expect(starMarkup()).toContain('<svg viewBox="0 0 24 24" aria-hidden="true">')
  expect(readFileSync('src/pages/SkyMap.css', 'utf8')).toMatch(/\.place-star svg \{[^}]*stroke: var\(--zenith\)/)
})

test('Stargazing places is a ready layer, on at the start', () => {
  expect(LAYERS.find(layer => layer.id === 'places')).toMatchObject({ on: true, ready: true })
})
```

- [ ] **Step 2: Run** `npx vitest run src/map/placeGroups.test.js src/components/map/placeMarkers.test.js src/map/layers.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `groupPlaces`: sort by place id, then greedily put each point into the first group whose center is within `gap` px, else start a group; a group's x and y are the average of its points. Stable regardless of input order.
  - `showPlaces`: on `moveend` (and once at start) project every place with `map.project`, keep those inside the canvas plus a 44px margin, wrapping longitude to the copy of the world nearest the map center (so places near 180° group correctly), group them, and draw MapLibre `Marker`s whose elements are `<button type="button">`:
    - one place: class `place-star`, `aria-label` from `markerName`, star SVG inside a 44px button, visible star 22px, fill `var(--teal)`, edge `var(--mark-edge)` of `var(--zenith)`; `aria-pressed="true"` and a bigger star when it is the chosen place; click calls `onChoose(place, button)`.
    - a group: class `place-group`, round `var(--high)` chip with the number, `aria-label` from `groupLabel`; click zooms to fit its places (padded, no animation when `motionOff()`).
  - Markers sit above the light pollution and below the panel (z-index as the home dot). Hovered or focused: `outline: 3px solid var(--beak)`.
  - `layers.js`: places `ready: true`. The Layers card's "On the map" key gains "★ Certified dark sky place" with the star drawn in its well.
- [ ] **Step 4: Run** the same command — Expected: PASS.

---

### Task 6: The list view

**Files:**
- Create: `src/components/map/StepPill.jsx`
- Modify: `src/components/map/ListView.jsx`, `src/components/map/MapPanel.test.jsx`, `src/components/map/MapPanel.css`, `src/pages/Contact.jsx`, its test

**Interfaces:**
- Consumes: `answerLines`, `nearPlaces`, `placeLine` (Task 3), `starMarkup` (Task 5), `skyFacts`, `STEP_COLORS` (step 2).
- Produces: `ListView` takes `places`, `home` (or `null`), `homeStep`, `chosenId`, `onChoose(place, row)` on top of its current props; `<StepPill step />`.

- [ ] **Step 1: Write the failing tests**

```js
test('with a place set, the list opens with the answer and the nearest places', () => {
  const html = list({ places: [hawn, stacy], homeStep: 8 })

  expect(html).toContain('<p class="map-answer">The nearest dark sky is Hawn State Park, 55 miles south.</p>')
  expect(html).toContain('<h2>Stargazing places near you</h2>')
  expect(html.indexOf('Stacy Park')).toBeLessThan(html.indexOf('Hawn State Park</strong>'))
  expect(html).toContain('Dark sky park · 55 mi south')
  expect(html).toContain('Dark · 3 of 9')
})

test('only the 12 nearest show until Show more', () => {
  const many = Array.from({ length: 15 }, (_, i) => ({ ...hawn, id: `p${i}`, name: `Place ${i}`, latitude: 38 - i * 0.1 }))

  expect(list({ places: many }).match(/class="map-place"/g)).toHaveLength(12)
  expect(list({ places: many })).toContain('Show 3 more')
})

test('with nothing within 300 miles, the list says so', () => {
  expect(list({ places: [bigBend] })).toContain('No certified dark sky places within 300 miles yet.')
})

test('a small Suggest link sits at the end, opening Contact with the topic set', () => {
  expect(list({})).toContain('href="/contact?topic=suggestion"')
  expect(list({})).toContain('Suggest a place we missed')
})

test('with no place set there is no answer and no nearby list', () => {
  const html = list({ isSample: true, home: null })

  expect(html).not.toContain('map-answer')
  expect(html).not.toContain('Stargazing places near you')
})

test('the pill shows the step in words with its map color, or nothing when unknown', () => {
  expect(renderToStaticMarkup(<StepPill step={7} />)).toBe('<span class="map-pill" style="--pill:#b98aa8">Bright · 7 of 9</span>')
  expect(renderToStaticMarkup(<StepPill step={null} />)).toBe('')
})
```

```js
test('Contact opens with Suggestion picked when linked with topic=suggestion', () => {
  expect(contactAt('/contact?topic=suggestion')).toMatch(/<option selected="">Suggestion or feedback<\/option>/)
})
```

(`list(props)` renders `ListView` with St. Louis as home, `homeStep: 8`, `places: []`, `isSample: false` unless given; `hawn`, `stacy`, `bigBend` as in Task 3. `contactAt` renders Contact inside a `MemoryRouter` at that address. Step 1's pill uses the base map's own color, not transparent.)

- [ ] **Step 2: Run** `npx vitest run src/components/map/MapPanel.test.jsx src/pages` — Expected: FAIL.
- [ ] **Step 3: Implement.** Order in the panel: search, answer (first line bold-ish `map-answer`, second line `map-answer-more`, which replaces today's `map-home-sky` line when there is an answer; keep the home line alone when there isn't), "Stargazing places near you" with rows as buttons (star in an `IconWell`, name in `<strong>`, `placeLine`, `StepPill`, `aria-current="true"` on the chosen row), "Show N more" (site `Chevron`, pointing down) and "Show fewer", "Find star parties near you", then "Suggest a place we missed" as a small text link (`.map-suggest`, not a button). Contact reads `topic=suggestion` with `useSearchParams` and sets the select's `defaultValue`.
- [ ] **Step 4: Run** the same command — Expected: PASS.

---

### Task 7: The place view and the wiring

**Files:**
- Create: `src/components/map/PlaceView.jsx`, `src/components/map/PlaceView.test.jsx`
- Modify: `src/pages/SkyMap.jsx`, `src/pages/SkyMap.test.jsx`, `src/components/map/MapPanel.css`, `src/components/map/MapSearch.jsx` (no change expected beyond receiving `places`)

**Interfaces:**
- Consumes: Tasks 3–6; `spotClouds` (step 2), `readMapAddress`/`writeMapAddress` (step 1, already carry `place`), `moveMap`, `motionOff`, `mapPadding`, `spotOnShow` (spot hold).
- Produces: `<PlaceView place home clouds tonight advanced onBack backRef />` (the step comes from `place.step`); `findPlace(places, id) → place|null` in `src/map/placeWords.js`; `directionsUrl(place) → string`.

- [ ] **Step 1: Write the failing tests**

```js
test('the place view gives its facts in words, with directions and its own page', () => {
  const html = view({})

  expect(html).toContain('<h2 id="place-title">Stacy Park</h2>')
  expect(html).toContain('aria-label="Back to all places"')
  expect(html).toContain('Urban night sky place · 11 mi west')
  expect(html).toContain('City · 8 of 9')
  expect(html).toContain('Not visible')
  expect(html).toContain('About 200')
  expect(html).toContain('Sets at 5:54pm')
  expect(html).toContain('6:15pm')
  expect(html).toContain(`href="${directionsUrl(stacy)}"`)
  expect(html).toContain('href="https://www.olivetteparksandrec.com/stacy-park.html"')
  expect(html).not.toContain('Certified 2021')
})

test('Advanced mode adds the range, about-Bortle, coordinates and the certification year', () => {
  const html = view({ advanced: true })

  expect(html).toContain('17.80–18.38 mag/arcsec² · about Bortle 8')
  expect(html).toContain('38.67° N, 90.39° W')
  expect(html).toContain('Certified 2021')
})

test('directions carry only the destination, never the visitor’s location', () => {
  expect(directionsUrl(stacy)).toBe('https://www.google.com/maps/dir/?api=1&destination=38.6708,-90.3922')
})

test('a place without its own site links to its DarkSky page', () => {
  expect(view({ place: { ...stacy, website: null } })).toContain(`href="${stacy.darkSky}"`)
})

test('a link to a place that doesn’t exist finds nothing', () => {
  expect(findPlace([stacy], 'old-name')).toBeNull()
  expect(findPlace([stacy], stacy.id)).toBe(stacy)
})
```

(`view(props)` renders `PlaceView` with `stacy` (Task 3's, plus `country: 'US'`, `timeZone: 'America/Chicago'`, `year: 2021`, the website and DarkSky link from Task 2), St. Louis home, `clouds: 'Checking…'`, `tonight: { moon: 'Sets at 5:54pm', dark: '6:15pm' }`, `advanced: false`.)

- [ ] **Step 2: Run** `npx vitest run src/components/map/PlaceView.test.jsx src/map/placeWords.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement `PlaceView`.** Same frame as `SpotView`: teal circle back arrow named "Back to all places", `<h2>`, `placeLine`, facts tiles (Light pollution with the step words, Milky Way, Stars you can see, Clouds tonight, Moon, Fully dark from), then **Get directions** (beak-yellow `PressButton` look, a link opening in a new tab) and **Website** (quiet link with the site `Chevron`, the place's own site or its DarkSky page). Advanced: `advancedLine(step)`, coordinates, "Certified {year}". - [ ] **Step 4: Wire it in `SkyMap.jsx`.**
  - Import `certified.json`; places show only while the "Stargazing places" layer is on (markers off, list stays, since the list is the accessible copy of the map).
  - `chosen` state (a place or null), `placeOpener` ref (the row or marker that opened it), and a place-clouds request with its own `AbortController`.
  - Choosing a place (row, marker, search result, or `address.place` on load via `findPlace`): clear any spot (pin and hold), set `chosen`, open the panel (grow the phone sheet), move the map to it at zoom 9 or the current zoom if closer (`moveMap`, padded, no animation when `motionOff()`), focus the back arrow, ask for its clouds with `spotClouds`, compute `placeTonight(place, new Date())`, write `?place=<id>` into the address. A bad `address.place` writes the address without it.
  - Back: abort its clouds, clear `chosen`, drop `place` from the address, return focus to `placeOpener` if it is still in the page, otherwise to the map canvas.
  - Clicking empty map while a place is open opens "This spot" in its place (the place closes the same way as Back, without moving focus). The spot hold applies only spot-to-spot: `held` resets to null whenever a place opens or closes.
  - Closing the panel with ✕ clears the place too, as it does the spot.
  - Live region: "Showing {place name}".
  - Pass `places` to `MapSearch` with `kindName: kindWord(kind)` so place results open the place.
- [ ] **Step 5: Add the page tests** to `SkyMap.test.jsx` in its existing style: `?place=stacy-park-urban-night-sky-place` renders the place view title; `?place=nope` renders the list view and no error.
- [ ] **Step 6: Run** `npx vitest run src/map src/components/map src/pages` — Expected: PASS.
- [ ] **Step 7: Check in the preview** with St. Louis saved (`starling.place` as in step 2's checks; remove it afterwards):
  - the answer names a dark place and the list starts with Stacy Park;
  - zoomed out over the US the stars group into numbered bubbles; choosing one zooms in;
  - choosing a row opens the place, highlights its star, moves the map; Back returns focus to that row;
  - choosing a star does the same and Back returns focus to the star;
  - clicking empty map while a place is open shows This spot; clicking a second spot still swaps smoothly with no "Checking…" flash;
  - searching "Stacy" offers Stacy Park and opens it; `/map?place=nope` opens plainly;
  - Niue and Aotea Great Barrier Island show near 180° at world zoom without a stray duplicate;
  - phone size: the sheet grows to show the place; markers are tappable;
  - red light and Pause animations: markers recolor and no fly-to.

---

### Task 8: Credits and whole check

**Files:**
- Modify: `src/pages/Credits.jsx` (and its test if it lists sources)

- [ ] **Step 1: Write the failing test** in the Credits test file:

```js
test('the map credits name where the places come from', () => {
  const html = renderToStaticMarkup(<MemoryRouter><Credits /></MemoryRouter>)

  expect(html).toContain('Certified place facts from DarkSky International')
  expect(html).toContain('Wikidata, CC0')
  expect(html).toContain('Positions found with Nominatim')
})
```

- [ ] **Step 2: Run** `npx vitest run src/pages` — Expected: FAIL.
- [ ] **Step 3: Add** the three lines to the map's credits entry, with links to `https://darksky.org/what-we-do/international-dark-sky-places/`, `https://www.wikidata.org`, and `https://nominatim.org`.
- [ ] **Step 4: Run** `npm test` and `npm run lint` — Expected: all tests pass; no new lint warnings in the files this plan touched.
- [ ] **Step 5: Completeness spot-check for St. Louis:** every DarkSky place in Missouri and the neighboring states (from the DarkSky list the script read) is in `certified.json` with a sensible position. Anything missing goes in the ledger for the user, with what 3b will add (Hawn-style parks, club sites).
