# Sky Map Step 3b: Parks, Observatories and Star Nights Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the US and Canada's dark parks, campgrounds and viewpoints (B), every observatory and planetarium, hand-checked public star nights, and a completeness check, so places like Hawn State Park and Broemmelsiek Park show up on `/map` beside the 280 certified places.

**Architecture:** A hand-run script (`npm run places-osm`) downloads Geofabrik's US and Canada extracts, cuts them down with osmium, turns each park, campground, viewpoint, observatory and planetarium into one point with its light pollution step, keeps B places only where the sky is dark (step 4 or less) or where a club holds star nights, then deletes the big downloads. It writes small JSON files, one per 5° square, to `public/places/osm/`. The page loads the squares around home (for the lists and the answer) and the squares in view (for markers) as the map moves. Star nights are a hand-written file the page reads directly, so lines can be added or rechecked without rerunning anything.

**Tech Stack:** React 19, MapLibre GL JS 6.20 (HTML markers), osmium-tool 1.19 (Homebrew, installed 2026-12-04 with the user's OK), Node 22 built-ins only for the script (`fetch`, `child_process`, `readline`, `crypto`, `fs`), Vitest 5 in Node.

**Spec:** `docs/superpowers/specs/2026-11-26-map-tool-design.md` (sections "Decided with the user", "The answer sentence", "Places in the list", "Place view", "Markers", "Layers", "Search", "Links into the map", "Places data", "Data sources and licenses"). Earlier plan: `2026-12-03-sky-map-step-3.md` (3a, committed as 062b337 and c8ac297).



## Global Constraints

- No new npm packages. osmium is a command-line tool the script runs; the page never needs it.
- Downloads: Geofabrik `north-america/us-latest.osm.pbf` (12.3 GB) and `north-america/canada-latest.osm.pbf` (6.5 GB) into `.cache/osm/` (git-ignored). The user chose **"download, then delete"**: the script deletes each big file once its cut-down copy is written. No other downloads without asking.
- Nothing is committed until the user says so; tasks end at a green test run.
- Commit only this plan's files; other sessions share this checkout. Don't edit `src/components/tools/toolList.js` or `src/pages/Tools.test.jsx`.
- Code style: uppercase section headers, several blank lines between sections, no other comments, few classes.
- Accessibility first: markers are real `<button>`s named in full ("Hawn State Park, state park, dark, 55 mi south"); shape tells the kind, never color alone; keyboard and screen reader reach every place through the panel's lists; reduced motion and Pause animations mean no fly-to; red light from tokens.
- Marker look follows 3a: a 22px picture in a fixed 44px button, `pointer-events: none` on the button, only drawn paths catch clicks, `markerOptions()` (subpixel positioning), edge `var(--zenith)`. Markers overlap naturally; no number bubbles (user, 2026-12-03).
- OpenStreetMap is ODbL: "© OpenStreetMap contributors" linked to openstreetmap.org/copyright on the map (already there) **and next to the lists** that show OSM places.
- Places are never hidden for being bright once they're in the data (Stacy Park rule). The darkness filter only decides which parks, campgrounds and viewpoints count as stargazing places at all.
- "Dark" means step 4 or less (`DARK`). "Near you" means 300 miles or 500 km (`NEAR`). Stargazing list: 12, then "Show more". Observatories list: 5, then "Show more".
- The page address never contains the visitor's home location.
- Keep C (places recommended by stargazers) for Phase 7.



## Review Focus

1. **A place whose middle isn't inside it** (a C-shaped forest, a park made of separate pieces): its point lands inside the place, never in a town between the pieces. Test in Task 2.
2. **The same park mapped twice** (a state park drawn as both a park and a protected area, or a campground named like its park): one place, not two stacked markers with the same name. Certified places already on the map aren't repeated as parks. Test in Task 2.
3. **A shared link to a park** (`?place=hawn-state-park-35n95w-w12345`) opened by someone with no home set, far away: its square loads and its place view opens; a link to a park that has since left OpenStreetMap opens the map plainly. Test in Task 9.
4. **A park's place view before its time zone is known, or when Open-Meteo fails:** Moon and "Fully dark from" say "Checking…", then the real times, or "Unavailable right now.", never times in the visitor's own zone. Test in Task 8.
5. **A square that fails to load or doesn't exist** (offline, ocean, outside the US and Canada): the certified places, answer and lists still work; nothing waits forever. Test in Task 5.

---



## File Structure

| File | Job |
|---|---|
| `scripts/places/osm.mjs` (new) | Pure: OSM tags → kind and title, area in hectares, a point inside the shape, which features count, one place per feature, removing doubles, place ids |
| `scripts/places/osm.test.js` (new) | Tests for the above |
| `scripts/places/osmium.mjs` (new) | Runs osmium (`tags-filter`, `export`) and downloads extracts with an md5 check |
| `scripts/build-osm-places.mjs` (new) | The script: download → cut → read → step → filter → fixes → write squares → delete big files |
| `scripts/places/osm-fixes.json` (new) | Hand fixes: `add`, `move`, `drop` |
| `src/map/places/starNights.json` (new) | Hand-written star nights keyed by place id |
| `src/map/starNights.js` (new) | `starNightsFor(place, now)`: the line and club link, hidden after a year |
| `src/map/osmCells.js` (new) | Square ids, which squares a view or home needs, loading and caching them |
| `src/map/placeWords.js` | Kind words for OSM kinds, list and answer changes, observatories list, open-at-night lines |
| `src/map/spotClouds.js` | `placeWeather` also returns the place's time zone |
| `src/components/map/placeIcons.js` | Pictures and shapes for the new kinds (from the Task 1 mockup) |
| `src/components/map/placeMarkers.js` | Zoom rules, a cap, `setPlaces` |
| `src/components/map/ListView.jsx`, `PlaceView.jsx`, `LayersMenu.jsx`, `MapPanel.css` | Star nights tag and line, Observatories section, open-at-night line, website fallback, key |
| `src/map/layers.js` | Observatories layer ready |
| `src/pages/SkyMap.jsx`, `SkyMap.css` | Loading squares, merged places, links, search |
| `src/pages/Credits.jsx` | OSM use line for places |
| `public/places/osm/*.json` (built) | One file per 5° square, plus `cells.json` and `parks.json` |
| `mockups/tool-map-icons-b.html` + `.jsx` (new, deleted at the end) | Icon choices for Task 1 |



## Data shapes

An OSM place (built file and in the page):

```json
{ "id": "hawn-state-park-35n95w-w33166421", "name": "Hawn State Park", "kind": "state-park", "latitude": 37.8297, "longitude": -90.2383, "step": 3, "website": "https://mostateparks.com/park/hawn-state-park", "source": "osm" }
```

- `kind` is one of `national-park`, `state-park`, `provincial-park`, `local-park`, `reserve-area`, `forest`, `campground`, `viewpoint`, `observatory`, `planetarium`. (`reserve-area` avoids clashing with DarkSky's `reserve`.)
- `website` is left out when OSM has none.
- Square file `public/places/osm/35n95w.json`: `{ "cell": "35n95w", "places": [...] }`. `cells.json`: the list of square ids that exist. `parks.json`: `[{ id, name, kind, latitude, longitude }]` for `national-park`, `state-park` and `provincial-park` only, for search.
- Square id: the south-west corner, floored to 5°: latitude 37.8, longitude −90.2 → `35n95w`; latitude −12, longitude 3 → `15s0e`.
- Star nights (`starNights.json`): `{ "<place id>": { "line": "Free public stargazing most Friday nights with the Astronomical Society of Eastern Missouri.", "club": "Astronomical Society of Eastern Missouri", "link": "https://…", "checked": "2026-12-05" } }`.

---



### Task 1: Icons mockup (the user picks)

**Files:**
- Create: `mockups/tool-map-icons-b.html`, `mockups/tool-map-icons-b.jsx`

**Interfaces:**
- Consumes: `placeIcon`, `DOT` look from `src/components/map/placeIcons.js` (import it so the certified dots sit beside the new ones exactly as on the map).
- Produces: the user's pick, written into the ledger as exact SVG paths for groups `outdoors` (parks, reserves, forests), `camp`, `view`, `dome` (observatory, planetarium), plus each group's outer shape and fill token.

- [ ] **Step 1:** Build a sheet in the 3a mockup style. Draw each option on the real map background color at 22px and 2× zoom, beside the three certified dots, in normal and red light. Show at least three options:
  - (a) the spec's look: a lilac ring with a dark middle and a lilac picture for B, and a bronze rounded square with a dome for observatories;
  - (b) 3a's "dot with a dark picture" style, but in a different outer shape (a lilac rounded square for B, a bronze shield or dome outline for observatories);
  - (c) a lilac diamond for B, and a bronze rounded square for observatories.
  Pictures: a pine tree for `outdoors`, a tent for `camp`, a mountain with a small eye or chevron for `view`, an observatory dome with its slit for `dome`. Add a crowded-map strip mixing all kinds, so the user can judge them at a glance.
- [ ] **Step 2:** Open it in the preview (`/starling/mockups/tool-map-icons-b.html`). Ask the user to pick, then iterate on their feedback (3a took several rounds; the user's own reference pictures settled them fastest, so ask for one if a picture doesn't land).
- [ ] **Step 3:** Ledger the pick as `Task 1: Ruling:` with the exact paths and fills.



### Task 2: Reading OpenStreetMap features

**Files:**
- Create: `scripts/places/osm.mjs`, `scripts/places/osm.test.js`, `src/map/osmCells.js` (only `cellId` for now; Task 5 adds the rest, so the page and the script share one copy)

**Interfaces:**
- Produces:
  - `osmKind(tags) → kind | null`
  - `areaHectares(geometry) → number` (0 for points)
  - `labelPoint(geometry) → [lon, lat]`
  - `osmPlace(feature) → place | null`. Here `feature` is one GeoJSONSeq line from `osmium export -a type,id`: `{ type: 'Feature', geometry, properties: { '@type': 'way', '@id': 123, ...tags } }`, and the place has no `step` yet.
  - `cellId(lat, lon) → string`, in `src/map/osmCells.js` and imported by `osm.mjs`
  - `withoutDoubles(places, certified) → places`

Rules (spec plus Claude's calls, each pinned by a test):

| Tags | kind |
|---|---|
| `boundary=national_park` | `national-park` |
| `protection_title` or `designation` matching /state park/i | `state-park` |
| …matching /provincial park/i | `provincial-park` |
| …matching /forest/i | `forest` |
| `leisure=park` | `local-park` |
| `boundary=protected_area`, `leisure=nature_reserve` | `reserve-area` |
| `tourism=camp_site` | `campground` |
| `tourism=viewpoint` | `viewpoint` |
| `man_made=observatory` | `observatory` |
| `amenity=planetarium` | `planetarium` |

- **Dropped:** no `name`; `access=private` or `access=no`; an observatory with `observatory:type` other than `astronomical`; one with `telescope:type=radio`.
- **20 hectares:** applies to every area kind, not only `leisure=park`. The spec names `leisure=park`; extending it to reserves and forests is Claude's call, so 2-acre nature preserves never become the answer. Campgrounds, viewpoints, observatories and planetariums count at any size.
- **The point:** the area's centroid when it's inside the shape. Otherwise, the middle of the longest inside stretch of the east–west line through the centroid's latitude. For a shape made of pieces, use the biggest piece.
- **Doubles:**
  - Same folded name (accents and case dropped, "the" dropped) and same kind group within 5 km: keep the bigger area (an area beats a point).
  - Drop an OSM park whose folded name contains, or is contained in, a certified place's name within 50 km.
- **id:** `${slug(name)}-${cellId}-${'n'|'w'|'r'}${osmId}`. Reuse the slug rule from `scripts/places/certified.mjs` if it has one, else lowercase ASCII words joined by `-`.

- [ ] **Step 1: Write the failing tests**

```js
test('state parks, campgrounds, viewpoints, observatories and planetariums get their kinds', () => {
  expect(osmKind({ boundary: 'protected_area', protection_title: 'State Park' })).toBe('state-park')
  expect(osmKind({ leisure: 'park', designation: 'provincial_park' })).toBe('provincial-park')
  expect(osmKind({ boundary: 'national_park' })).toBe('national-park')
  expect(osmKind({ boundary: 'protected_area', protection_title: 'National Forest' })).toBe('forest')
  expect(osmKind({ leisure: 'nature_reserve' })).toBe('reserve-area')
  expect(osmKind({ tourism: 'camp_site' })).toBe('campground')
  expect(osmKind({ tourism: 'viewpoint' })).toBe('viewpoint')
  expect(osmKind({ man_made: 'observatory' })).toBe('observatory')
  expect(osmKind({ amenity: 'planetarium' })).toBe('planetarium')
})

test('unnamed, private, small, weather and radio features are left out', () => {
  expect(osmPlace(feature({ tourism: 'viewpoint' }))).toBeNull()
  expect(osmPlace(feature({ name: 'Back 40', leisure: 'park', access: 'private' }, square(1000)))).toBeNull()
  expect(osmPlace(feature({ name: 'Pocket Park', leisure: 'park' }, square(300)))).toBeNull()
  expect(osmPlace(feature({ name: 'Big Woods', leisure: 'nature_reserve' }, square(300)))).toBeNull()
  expect(osmPlace(feature({ name: 'Weather Station', man_made: 'observatory', 'observatory:type': 'meteorological' }))).toBeNull()
  expect(osmPlace(feature({ name: 'Dish', man_made: 'observatory', 'telescope:type': 'radio' }))).toBeNull()
  expect(osmPlace(feature({ name: 'Hawn State Park', boundary: 'protected_area', protection_title: 'State Park' }, square(2000))).kind).toBe('state-park')
})

test('an area is measured in hectares on the ground', () => {
  expect(areaHectares(square(1000))).toBeCloseTo(100, 0)
})

test('a C-shaped place gets a point inside it, not in the gap', () => {
  const [lon, lat] = labelPoint(cShape)

  expect(inside(cShape, lon, lat)).toBe(true)
})

test('a place in pieces gets its point in the biggest piece', () => {
  expect(inside(bigPiece, ...labelPoint(twoPieces))).toBe(true)
})

test('squares are named by their south-west corner', () => {
  expect(cellId(37.8, -90.2)).toBe('35n95w')
  expect(cellId(-12, 3)).toBe('15s0e')
  expect(cellId(45, -75)).toBe('45n75w')
})

test('ids carry the name, the square and the OSM object', () => {
  expect(osmPlace(feature({ name: 'Hawn State Park', boundary: 'protected_area', protection_title: 'State Park' }, square(2000, 37.83, -90.24), 'way', 33166421)).id).toBe('hawn-state-park-35n95w-w33166421')
})

test('a park drawn twice is one place, and certified places aren’t repeated', () => {
  const kept = withoutDoubles([hawnArea, hawnPoint, otherHawnFarAway, bigBendOsm], [bigBendCertified])

  expect(kept.map(place => place.id)).toEqual([hawnArea.id, otherHawnFarAway.id])
})
```

  - `feature(tags, geometry = point, type = 'node', id = 1)` builds a GeoJSONSeq feature.
  - `square(metres, lat = 38, lon = -90)` makes a square polygon of that side.
  - `inside(shape, lon, lat)` is a test helper doing a ray-cast.
  - The other fixtures are small hand-made polygons and places.

- [ ] **Step 2:** Run `npx vitest run scripts/places/osm.test.js`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `scripts/places/osm.mjs` with the signatures above. Area: planar shoelace on equirectangular metres (x scaled by cos of the shape's mean latitude), holes subtracted.
- [ ] **Step 4:** Run the same command. Expected: PASS.



### Task 3: The build script

**Files:**
- Create: `scripts/places/osmium.mjs`, `scripts/build-osm-places.mjs`, `scripts/places/osm-fixes.json` (`{ "add": [], "move": {}, "drop": [] }`)
- Modify: `package.json` (only the line `"places-osm": "node scripts/build-osm-places.mjs"`)
- Test: `scripts/places/osm.test.js`

**Interfaces:**
- Consumes: Task 2's functions; `nightStep` from `scripts/places/nightSteps.mjs`; `DARK` from `src/map/darkScale.js`; `src/map/places/certified.json`; `src/map/places/starNights.json` (Task 4; an empty `{}` is fine until then).
- Produces: `public/places/osm/<cell>.json`, `cells.json`, `parks.json` in the data shapes above. Also `keepPlace(place, starNightIds) → boolean`, exported from `osm.mjs`.

Steps of the script, per region in `REGIONS = ['us', 'canada']`. Flags:
- `--region us` runs one region;
- `--keep` skips deleting the big file;
- `--out <dir>` writes somewhere else (for the fixture check);
- `--fixes-only` skips steps 1–2 and rereads the saved `<region>-places.geojsonseq`, which is small and always kept, so hand fixes can be applied after the big files are gone.


1. **Download:** if `.cache/osm/<region>-latest.osm.pbf` is missing, download `https://download.geofabrik.de/north-america/<region>-latest.osm.pbf`, streaming to a `.part` file and printing progress every 100 MB. Check it against Geofabrik's `.md5`, then rename. If a file is already there (like the one started on 2026-12-04), check its md5 first.
2. **Cut down:**
   ```
   osmium tags-filter <pbf> nwr/boundary=national_park,protected_area nwr/leisure=nature_reserve,park nwr/tourism=camp_site,viewpoint nwr/man_made=observatory nwr/amenity=planetarium -o .cache/osm/<region>-places.osm.pbf --overwrite
   ```
   Then `osmium export … -f geojsonseq -a type,id --geometry-types=point,polygon -o .cache/osm/<region>-places.geojsonseq --overwrite`. On success, delete the big pbf unless `--keep`.
3. **Read:** read the GeoJSONSeq with `readline`. Strip the leading RS byte (`\x1e`) if present. Pass each line through `osmPlace`.
4. **Fix and step:**
   - Apply `osm-fixes.json`: `drop` ids out, `move` ids to the given `[lat, lon]` (recomputing the cell and id), `add` places in.
   - Sort by `cellId`, then latitude (so the 64-tile cache hits), and add `step = await nightStep(lon, lat)`.
5. **Keep:** `keepPlace` keeps observatories and planetariums always, other kinds when `step !== null && step <= DARK` or the id is in star nights, and every `add` fix.
6. **Write:**
   - Run `withoutDoubles` against certified places.
   - Round coordinates to 4 places.
   - Write the squares sorted by id. Write `cells.json` and `parks.json`.
   - Print counts by kind and the 10 biggest squares by bytes.
   - Fail loudly if any square is over 2 MB, or the folder is over 25 MB (then the plan's place format needs shortening; ledger it).

- [ ] **Step 1: Write the failing test** for `keepPlace`:

```js
test('dark parks count, bright ones only with star nights, observatories always', () => {
  expect(keepPlace({ id: 'a', kind: 'state-park', step: 3 }, new Set())).toBe(true)
  expect(keepPlace({ id: 'b', kind: 'park', step: 6 }, new Set())).toBe(false)
  expect(keepPlace({ id: 'b', kind: 'park', step: 6 }, new Set(['b']))).toBe(true)
  expect(keepPlace({ id: 'c', kind: 'campground', step: null }, new Set())).toBe(false)
  expect(keepPlace({ id: 'd', kind: 'planetarium', step: 9 }, new Set())).toBe(true)
})
```

- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement `keepPlace`, `osmium.mjs` (`download(region)`, `cutDown(region)`, `exportPlaces(region)`, using `spawn` and rejecting on a non-zero exit) and the script.
- [ ] **Step 4:** Run the test. Expected: PASS. Then check the wiring without the big files:
  - Write a tiny `.osm` XML fixture: one named viewpoint node, one 30 ha `leisure=park` way, one observatory.
  - Run `osmium cat` on it into `.cache/osm/test-places.osm.pbf`, then `node scripts/build-osm-places.mjs --region test --keep --out .cache/osm/test-out`.
  - Expected: the output folder has one square file with 3 places (or fewer if they're bright, and the printout says which), plus `cells.json`.
  - Delete the fixture output afterward.



### Task 4: Star nights

**Files:**
- Create: `src/map/places/starNights.json`, `src/map/starNights.js`, `src/map/starNights.test.js`

**Interfaces:**
- Produces:
  - `starNightsFor(place, now) → { line, club, link } | null`
  - `STALE_DAYS = 365`

- [ ] **Step 1: Write the failing tests**

```js
const nights = { stacy: { line: 'Free public telescope nights about once a month with the St. Louis Astronomical Society.', club: 'St. Louis Astronomical Society', link: 'https://www.slasonline.org', checked: '2026-12-05' } }

test('a place with star nights gets its line and club link', () => {
  expect(starNightsFor({ id: 'stacy' }, new Date('2027-01-01'), nights)).toEqual({ line: nights.stacy.line, club: 'St. Louis Astronomical Society', link: 'https://www.slasonline.org' })
})

test('a line not rechecked for a year is hidden until someone checks it again', () => {
  expect(starNightsFor({ id: 'stacy' }, new Date('2027-12-06'), nights)).toBeNull()
})

test('places without star nights get nothing', () => {
  expect(starNightsFor({ id: 'hawn' }, new Date('2027-01-01'), nights)).toBeNull()
})
```

  (`starNightsFor(place, now, all = STAR_NIGHTS)`, where `STAR_NIGHTS` is the JSON file.)
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. Then fill `starNights.json` with entries checked on the clubs' own sites today, giving each its date:
  - **Stacy Park:** the St. Louis Astronomical Society's public nights.
  - **Broemmelsiek Park** (added in Task 10): the Astronomical Society of Eastern Missouri's Friday nights at its Astronomy Viewing Area, reached from Schwede Road.
  Broemmelsiek's id only exists after the Task 10 build, so this task adds Stacy Park alone. Task 10 adds Broemmelsiek once its id is known. Words are Starling's own, facts only, no copied text.
- [ ] **Step 4:** Run it. Expected: PASS.



### Task 5: Loading squares in the page

**Files:**
- Create: `src/map/osmCells.js`, `src/map/osmCells.test.js`

**Interfaces:**
- Produces:
  - `cellId(lat, lon)` (same rule as the script's; the script imports this one, so there's one copy).
  - `cellsInView({ west, south, east, north }) → string[]` (wraps longitudes into −180…180).
  - `cellsNear(home, km) → string[]`
  - `cellOfId(id) → string | null`
  - `makeCellLoader({ fetcher = fetch, base }) → { known(): Promise<Set<string>>, load(ids): Promise<place[]> }`
- **Loader rules:**
  - `load` only asks for ids in `cells.json`.
  - It caches each square's promise.
  - A failed or non-JSON answer gives `[]` for that square (and can be retried on the next `load`).
  - Places come back with `kindName` and `source: 'osm'`.

- [ ] **Step 1: Write the failing tests**

```js
test('a view asks for every square it touches, across the 180° line too', () => {
  expect(cellsInView({ west: -96, south: 34, east: -89, north: 41 })).toEqual(['30n100w', '30n95w', '30n90w', '35n100w', '35n95w', '35n90w', '40n100w', '40n95w', '40n90w'])
  expect(cellsInView({ west: 178, south: -20, east: 182, north: -16 })).toEqual(['20s175e', '20s180w'])
})

test('home asks for the squares within reach of the list', () => {
  expect(cellsNear({ latitude: 38.63, longitude: -90.2 }, 483)).toContain('35n95w')
  expect(cellsNear({ latitude: 38.63, longitude: -90.2 }, 483)).not.toContain('50n95w')
})

test('a park id says which square it lives in', () => {
  expect(cellOfId('hawn-state-park-35n95w-w33166421')).toBe('35n95w')
  expect(cellOfId('stacy-park-urban-night-sky-place')).toBeNull()
})

test('only squares that exist are fetched, each once, and a failed one gives no places', async () => {
  const asked = []
  const fetcher = async url => {
    asked.push(url)
    if (url.endsWith('cells.json')) return { ok: true, json: async () => ['35n95w', '30n95w'] }
    if (url.endsWith('30n95w.json')) return { ok: false }
    return { ok: true, json: async () => ({ cell: '35n95w', places: [{ id: 'p', name: 'Hawn State Park', kind: 'state-park' }] }) }
  }
  const cells = makeCellLoader({ fetcher, base: '/x/' })

  expect((await cells.load(['35n95w', '30n95w', '0n0e'])).map(place => place.kindName)).toEqual(['State park'])
  await cells.load(['35n95w'])
  expect(asked).toEqual(['/x/cells.json', '/x/35n95w.json', '/x/30n95w.json'])
})
```

- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement around the existing `cellId`.
- [ ] **Step 4:** Run it plus `scripts/places/osm.test.js`. Expected: PASS.



### Task 6: Words

**Files:**
- Modify: `src/map/placeWords.js`, `src/map/placeWords.test.js`

**Interfaces:**
- Produces:
  - `kindWord(kind)` for the new kinds: National park, State park, Provincial park, Park, Nature reserve, Forest, Campground, Viewpoint, Observatory, Planetarium.
  - `isObservatory(place) → boolean`
  - `nearObservatories(home, places) → places` (within `NEAR`, nearest first)
  - `checkLine(place) → string | null`: "Check it's open at night before you go." for OSM non-observatories; "Check visiting hours." for observatories and planetariums; `null` for certified places.
  - `noneNear(home)` now says "No stargazing places within 300 miles yet."
  - `nearPlaces(home, places)` leaves out observatories.
  - `answerLines({ home, homeStep, places, now })` takes a star-night fallback and leaves out observatories.
  - Ties at equal distance go to certified places.

- [ ] **Step 1: Write the failing tests**

```js
test('park kinds read as plain words', () => {
  expect(['national-park', 'state-park', 'provincial-park', 'park', 'reserve-area', 'forest', 'campground', 'viewpoint', 'observatory', 'planetarium'].map(kindWord)).toEqual(['National park', 'State park', 'Provincial park', 'Park', 'Nature reserve', 'Forest', 'Campground', 'Viewpoint', 'Observatory', 'Planetarium'])
})

test('markers name parks the way the spec shows', () => {
  expect(markerName({ ...hawnOsm }, stLouis)).toBe('Hawn State Park, state park, dark, 55 mi south')
})

test('observatories get their own list and stay out of the stargazing list and the answer', () => {
  expect(nearPlaces(stLouis, [hawnOsm, observatory]).map(place => place.id)).toEqual([hawnOsm.id])
  expect(nearObservatories(stLouis, [hawnOsm, observatory]).map(place => place.id)).toEqual([observatory.id])
  expect(answerLines({ home: stLouis, homeStep: 8, places: [{ ...observatory, step: 2 }] })).toBeNull()
})

test('the nearest dark place can be a park, and certified places win ties', () => {
  expect(answerLines({ home: stLouis, homeStep: 8, places: [hawnOsm] }).first).toBe('The nearest dark sky is Hawn State Park, 55 miles south.')
  expect(answerLines({ home: stLouis, homeStep: 8, places: [{ ...hawnOsm, id: 'x', name: 'Twin' }, hawn] }).first).toContain('Hawn State Park')
})

test('far from any dark sky, the answer points to the nearest public star nights', () => {
  const lines = answerLines({ home: stLouis, homeStep: 8, places: [stacy, bigBend], now: new Date('2027-01-01'), nights: { [stacy.id]: { line: '…', club: 'SLAS', link: 'x', checked: '2026-12-05' } } })

  expect(lines.first).toBe('The nearest dark sky is far away: Big Bend National Park, 988 miles southwest. Closer to home, try Stacy Park’s public telescope nights.')
})

test('parks and campgrounds say to check they’re open, observatories say to check hours, certified places say nothing', () => {
  expect(checkLine(hawnOsm)).toBe('Check it’s open at night before you go.')
  expect(checkLine(observatory)).toBe('Check visiting hours.')
  expect(checkLine(hawn)).toBeNull()
})
```

  - `hawnOsm` is `{ id: 'hawn-state-park-35n95w-w1', kind: 'state-park', source: 'osm', step: 3, … }`.
  - `observatory` is a `source: 'osm'` place with kind `observatory`.
  - Update the existing `noneNear` tests to the new words.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. `answerLines` takes `now` and `nights` (default `STAR_NIGHTS`) and uses `starNightsFor`; the "far away" line names the nearest place with live star nights within `NEAR`.
- [ ] **Step 4:** Run it plus `MapPanel.test.jsx`. Expected: PASS (update the old "No certified dark sky places…" assertions to the new words).



### Task 7: Icons and the key

**Files:**
- Modify: `src/components/map/placeIcons.js`, `placeIcons.test.js`, `src/components/map/LayersMenu.jsx`, `src/components/map/MapPanel.test.jsx`, `src/pages/SkyMap.css`

**Interfaces:**
- Consumes: Task 1's pick.
- Produces:
  - `iconGroup(kind)`: `outdoors` for national-park, state-park, provincial-park, park, reserve-area and forest; `camp` for campground; `view` for viewpoint; `dome` for observatory and planetarium.
  - `placeIcon(kind)`: the group's outer shape plus picture, with the class `shape-<group>` on the svg.
  - `ICON_KEY`: seven lines, the three certified ones first, then 'Park, forest or nature reserve', 'Campground', 'Viewpoint', 'Observatory or planetarium'.
  - The Layers key ends with the note "Parks, campgrounds and viewpoints show when you zoom in."

- [ ] **Step 1: Write the failing tests:**
  - Every group's outer path differs from the certified dot.
  - Each new kind maps to its group.
  - The key has seven lines and the note.
  - The CSS fill for `.shape-outdoors`, `.shape-camp` and `.shape-view` is the picked B token, and for `.shape-dome` the picked observatory token.
  - Red light keeps them apart by shape. Assert that no two groups share both outer path and fill.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement from the ledgered paths.
- [ ] **Step 4:** Run it. Expected: PASS.



### Task 8: Place view, list and time zones

**Files:**
- Modify: `src/map/spotClouds.js` (+ test), `src/components/map/PlaceView.jsx` (+ test), `src/components/map/ListView.jsx`, `src/components/map/MapPanel.css`, `src/components/map/MapPanel.test.jsx`

**Interfaces:**
- Consumes: `starNightsFor`, `checkLine`, `nearObservatories`, `isObservatory`, `ICON_KEY`.
- Produces:
  - `placeWeather(place, now, { signal, fetcher }) → Promise<{ clouds: string, timeZone: string | null }>`. `spotClouds` keeps its signature and returns `.clouds`.
  - `PlaceView` takes `tonight` as `{ moon, dark }`, where each may be `CHECKING` or 'Unavailable right now.', and a new prop `nights`.
  - `ListView` takes `observatories`.

**Place view:**
- Under the facts: the star nights line, with "Visit the club's site" as a link to `link`; then the `checkLine`.
- **Website button:**
  - the place's own `website`;
  - else, for OSM places, "On OpenStreetMap", linking to `https://www.openstreetmap.org/<node|way|relation>/<id>` (from the id's tail);
  - else the DarkSky page, as now.
- Advanced mode shows "Certified <year>" only for certified places (already conditional on `year`).

**List:**
- Rows for places with live star nights get a small "Star nights" tag after the name. It's words, not just a color.
- **"Observatories and planetariums"** comes after the stargazing list:
  - an `<h2>` and the nearest 5, then "Show N more";
  - rows have the icon, name and "Observatory · 12 mi west";
  - no light pollution pill. It's Claude's call: a pill says nothing useful about a planetarium.
- **The credit line:**
  - Under any list that holds OSM places: "Parks and observatories © OpenStreetMap contributors", linked to openstreetmap.org/copyright, in the quiet `map-suggest` style.
  - It only shows when at least one OSM place is in the lists.

- [ ] **Step 1: Write the failing tests:**
  - **`placeWeather`:**
    - returns the zone from `raw.timezone` with a fake fetcher;
    - a failed fetch gives `{ clouds: 'Clouds unavailable right now.', timeZone: null }`.
  - **PlaceView:**
    - an OSM park shows "Check it's open at night before you go." and an "On OpenStreetMap" link to `https://www.openstreetmap.org/way/33166421`;
    - Stacy Park with nights shows its line and a "Visit the club's site" link;
    - a `tonight` of `{ moon: 'Checking…', dark: 'Checking…' }` renders those words.
  - **ListView:**
    - the Observatories heading, 5 rows, then "Show 2 more" when there are 7;
    - no `map-pill` in observatory rows;
    - the "Star nights" tag on Stacy's row;
    - the OSM credit link, shown only when an OSM place is listed.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. CSS for the tag: `--raised` chip, small text, same height as the pill.
- [ ] **Step 4:** Run them. Expected: PASS.



### Task 9: Markers and wiring

**Files:**
- Modify: `src/components/map/placeMarkers.js` (+ test), `src/map/layers.js` (+ test), `src/pages/SkyMap.jsx` (+ test), `src/pages/Credits.jsx` (+ test)

**Interfaces:**
- Consumes: everything above.
- Produces:
  - `placesInView(places, { project, width, height, center, chosenId, zoom, observatories })`
  - `MIN_ZOOM = { certified: 0, dome: 7, other: 9 }`
  - `MAX_EXTRA = 300`
  - The `showPlaces` handle gains `setPlaces(places)` and `setOptions({ observatories })`.

**Marker rules** (Claude's calls; the user rejected bubbles, so density is handled by zoom and a cap):
- Certified places show at every zoom.
- Observatories and planetariums show from zoom 7, and only when the Observatories layer is on.
- Other OSM places show from zoom 9 (the zoom choosing a place moves to).
- At most 300 non-certified markers are drawn, the ones nearest the map's middle. The chosen place always draws.

**Page wiring:**
- `layers.js`: `observatories` becomes `ready: true`.
- **SkyMap:**
  - `const cells = useMemo(() => makeCellLoader({ base: \`${import.meta.env.BASE_URL}places/osm/\` }), [])`.
  - State `osmPlaces` is a Map by id, merged into `places = [...PLACES, ...osmPlaces.values()]` with `useMemo`.
  - Load `cellsNear(home, 805)` when home changes. 805 km is 500 miles, so the far-away answer can still find nearby star nights. It's Claude's call.
  - On `moveend` at zoom ≥ 7, load `cellsInView(map.getBounds())`.
  - Hand `places` to `showPlaces` (`setPlaces`), the list, the answer and search.
  - The answer box waits for the home squares' first load. While waiting, it shows the home sky line alone, as when the step is unknown.
- **`?place=`:** if `findPlace(PLACES, id)` fails and `cellOfId(id)` is a square, load that square, then open the place. If it isn't in the square, drop the id from the address and open the map plainly.
- **Chosen OSM place:** `placeWeather` replaces `spotClouds`. `tonight` is computed from `{ ...chosen, timeZone }` once the zone arrives, `CHECKING` before, and 'Unavailable right now.' if the zone is `null`.
- **Search:** `places` (certified plus loaded squares), plus `parks.json` loaded the first time the search box gets text. Choosing a park from `parks.json` loads its square first.
- **Credits:** the MapLibre entry's use line becomes "The Sky map, Earth’s city lights at night, and stargazing places: certified dark sky places, parks, campgrounds, viewpoints and observatories." 

- [ ] **Step 1: Write the failing tests:**
  - **placeMarkers:**
    - at zoom 8 a park isn't drawn but an observatory is;
    - at zoom 6 neither is, but the certified place is;
    - with observatories off, none are drawn;
    - 400 parks in view at zoom 10 draw 300, the nearest to the middle;
    - the chosen park draws at zoom 3.
  - **layers:** Observatories is ready.
  - **SkyMap (source checks, as 3a's):**
    - it loads `cellsNear(home, 805)`;
    - an unknown `?place=` with a square id reaches `cellOfId`.
  - **Credits:** the use line has the new wording.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the full suite: `npx vitest run --exclude ".claude/**" --maxWorkers=4`. Expected: PASS.



### Task 10: The real build and the completeness check

**Files:**
- Modify: `scripts/places/osm-fixes.json`, `src/map/places/starNights.json`
- Create: `public/places/osm/*.json`, `docs/superpowers/notes/2026-12-sky-map-completeness.md`

- [ ] **Step 1:** Once both downloads have finished (they started 2026-12-04 at about 0.9 MB/s, so about 6 hours), run `npm run places-osm` in the background with its output going to `.superpowers/sdd/…/osm-build.log`. Expected:
  - md5 checks pass;
  - per-kind counts are printed;
  - no square is over 2 MB and the total is under 25 MB;
  - both big pbf files are gone afterward;
  - `public/places/osm/cells.json` lists the squares.
- [ ] **Step 2: Completeness check, St. Louis.** Compare our list within 300 miles against:
  - DarkSky's places in the area (already in certified);
  - St. Louis Magazine's "Where to go stargazing around St. Louis";
  - the St. Louis Astronomical Society's dark sky locations page;
  - ASEM's "places to observe" page;
  - Night Sky Network club pages for clubs within 300 miles.
  For each place they name, record in the notes file: found (with its id), or missing and why (bright and no star nights, not in OSM, unnamed, too small). Fix misses in `osm-fixes.json`: `add` for a real stargazing place the rules missed, `move` for a pin in the wrong spot. **Broemmelsiek Park** must end up with its pin at the Astronomy Viewing Area off Schwede Road and its star nights line. Put its real id into `starNights.json`.
- [ ] **Step 3: Completeness check, two more.** Toronto (Canada: the RASC Toronto Centre's observing sites, local guides) and Tucson (desert US: the Tucson Amateur Astronomy Association's sites, Kitt Peak and the observatories around it), the same way. Cities outside the US and Canada wait until their regions are added (spec: regions grow over time). Ledger that as a ruling.
- [ ] **Step 4:** Apply the fixes with `npm run places-osm -- --fixes-only`. Expected: the fixed places appear in their squares, and Broemmelsiek has its star nights line.
- [ ] **Step 5: Preview check:**
  - At home in St. Louis, the answer names the nearest dark park.
  - The list has parks with "Star nights" on Stacy and Broemmelsiek.
  - Observatories show in their own list.
  - Zooming to 9 over the Ozarks shows park, campground and viewpoint markers that don't jitter or shift.
  - A park's place view fills its Moon and dark times after "Checking…".
  - A `?place=` link to a park opens it with no home set.
  - Red light and a phone width both look right.
- [ ] **Step 6:** Delete the Task 1 mockup files. Run the full suite. Expected: PASS.
