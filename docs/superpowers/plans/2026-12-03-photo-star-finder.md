# Photo Star Finder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `/tools/photo`. Visitors try three sample photos, or share their own night photo, and get it back with constellation lines, names and an "In your photo" list drawn in Starling's style, plus a Save picture button.

**Architecture:**
- **Pure modules** in `src/sky/photo/`:
  - read astrometry.net's answer (FITS → WCS)
  - turn sky positions into photo pixels
  - read the photo's capture time and lens
  - work out what's in the photo
  - write the words
  - The Vite dev-server helper (Node) uses some of them too.
- **The helper** lives in `server/`: two routes, send and check, added to `npm run dev` by a plugin in `vite.config.js`. It holds `ASTROMETRY_KEY`.
- **The page:** React pieces in `src/components/photo/` and the page in `src/pages/PhotoFinder.jsx`. The approved mockup `mockups/tool-photo.jsx` + `.html` is the reference for markup, wording and CSS; its glyphs, `fitLabels`, `savePicture`, `listWords`, `summary` and `fieldWords` move over nearly as they are.

**Tech Stack:** React 19, React Router, astronomy-engine (installed), Vite 8 plugin API, Node's built-in `fetch`/`FormData`/`Blob`, Vitest with `renderToStaticMarkup` (no jsdom in this project), plain CSS with theme tokens.

**Spec:** `docs/superpowers/specs/2026-11-26-photo-tool-design.md` (approved 2026-11-26, updated 2026-12-03). Mockup: `mockups/tool-photo.html` / `.jsx` (approved 2026-12-02, round 2 list, plain glowing labels).

**Data on disk (git-ignored, made 2026-12-03):** `data/raw/photo-samples/small/<file>.jpg` (2000px copies that were solved), `solved/<file>.json` (`subid`, `job`, `info` with `calibration`, `annotations`), `solved/<file>.wcs.fits`, `solved/<file>.axy.fits`, and `sources.json` (title, Commons page, license, author, local capture time).

## Global Constraints

- **Code style** (the user's): uppercase section headers (`// WCS`, `/* RESULT */`), three blank lines between sections, no other comments, only the classes that are needed. The user reads every line, so prefer plain code over clever code.
- **No new packages.** EXIF and FITS readers are hand-written.
- **Shared folder:** other sessions edit this checkout. Touch only the files named here. Re-read `vite.config.js`, `src/App.jsx`, `src/components/tools/toolList.js` and `src/pages/Credits.jsx` just before editing them. Commit nothing (the user commits). Switch no branch.
- **The key** is read only from `.env.local` (`ASTROMETRY_KEY`, no `VITE_` prefix) inside the helper. Never print it, log it, send it to the browser, or put it in a file Claude writes.
- **Uploads go out** with `publicly_visible=n`, `allow_commercial_use=n`, `allow_modifications=n`. Each real upload during building shows on the user's astrometry.net account, so ask the user before every manual test upload.
- **Nothing is stored** in the browser (no `localStorage`) or by the helper (it keeps tickets in memory only).
- **The page always has** Starling's header and footer, `ToolTitle` (back arrow to `/tools`) in place of the h1, the 1120px column, solid cards, and one yellow button per screen.
- **Accessibility:** focus moves to each state's heading. Touch targets ≥ 44px. Theme tokens are used for the on-screen drawing, so red light works; the saved picture always uses the normal colors. The site's Pause animations switch (`html.still`, set by `MotionToggle.jsx`) and `prefers-reduced-motion` stop the twinkles and the highlight pulse.
- **Copy** is the mockup's wording; the user edits copy later.
- **Claude's call while planning (the user can reverse it): a pixel check replaces the detected-dots list.**
  - The spec says a planet or the Moon shows only on a bright dot astrometry.net detected (its `axy` file).
  - Checked on 2026-12-03, that list misses bright, overexposed stars: Rigel and Saiph in the Orion sample, Kaus Australis and Nunki in the Jupiter sample, Alcyone in the Pleiades.
  - So Starling looks at the photo's own pixels instead (`brightSpot`, Task 4), and uses the same check to keep names off stars hidden by land or trees. The helper doesn't fetch the `axy` file.
- **Claude's call while planning: whose list leads.**
  - Wide photos are named from Starling's own catalog. astrometry.net's list for a wide shot is mostly obscure names, like "Al Taj IV" and "Kursi al Jauzah".
  - Close-ups (10° wide or less) add astrometry.net's named stars and NGC/IC objects that Starling lacks, so telescope photos aren't empty, as the spec asks.

## Review Focus

1. **Portrait and rotated photos.**
   - Expected: phone photos stored sideways with an EXIF orientation tag come back upright, with the lines on the right stars.
   - How: the shrunk copy is drawn from `createImageBitmap(file, { imageOrientation: 'from-image' })`, and the original is shown and saved from that same bitmap.
   - Covered by the `fitSize` portrait test in Task 2 and a portrait check in Task 9.
2. **Names on land or trees.**
   - Expected: stars and planets behind a dune or tree get no label.
   - How: the bright-spot check in Task 4.
   - Covered by the `brightSpot` tests (Task 4), plus browser checks in Task 9: in the Orion sample, Nihal and Zaurak on the dune are unlabeled; in the Jupiter sample, Saturn behind the tree is hidden.
3. **No capture time.** Screenshots and messaging apps strip the date.
   - Expected: no planets or Moon, and the "When did you take it?" field shows. Entering a date adds only planets that sit on a bright spot.
   - Covered by the `photoContents` test with `taken: null` (Task 4) and the Result render test (Task 7).
4. **Very large photos** (48 MP, 30 MB HEIC or JPEG).
   - Expected: shrinking never crashes, and only the ≤2000px copy is sent.
   - The helper refuses bodies over 6 MB with `413`, which the page shows as "notphoto".
   - Covered by the helper test (Task 5) and a browser check (Task 9).
5. **Leaving mid-wait, or Stop looking.**
   - Expected: polling stops, no state update after leaving, and the tab title is restored.
   - Covered by the reducer tests (Task 6) and a browser check (Task 9).

---

### Task 1: Read astrometry.net's answer and map sky to pixels

**Files:**
- Create: `src/sky/photo/fits.js`, `src/sky/photo/wcs.js`, `src/sky/photo/answer.js`
- Create fixture: `src/sky/photo/test-data/orion-dune.wcs.fits` (copy of `data/raw/photo-samples/solved/orion-dune.wcs.fits`, 11.5 KB)
- Test: `src/sky/photo/fits.test.js`, `src/sky/photo/wcs.test.js`, `src/sky/photo/answer.test.js`

**Interfaces:**
- **`fits.js`** produces `readHeader(bytes: Uint8Array) → object`. It reads the first header's 80-character cards up to `END`; numbers become numbers, quoted strings are trimmed.
- **`wcs.js`** produces:
  - `readWcs(bytes) → Wcs`
  - `skyToPixel(wcs, raDeg, decDeg) → {x, y} | null`. It returns `null` when the point is behind the camera (TAN `cos c ≤ 0`).
  - `pixelToSky(wcs, x, y) → {ra, dec}` in degrees, ra 0–360.
  - `fieldOf(wcs) → {width, height, center: {ra, dec}}`. Width and height are degrees measured across the middle row and column (edge to edge); center is `pixelToSky` at `(width/2, height/2)`.
  - `Wcs = {crval: [ra, dec], crpix: [x, y], cd: [[c11, c12], [c21, c22]], sip: {a, b, ap, bp} | null, width, height}`. Each of `a, b, ap, bp` is a list of `[p, q, coef]`.
  - **Pixels are 0-based from the image's top-left:** `x = FITS x − 1`. This was checked 2026-12-03: astrometry's annotation `pixelx` equals the FITS value.
- **`answer.js`** produces:
  - `answerOf(wcsBytes, annotationsJson, calibration) → {wcs, annotations, calibration}`
  - `annotations: [{type, names, x, y, radius, vmag}]` keeps only items inside the frame, with `x = pixelx − 1`, `y = pixely − 1`
  - `calibration: {ra, dec, pixscale, orientation, parity}` as astrometry sent it
  - `properName(names) → string | null`: the first part before " / " of the second entry. For example `['α Ori / 58 Ori', 'Betelgeuse / Al Mankib / Betelgeux']` gives `'Betelgeuse'`, and `['18 Tau']` gives `null`.

- [ ] **Step 1: Copy the fixture**

  Run:
  ```bash
  mkdir -p src/sky/photo/test-data
  cp data/raw/photo-samples/solved/orion-dune.wcs.fits src/sky/photo/test-data/
  ```

- [ ] **Step 2: Write failing tests.** The tests read the fixture with `fs.readFileSync(new URL('./test-data/orion-dune.wcs.fits', import.meta.url))`.
  - **`fits.test.js`:**
    - `CRVAL1` is `79.7129345638`
    - `CTYPE1` is `'RA---TAN-SIP'`
    - `IMAGEW` is `2000`, `IMAGEH` is `1261`
    - `A_ORDER` is `2`
  - **`wcs.test.js`:**
    - Betelgeuse `skyToPixel(wcs, 88.7929, 7.4071)` is within 0.5px of `(769.57, 166.41)`.
    - Rigel `(78.6345, -8.2016)` is within 0.5px of `(683.14, 684.54)`.
    - `pixelToSky(skyToPixel(p))` returns `p` within 0.01° for both.
    - `skyToPixel(wcs, 259.71, -10.16)` (opposite the center) is `null`.
    - `fieldOf(wcs).width` is within 0.3 of `64.3`, and `center` is within 0.2° of `(71.33, 0.49)`.
    - A WCS with `sip: null` round-trips too: build it by hand from the same CRVAL/CRPIX/CD.
  - **`answer.test.js`:**
    - `answerOf` drops an annotation with `pixelx: 2100` (outside a 2000px frame).
    - It turns `pixelx: 770.5685` into `x: 769.5685`.
    - The `properName` cases above.

- [ ] **Step 3: Run `npx vitest run src/sky/photo`. Expect FAIL (modules missing).**

- [ ] **Step 4: Implement.**
  - **`skyToPixel`:**
    1. Standard gnomonic: `ξ = cos δ sin(α−α0) / cos c`, `η = (cos δ0 sin δ − sin δ0 cos δ cos(α−α0)) / cos c`, both in degrees.
    2. `(U, V) = CD⁻¹·(ξ, η)`.
    3. `U' = U + Σ AP_pq U^p V^q` (and the same for V with BP).
    4. Pixel = `U' + CRPIX1 − 1`, `V' + CRPIX2 − 1`.
  - **`pixelToSky`** runs the reverse with A/B.
  - **Byte reading** uses `TextDecoder('ascii')` on `Uint8Array`, so it runs in both Node and the browser.

- [ ] **Step 5: Run `npx vitest run src/sky/photo`. Expect PASS.**

---

### Task 2: Read the photo's time and lens, and shrink it

**Files:**
- Create: `src/sky/photo/exif.js`, `src/sky/photo/shrink.js`
- Test: `src/sky/photo/exif.test.js`, `src/sky/photo/shrink.test.js`

**Interfaces:**
- **`exif.js`** produces:
  - `readExif(buffer: ArrayBuffer) → {taken: 'YYYY:MM:DD HH:MM:SS' | null, offset: '+HH:MM' | null, focal35: number | null}`
    - Reads only `DateTimeOriginal` 0x9003, `OffsetTimeOriginal` 0x9011 and `FocalLengthIn35mmFilm` 0xA405 from the Exif sub-IFD of a JPEG's APP1.
    - Never follows the GPS IFD pointer (0x8825).
    - Returns all `null` for non-JPEG or broken data, and never throws.
  - `takenAt(exif, timeZone) → Date | null`: uses `offset` when present, else the visitor's place `timeZone`.
  - `widthHint(focal35) → {lower, upper} | null`, in degrees of width:
    - `fov = 2·atan(36 / (2·focal35))` in degrees
    - `lower = floor(fov × 0.5)`, `upper = ceil(fov × 1.3)`
    - `null` when `focal35` is missing
- **`shrink.js`** produces:
  - `fitSize(width, height, longest = 2000) → {width, height, scale}`: never upscales. `scale` is `small / original`.
  - `shrinkPhoto(file) → Promise<{bitmap, blob, width, height, scale}>`, browser only, not unit-tested:
    1. `createImageBitmap(file, {imageOrientation: 'from-image'})`
    2. Draw onto a canvas of `fitSize`.
    3. `toBlob('image/jpeg', 0.9)`.
    4. Rejects with `Error('notphoto')` when the bitmap can't be made (e.g. HEIC in Chrome).

- [ ] **Step 1: Write failing tests.**
  - `exif.test.js` builds a small JPEG byte array in the test (SOI, APP1 `Exif\0\0`, little-endian TIFF, IFD0 with an ExifIFD pointer and a GPS pointer, Exif IFD with the three tags, EOI).
    - `readExif` returns `{taken: '2020:07:20 21:54:13', offset: '-07:00', focal35: 24}` and has no other keys.
    - The same bytes big-endian (`MM`) give the same result.
    - A PNG header gives all `null`.
    - `takenAt({taken: '2020:07:20 21:54:13', offset: null}, 'America/Los_Angeles')` is `2020-07-21T04:54:13Z`.
    - With `offset: '-07:00'` and zone `'Asia/Tokyo'`, it still gives `2020-07-21T04:54:13Z`.
    - `takenAt({taken: null})` is `null`.
    - `widthHint(26)` is `{lower: 34, upper: 91}`, `widthHint(18)` is `{lower: 45, upper: 117}`, `widthHint(null)` is `null`.
  - `shrink.test.js`:
    - `fitSize(4032, 3024)` is `{width: 2000, height: 1500, scale: 2000/4032}`.
    - Portrait `fitSize(3024, 4032)` is `{width: 1500, height: 2000, …}`.
    - `fitSize(800, 600)` keeps 800×600 with scale 1.

- [ ] **Step 2: Run `npx vitest run src/sky/photo`. Expect FAIL.**
- [ ] **Step 3: Implement both files.** `readExif` walks segments with a `DataView` and checks bounds before every read.
- [ ] **Step 4: Run. Expect PASS.**

---

### Task 3: Sample photos and their stored answers

**Files:**
- Create: `scripts/build-photo-samples.mjs`, `src/sky/photo/samples.json` (generated), `public/photo-samples/{orion-dune,jupiter-queen-valley,pleiades-rahn}.jpg` and `-small.jpg`
- Modify: `package.json` (add script `"photo-samples": "node scripts/build-photo-samples.mjs"`)
- Test: `src/sky/photo/samples.test.js`

**Interfaces:**
- Consumes: `answerOf` from Task 1.
- Produces `src/sky/photo/samples.json`, an array in this order:

  | `id` | `file` | `title` | observer (lat, lon) | capture time zone |
  |---|---|---|---|---|
  | `orion` | `orion-dune` | `Orion over a dune` | 37.73, −105.51 | `America/Denver` |
  | `jupiter` | `jupiter-queen-valley` | `Jupiter and the Milky Way` | 33.95, −116.16 | `America/Los_Angeles` |
  | `pleiades` | `pleiades-rahn` | `The Pleiades up close` | 32.84, −83.63 | `America/New_York` |

  - Each entry is `{id, file, title, credit: {author, license, page}, taken: ISO UTC string, observer: {latitude, longitude}, answer: {wcs, annotations, calibration}}`.
  - The observer places are public locations from the photo titles, kept for the Moon's parallax.
  - `taken` comes from `sources.json`'s local time in the zone above.

- [ ] **Step 1: Write failing test** `samples.test.js`:
  - The ids are `['orion', 'jupiter', 'pleiades']`.
  - `wcs.width` is 2000 for all; heights are 1261, 1333 and 1362.
  - Jupiter's `taken` is `'2020-07-21T04:54:13.000Z'`, Orion's is `'2022-03-19T05:14:00.000Z'`, the Pleiades' is `'2019-10-01T01:52:00.000Z'`.
  - Every annotation is inside its frame.
  - The Pleiades `calibration.pixscale` is within 0.01 of `4.953`.

- [ ] **Step 2: Write the script.**
  - It reads `data/raw/photo-samples/sources.json`, `solved/<file>.json` and `solved/<file>.wcs.fits`, calls `answerOf(bytes, json.annotations, json.info.calibration)`, and writes the JSON with 1-space indent.
  - It prints one line per sample and never touches `.env.local`.
- [ ] **Step 3: Run `npm run photo-samples`. Expect three "wrote" lines.**
- [ ] **Step 4: Make the web copies** (macOS `sips`, already on this Mac):
  ```bash
  mkdir -p public/photo-samples
  for f in orion-dune jupiter-queen-valley pleiades-rahn; do
    sips -s formatOptions 72 data/raw/photo-samples/small/$f.jpg --out public/photo-samples/$f.jpg
    sips -Z 640 -s formatOptions 72 data/raw/photo-samples/small/$f.jpg --out public/photo-samples/$f-small.jpg
  done
  ```
  - Expected: each large copy stays 2000px wide (same pixels the WCS was solved on) and is under ~700 KB. Check with `ls -la public/photo-samples`.
- [ ] **Step 5: Run `npx vitest run src/sky/photo/samples.test.js`. Expect PASS.**

---

### Task 4: What's in the photo

**Files:**
- Create: `src/sky/photo/brightSpot.js`, `src/sky/photo/contents.js`
- Test: `src/sky/photo/brightSpot.test.js`, `src/sky/photo/contents.test.js`

**Interfaces:**
- Consumes: Task 1 (`skyToPixel`, `fieldOf`, `properName`), Task 3 samples (tests only), `SKY_STARS`, `SKY_SHAPES`, `SKY_DEEP` from `src/sky/catalog/sky.js` (RA in **hours**), astronomy-engine.
- Produces (`brightSpot.js`): `brightSpot(image: {data, width, height}, x, y) → boolean`.
  - Luminance is `0.2126R + 0.7152G + 0.0722B`.
  - `peak` = max within 3px of `(x, y)`; `ring` = median of pixels 8–14px away.
  - **True** when `peak ≥ 250` (saturated, covers the Moon and big blown-out stars), or when `peak ≥ 90 && peak − ring ≥ 40`.
  - **False** when the point is outside the image.
- Produces (`contents.js`): `photoContents({wcs, annotations, taken: Date | null, observer, isBright: (x, y) → boolean}) → Contents`.
  - `Contents = {close, shapes, main, host, stars, deep, planets, featured, labels}`
  - `close`: `fieldOf(wcs).width ≤ 10`.
  - `shapes: [{id, name, hint, paths: string[], point, length}]`
    - Constellations (`group === 'constellation'`) that have at least one segment with both ends inside the frame.
    - `paths` are SVG path strings in image pixels, shortened at both ends like the mockup's `trim` (gap `min(14 × wcs.width/1600, length/3)`).
    - `length` is the total inside line length.
    - Sorted by `length`, longest first.
  - `main`: `shapes[0]?.id ?? null`.
  - `host`: `Astronomy.Constellation(center.ra / 15, center.dec).name`.
  - `stars: [{id, name, hint, point, mag}]`
    - Wide photos: `SKY_STARS` with `mag ≤ 3.5` inside the frame and `isBright`.
    - Close-ups: also every `bright` annotation with a `properName` that Starling doesn't have, with hint `'A star with its own name, in your photo.'`.
    - Sorted by `mag`.
  - `deep: [{id, name, hint, point}]`
    - `SKY_DEEP` inside the frame: `mag ≤ 6` when wide, any magnitude when close.
    - Close-ups add `ngc`/`ic` annotations not matching an `SKY_DEEP.desig`, with hint `'A faint cloud or galaxy that telescopes show.'`.
    - Sorted by `mag`, brightest first; annotation-only objects (no magnitude) go last.
  - `planets: [{id, name, hint, point, mag}]`
    - Mercury–Saturn and the Moon at `taken`, using `Astronomy.Equator(body, taken, new Observer(observer.latitude, observer.longitude, 0), false, true)`.
    - Kept only when inside the frame and `isBright`.
    - Empty when `taken` is `null`.
    - Hints are the mockup's `PLANET_LINES`, plus Moon: `'Our Moon. Its bright glow hides faint stars nearby.'`.
  - `featured`: the brightest planet's id, else `main`, else `deep[0].id`, else `null`.
  - `labels: [{id, kind: 'con'|'star'|'planet'|'deep', text, point, rank}]`
    - Ranks follow the mockup's `resultOf`: planet `mag/10 − 1`, deep `0.5` when close else `3`, con `1 + rank/10`, star `2 + mag/10`.
    - A constellation's label point is its catalog center if inside, else the mean of its inside line points, 30px up.

- [ ] **Step 1: Write failing tests.**
  - **`brightSpot.test.js`** (synthetic 100×100 RGBA images):
    - Dark field (20) with a 3×3 patch of 200 at (50,50) → `true` at (50,50), and `true` at (52,51).
    - Uniform 120 (land) → `false`.
    - Dark field with a saturated disk of radius 40 → `true` at its center.
    - `(−5, 50)` → `false`.
  - **`contents.test.js`** (samples from `samples.json`; `taken` is `new Date(sample.taken)`; `isBright` is always true unless stated):
    - **Orion:**
      - `main === 'Orion'`, and the shapes include Taurus and Lepus.
      - The stars include Betelgeuse within 1px of `(769.57, 166.41)` and Rigel.
      - `deep` ids include `M42` and `M45`.
      - `close === false`.
    - **Orion, with `isBright` false within 10px of Betelgeuse:** the stars don't include Betelgeuse.
    - **Jupiter:**
      - `main === 'Sagittarius'`.
      - `planets[0].id === 'Jupiter'`, with `point` within 2px of `(1065.9, 599.5)`.
      - `featured === 'Jupiter'`.
      - `planets` has no Mars.
    - **Jupiter, with `isBright` false within 10px of `(902.3, 662.9)`:** no Saturn.
    - **Jupiter, with `taken: null`:** `planets` is empty and `featured === 'Sagittarius'`.
    - **Pleiades:**
      - `close === true`, `host === 'Taurus'`, `shapes` empty.
      - `featured === 'M45'`.
      - The star names include `Electra`, `Merope`, `Alcyone`.

- [ ] **Step 2: Run `npx vitest run src/sky/photo`. Expect FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run. Expect PASS.**

---

### Task 5: The helper (dev server only)

**Files:**
- Create: `server/astrometry.js`, `server/photoHelper.js`
- Modify: `vite.config.js`
- Test: `server/astrometry.test.js`, `server/photoHelper.test.js`

**Interfaces:**
- Consumes: `answerOf` (Task 1).
- Produces (`astrometry.js`): `createAstrometry({key, fetch, now = Date.now}) → {send(bytes, hint) → Promise<ticket>, check(ticket) → Promise<Status>}`.
  - **Login:** `POST https://nova.astrometry.net/api/login` with form field `request-json={"apikey": key}`. The session is cached, and the helper logs in again once when a reply says the session is bad.
  - **`send`:**
    - `POST /api/upload` with `FormData`: `request-json` = `{session, publicly_visible: 'n', allow_commercial_use: 'n', allow_modifications: 'n'}`, plus `scale_units: 'degwidth', scale_type: 'ul', scale_lower, scale_upper` when a hint is given.
    - The file is `new Blob([bytes], {type: 'image/jpeg'})` named `photo.jpg`.
    - Ticket = `String(subid)`. It remembers `sent = now()` in a `Map`.
  - **`check`:** `GET /api/submissions/{subid}`, then `GET /api/jobs/{job}`.
    - `Status` is one of:
      - `{step: 'waiting'}`: no job id yet
      - `{step: 'matching'}`: job `solving`
      - `{step: 'done', answer}`: job `success`. The helper fetches `https://nova.astrometry.net/wcs_file/{job}` (as bytes), `/api/jobs/{job}/annotations/` and `/api/jobs/{job}/calibration/`, then calls `answerOf`.
      - `{step: 'failed', reason: 'nomatch' | 'timeout'}`: job `failure`, or more than 10 minutes after `sent`
    - Every GET sends `Referer: https://nova.astrometry.net/api/login`. An unknown ticket throws `Error('unknown')`.
- Produces (`photoHelper.js`): `photoHelper({key}) → VitePlugin` with `apply: 'serve'`. In `configureServer` it adds middleware for `${server.config.base}photo-helper/`:
  - **`POST …/send?lower=&upper=`** reads the raw `image/jpeg` body.
    - `413 {reason: 'big'}` when the body is over 6 MB.
    - `503 {reason: 'nokey'}` when `key` is empty.
    - `502 {reason: 'busy'}` on any astrometry.net error.
    - Otherwise `200 {ticket}`.
  - **`GET …/check?ticket=`** returns `200 Status`, `404 {reason: 'unknown'}`, or `502 {reason: 'busy'}`.
  - It never logs bodies or the key, and keeps no photo bytes after `send` returns.
- **`vite.config.js`** becomes `defineConfig(({ mode }) => ({ base: '/starling/', plugins: [react(), photoHelper({ key: loadEnv(mode, process.cwd(), '').ASTROMETRY_KEY ?? '' })] }))`.

- [ ] **Step 1: Write failing tests.**
  - **`astrometry.test.js`** uses a fake `fetch` that records calls and replies from a script:
    - `send` logs in once for two sends.
    - The upload's `request-json` has the three `'n'` fields and `scale_lower: 34, scale_upper: 91` for hint `{lower: 34, upper: 91}`, and no scale fields for `null`.
    - A `{status: 'error', errormessage: 'no session'}` reply leads to exactly one re-login.
    - `check` gives `waiting` for `{jobs: []}` and for `{jobs: [null]}`, and `matching` for job status `solving`.
    - For `success`, it gives `done`, with `answer.wcs.width === 2000`; the fake serves the fixture from Task 1 as the wcs file. Every GET carried the Referer header.
    - `failure` → `{step: 'failed', reason: 'nomatch'}`.
    - With `now` 601 s after send → `timeout`.
    - An unknown ticket rejects with `'unknown'`.
  - **`photoHelper.test.js`** calls the middleware with fake `req`/`res` objects and an injected astrometry stub (export `handler(astrometry, key)` for this):
    - A 7 MB body → 413 `big`.
    - Empty key → 503 `nokey`.
    - Stub throws → 502 `busy`.
    - Happy path → 200 `{ticket: '123'}`.
    - The check route passes through the stub's `Status`.

- [ ] **Step 2: Run `npx vitest run server`. Expect FAIL.**
- [ ] **Step 3: Implement both files and edit `vite.config.js`** (re-read it first).
- [ ] **Step 4: Run `npx vitest run server`. Expect PASS.**
- [ ] **Step 5: Check that the key never reaches the build.**
  - Run: `npm run build && grep -rl "ASTROMETRY\|photo-helper/send" dist | head`
  - Expected: `photo-helper/send` may appear (the page's own fetch URL), and `ASTROMETRY` never does.

---

### Task 6: Page flow and words

**Files:**
- Create: `src/sky/photo/flow.js`, `src/sky/photo/words.js`, `src/sky/photo/labels.js`, `src/components/photo/usePhotoFinder.js`
- Test: `src/sky/photo/flow.test.js`, `src/sky/photo/words.test.js`, `src/sky/photo/labels.test.js`

**Interfaces:**
- **`flow.js`** produces `START` and `photoReducer(state, action) → state`.
  - `state = {screen: 'start'|'ask'|'wait'|'result'|'fail', photo, sample, step: 0|1|2, ticket, answer, reason}`.
  - Actions:
    - `{type: 'choose', photo}` → `ask`
    - `cancel` → `start` (photo cleared)
    - `send` → `wait`, step 0
    - `{type: 'ticket', ticket}` → step 1
    - `{type: 'progress', step}`
    - `{type: 'done', answer}` → `result`
    - `{type: 'fail', reason}` → `fail`
    - `stop` → `start`
    - `again` → `start`
    - `{type: 'sample', sample}` → `result` with `answer = sample.answer`
  - `ticket`, `progress` and `done` are ignored unless `screen === 'wait'` and the ticket matches. This is what makes Stop and leaving safe.
- **`words.js`** produces:
  - `listWords(names)`, `fieldWords(degrees)`: from the mockup.
  - `summary(contents, wcs) → string`:
    - Wide: `` `about ${Math.round(width / 5) * 5}° wide` ``.
    - Close: `` `just ${width.toFixed(1)}° wide, about ${moonWords} full Moons across` ``, where `moonWords` = number word for `Math.round(width / 0.52)` (one–ten, then digits).
    - Around: `main`, else `` `the ${deep[0].name}` `` (catalog names like `Pleiades` and `Orion Nebula` read well after "the"), else `host`.
  - `hours(value)`: from the mockup, used by the Advanced block.
  - `altText(contents) → string`.
  - `FAIL_WORDS: {nomatch, timeout, busy, offline, notphoto, nokey, big}`. Exact text:

    | Reason | Text |
    |---|---|
    | `busy` | `astrometry.net isn’t answering right now. Try again in a little while.` |
    | `offline` | `You seem to be offline. Connect and try again.` |
    | `notphoto` | `This browser can’t open that file. Try a JPEG or PNG, or save the photo as a JPEG first.` |
    | `big` | Same as `notphoto`. |
    | `nokey` | `Starling’s photo helper needs an astrometry.net key. Add it to .env.local, then restart npm run dev.` |
    | `nomatch`, `timeout` | Use the spec's "We couldn’t match the stars in this one" card. |
- **`labels.js`** produces `fitLabels(labels, shownWidth, imageWidth, imageHeight) → Map<id, {left, top, size}>`. It is the mockup's function, with plain labels only (no `pills`), in percent of the photo box.
- **`usePhotoFinder.js`** produces `usePhotoFinder() → {state, choose(file), send(), cancel(), stop(), again(), openSample(id)}`.
  - **`choose`** reads EXIF from `file.arrayBuffer()`, runs `shrinkPhoto`, and keeps `{url: URL.createObjectURL(file), bitmap, blob, width, height, scale, exif}`.
  - **`send`** POSTs the blob to `${import.meta.env.BASE_URL}photo-helper/send` with the `widthHint`. It then checks every 5 s and maps the HTTP reasons to `fail`. A `TypeError` from `fetch` → `offline`.
  - **On `done`,** it sets `document.title = 'Found your stars! | Starling'` and restores the old title on `again`/unmount.
  - **On unmount,** it clears the timer and revokes the object URL.

- [ ] **Step 1: Write failing tests.**
  - **`flow.test.js`:**
    - The full happy path.
    - After `stop`, a late `{type: 'done'}` leaves `screen === 'start'`.
    - A `ticket` action with a different ticket is ignored.
    - `cancel` clears `photo`.
  - **`words.test.js`:**
    - `summary` for the Orion sample's contents is `'Your photo shows a patch of sky about 65° wide, around Orion.'`.
    - Jupiter's is `'…about 70° wide, around Sagittarius.'`.
    - The Pleiades' is `'Your photo shows a patch of sky just 2.8° wide, about five full Moons across, around the Pleiades.'`.
    - `listWords(['Orion', 'Taurus', 'Lepus'])` is `'Orion, Taurus and Lepus'`.
    - `fieldWords(2.8)` is `'168′'`.
  - **`labels.test.js`:**
    - Two labels at the same point: both kept, the second moved to another side.
    - A label at the photo's right edge is flipped to the left.
    - Constellation labels are centered.

- [ ] **Step 2: Run. Expect FAIL.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run. Expect PASS.**

---

### Task 7: Result view (works with the samples alone)

**Files:**
- Create: `src/components/photo/PhotoResult.jsx`, `src/components/photo/PhotoDrawing.jsx`, `src/components/photo/InPhoto.jsx`, `src/components/photo/photoGlyphs.jsx`, `src/components/photo/savePicture.js`, `src/components/photo/Photo.css`
- Test: `src/components/photo/PhotoResult.test.jsx`

**Interfaces:**
- Consumes: Tasks 4 and 6.
- Produces `<PhotoResult answer={…} photoUrl taken observer timeZone advanced onAgain />`.
  - The drawing is an `<img>` with an SVG over it (`viewBox="0 0 {wcs.width} {wcs.height}"`). Label spots come from `fitLabels` and are re-fit on resize with a `ResizeObserver`.
  - `isBright` reads the photo once: draw the `<img>` (or bitmap) onto a canvas of `wcs.width × wcs.height`, then `getImageData`.
  - Until the photo has loaded, show lines only, no star or planet labels.
- **`savePicture({photo, scale, contents, kept}) → Promise<'shared' | 'downloaded'>`**
  - Draws the full-size original with lines and labels in the mockup's fixed colors (`#55bcab` lines and constellation names, `#b4b6dc` stars, `#eef0fb` planets, `#8f86d6` sky treasures), scaled by `1 / scale`.
  - Label font sizes: constellation 1.5%, star 1.3%, planet 1.6% of the picture width.
  - Puts `✦ Starling` in the bottom-right corner at 1.7%.
  - Uses `navigator.share({files: [file]})` when `navigator.canShare?.({files})`, else downloads `starling-photo.jpg`.
- **Markup and CSS** follow the mockup's Result frame, round 2:
  - The photo comes first and fits the screen height.
  - A `Lines` switch (`aria-pressed`).
  - The summary line.
  - **"In your photo":** one featured card, plus chip groups in the order Planets, Constellations, Named stars (8 brightest), Sky treasures. Chips are buttons ≥ 44px tall. Tapping a chip or a label lights it up and fills the card.
  - The date field `When did you take it? Add the date to see planets` (a `datetime-local` input) when `taken` is null.
  - Yellow `Save picture` and quiet `Try another photo`.
  - The Advanced block (center RA/Dec as `hours()`/degrees, field width via `fieldWords`, rotation from `calibration.orientation`, pixel scale from `calibration.pixscale` in ″/px) when `advanced`.
  - The credit line `Star positions found by astrometry.net.`

- [ ] **Step 1: Write failing tests** (`renderToStaticMarkup`, Orion sample, `taken` set, `advanced` false):
  - The markup contains `Your photo shows a patch of sky about 65° wide, around Orion.`
  - The group headings appear in order Constellations, Named stars, Sky treasures (no Planets heading for Orion).
  - `aria-pressed="true"` is on the Lines switch.
  - The `img` alt is from `altText`.
  - It contains `Star positions found by astrometry.net.`
  - It does not contain `Pixel scale`.
  - With `advanced` true, it contains `Pixel scale`.
  - With `taken` null, it contains `When did you take it?`
  - Jupiter's markup puts the Planets heading first, and the featured card starts on Jupiter.
- [ ] **Step 2: Run. Expect FAIL.**
- [ ] **Step 3: Implement**, moving the mockup's CSS for `.ph-shot`, `.ph-feature`, `.ph-chips` and labels into `Photo.css`. On screen, the colors are theme tokens.
- [ ] **Step 4: Run. Expect PASS.**

---

### Task 8: Start, Ask, Wait and Fail, the page and the route

**Files:**
- Create: `src/components/photo/PhotoStart.jsx`, `PhotoAsk.jsx`, `PhotoWait.jsx`, `PhotoFail.jsx`, `src/pages/PhotoFinder.jsx`
- Modify: `src/App.jsx` (lazy route `tools/photo`), `src/pages/Credits.jsx`
- Test: `src/components/photo/PhotoScreens.test.jsx`, `src/pages/PhotoFinder.test.jsx`

**Interfaces:**
- Consumes: Tasks 3, 6 and 7, plus `usePlace()` (`place.timeZone`, `place.latitude`, `place.longitude` as the observer for the visitor's own photos) and `useSettings().mode`.
- **`<PhotoStart helper onChoose onSample />`**
  - `helper` is `import.meta.env.DEV`. When false, there is no file input, and the upload card says `Sharing your own photo works when Starling runs on a computer with its photo helper.`
  - When true, a real `<input type="file" accept="image/*">` sits behind the yellow label.
  - `or drop it here` shows only under `(hover: hover) and (pointer: fine)`. Paste is handled on `window` while Start is shown.
  - Sample cards use the `-small.jpg` copies.
- **`<PhotoAsk photo onSend onCancel />`, `<PhotoWait photo step onStop />` and `<PhotoFail reason onAgain />`** use the mockup's frames and wording.
  - Wait steps are `✓ / ● / ○` plus words.
  - A polite live region changes only when `step` changes.
  - The elapsed timer is not announced.
- **The page** renders `ToolTitle` "Photo star finder", the line `Share a night photo and we’ll name what’s in it!`, then the screen for `state.screen`. Focus moves to each screen's heading (`tabIndex="-1"`).
- **Credits:** a new source `astrometry.net`, used for "Finds the stars in your photos for the Photo star finder", with credits:
  - `Run by the Canadian Astronomy Data Centre, NRC Canada` → `https://nova.astrometry.net`
  - `Orion over a dune: Great Sand Dunes National Park and Preserve, public domain`
  - `Jupiter and the Milky Way: Joshua Tree National Park, public domain`
  - `The Pleiades: Stephen Rahn, CC0`
  - Each photo credit links to its Commons page from `samples.json`.

- [ ] **Step 1: Write failing tests.**
  - `PhotoStart` with `helper={false}` has no `type="file"` and contains the helper sentence.
  - With `helper` it has `accept="image/*"`.
  - It shows three sample buttons.
  - `PhotoAsk` contains `Find the stars` and `Not now`.
  - `PhotoWait` at step 1 contains `✓`, `●` and `Waiting in line`.
  - `PhotoFail` with `busy` contains the `busy` sentence.
  - `PhotoFinder` renders (in `MemoryRouter` with place and settings contexts, like `Almanac.test.jsx`) with `Photo star finder` and `Back to Sky tools`.
- [ ] **Step 2: Run. Expect FAIL.**
- [ ] **Step 3: Implement**, then re-read and edit `App.jsx` and `Credits.jsx`.
- [ ] **Step 4: Run `npx vitest run` (whole suite) and `npm run lint`. Expect PASS and no new lint errors.**

---

### Task 9: Tile picture, ready tile and browser checks

**Files:**
- Create: `mockups/tool-photo-tiles.html` (+ `.jsx`), `src/components/tools/PhotoScene.jsx`
- Modify: `src/components/tools/toolList.js`, `src/components/tools/toolList.test.js`

- [ ] **Step 1: Draw two or three tile picture options** in Starling's flat tile style (no photos; e.g. a photo frame with a traced constellation, a phone with a framed starry shot), beside the real neighboring tiles. Then **stop and ask the user to pick.**
- [ ] **Step 2: Build the picked option** as `PhotoScene.jsx`. Set `ready: true, Scene: PhotoScene` for `photo` in `toolList.js` (re-read the file first), and update `toolList.test.js`'s ready list.
- [ ] **Step 3: Check the samples in the browser** at `/starling/tools/photo` (headless Chrome capture if the preview tool is out of servers):
  - **Orion:** lines on Orion, Taurus and Lepus. Betelgeuse, Rigel and the belt are labeled. Nihal and Zaurak on the dune are **not** labeled.
  - **Jupiter:** Jupiter is labeled on the bright dot between Ascella and Prima Giedi. Saturn is hidden behind the tree.
  - **Pleiades:** the sisters are labeled and the card shows the Pleiades.
  - **All:** red light, Pause animations, 200% zoom, a 375px phone width, and keyboard-only (Tab to a chip, Enter lights it up).
- [ ] **Step 4: Save picture** downloads a full-size JPEG with lines, names and the mark in normal colors, even while red light is on.
- [ ] **Step 5: Ask the user before uploading**, then test one real photo end to end (a portrait phone photo if they have one). Expect the Ask note, then the three steps advancing, a result, and the tab title `Found your stars! | Starling`. Also test **Stop looking** mid-wait, and that an empty key shows the `nokey` sentence.
- [ ] **Step 6: Run `npx vitest run` and `npm run lint` one last time. Expect PASS.**
