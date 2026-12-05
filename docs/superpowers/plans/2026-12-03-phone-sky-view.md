# Phone Sky View (Following mode) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add **Following** to the Star dome. On a phone, the dome follows the phone's compass and tilt, so pointing at a bright dot names it ("that bright dot is Jupiter"). The Phone sky view tile opens `/tools/phone`, which is the dome with a friendly Start step and Following on. Tapping the teal "Following" pill brings back the full dome at the same spot.

**Architecture:** Pure, tested modules go in `src/sky/dome/`:
- the camera roll
- phone angles → view
- smoothing
- compass trust
- magnetic declination
- the hero label
- the Find guide
- the "In view now" groups

Browser glue goes in small functions that take `window`/`navigator` as arguments, so node tests can pass fakes:
- motion permission and listening
- Wake Lock

New React pieces go in `src/components/dome/`. `src/pages/StarDome.jsx` gains a `phone` prop and a `following` state. While following, the view comes from the phone and `DomeControls` uses `layout="following"`. Nothing new is drawn on the canvas; the ring, hero plate, guide and arrow are HTML floating over it.

**Tech Stack:** React 19, React Router v8, astronomy-engine, Vitest (node environment, `renderToStaticMarkup`), plain CSS, canvas 2D (the dome's painter, unchanged). Browser APIs: `DeviceOrientationEvent` (with `requestPermission` on iPhone), `deviceorientationabsolute`, `screen.orientation`, Screen Wake Lock. No new packages.

**Spec:** `docs/superpowers/specs/2026-11-26-phone-tool-design.md` (read it with this plan; "Decided with the user" holds the mix). Also:
- **Mockup:** `mockups/tool-phone.html` section 9 (`mockups/tool-phone-view.html?state=mix` and `?state=mix-off`) for the following layout, and sections 1–7 for the Start step, hero, Find, compass sheet, list, desktop note and red light. The code is in `mockups/tool-phone-view.jsx`.
- **Start from the mockup:** move `guideWords`, `arrowSpot`, `heroRank`/`findHero`, `StartScreen`, `CompassSheet`, `InViewList` and the guide/hero markup into the files below. Adapt them to the dome's item shapes (`item.kind`, `item.object.kind`, `item.mag`) rather than rewriting them.
- **The built dome this plan extends:** `docs/superpowers/plans/2026-11-30-star-dome.md` and `src/sky/dome/`, `src/components/dome/`, `src/pages/StarDome.jsx`.

## Global Constraints

- **Code style:** uppercase section headers (`// AIM`, `/* RING */`, `{/* FOLLOWING */}`), several blank lines between sections, no other comments, and only the classes that are needed.
- **Don't commit.** The user reviews each task and commits it themselves. Where a step says "Commit", stop and tell the user the task is ready.
- **Shared folder:** other sessions use this folder too. Touch only the files listed in each task. Re-read `src/App.jsx`, `src/fullScreen.js`, `src/components/tools/toolList.js`, `src/pages/Credits.jsx` and `src/pages/StarDome.jsx` right before editing them.
- **Tests:** run only this tool's tests (`npx vitest run src/sky/dome src/components/dome src/pages/StarDome src/fullScreen.test.js src/components/tools`), because other sessions' unfinished work may break the full suite.
- **No new packages** without the user's yes in chat. **No downloads** without asking first: say the file name, source and size.
- **Colors only from theme tokens.** Red light is `:root[data-light="red"]`. The teal Following pill uses `--teal` on `--ink`. The Find arrow is `--beak` with an `--ink` stroke. The ring is `--mist` at 60%. The "There it is!" glow is `--beak`.
- **Motion is instant** when `prefers-reduced-motion: reduce` matches or `document.documentElement.classList.contains('still')` (`motionOff()` in StarDome). The sky still follows the phone; only the arrow pulse, the found glow and sheet slides stop.
- **Hobbyist words** (fists, compass words) unless `useSettings().mode === 'advanced'`. Advanced adds degrees in brackets to the guide line, e.g. "Turn left a little (5°)".
- **Exact copy** (sentence case, curly apostrophes):
  - Follow pill: "Following" while on, "Follow" while off. Its `aria-label` is always "Follow my phone", with `aria-pressed` set to true or false.
  - Start: the heading "Hold up your phone and see what you’re looking at!"; the line "Starling uses your phone’s motion to know where it’s pointing. It all stays on your phone."; the place line "Near {place name} · Change"; with a sample place, a pill "Set your location first" instead, and Start disabled; the button "Start"; the link "Look around by dragging instead".
  - Refused: "No problem! You can drag to look around. To use your phone’s motion later, see how." ("see how" is a button that opens the steps).
  - Compass badge: "✓ Compass" (aria "Compass is steady. Tap for help"), "Compass shaky" (aria "Compass shaky. Tap for help").
  - Compass sheet: titled "Compass help", subtitle "Phone compasses get confused sometimes". Tips: "Step away from cars, railings and metal." and "Wave your phone in a slow figure 8 a few times." Then the heading "Line it up", the line "Can you see something bright in the real sky? Tap it on the screen, then point your phone right at the real one.", and the button "Line it up". Then two switches, "Stop following my phone" and "Red light".
  - Line it up plates: "Tap something bright you can see in the real sky." then "Point your phone right at the real {name}, then tap Lined up." with a yellow "Lined up" button. Afterward the note "Lined up ✓" with an "Undo" button.
  - Find guide: "Finding {name}" over the guide words; "There it is! {name}" over the object's hint; the close button's aria "Stop finding".
  - List: titled "In view now", subtitle "Pointing {wideCompass}, {fists}", groups "Planets and the Moon", "Constellations", "Named stars", "Sky treasures".
  - Daytime while following: "It’s daytime. Here’s where everything is behind the sunlight."
  - Sun hero: title "The Sun", line "Never look at it directly."
  - Desktop note: "This one’s made for your phone." then "Open this page there to point it at the sky. Here, drag to look around." Under the QR, the address as text: "stephwi777.github.io/starling/tools/phone".
  - Canvas label while following: "Sky view pointing {wideCompass}, {fists}. Open In view now to read what’s there."
  - Card button while following: "Find it" instead of "Center it".
- **No "Now" line** in the time pill (already true in the dome). The time pill is hidden while following, because following is always right now.
- **Targets** are at least 44px. Focus outlines are `3px solid var(--beak)`, offset 2px. Sheets reuse `DomePanel` (a non-modal `<dialog>` with ✕ and Escape).
- **Field of view while following:** 38° across the screen's width (tuned in the mockup). Pinch and wheel still zoom (12°–90°). A one-finger drag does nothing while following.
- **Claude's calls kept from the mockups** (the user can change them):
  - While following, daytime uses the dome's daytime drawing (stars hidden) rather than the spec's "faint stars drawn very faintly".
  - Tapping a list or Find row while following starts Find for it instead of opening the card.

## Review Focus

- **Pointing straight up or straight down:** the compass direction means nothing there, so the view must not spin or return NaN. Roll carries the turn and the az stays put. Pinned in Task 2 ("looking straight up keeps a finite az").
- **Turning past north (359° → 1°):** the smoothing must not swing the long way round through south. Pinned in Task 2 (smoothing works on vectors).
- **Landscape and upside-down screens:** with `screen.orientation.angle` 90 or 270 the horizon must stay level and left/right must not flip. Pinned in Task 2.
- **A browser that has `DeviceOrientationEvent` but never sends real readings** (desktop Chrome sends one event full of nulls; some tablets send none): the page must fall back to drag mode with the desktop note, not sit frozen. Pinned in Task 7 ("no readings in time means no sensor").
- **The hero flickering between two objects at the ring's edge:** the hero must hold for a moment, and the live region must speak only after about a second. Pinned in Task 5 (hold) and Task 10 (the announcement wait).

---

### Task 1: Camera roll

**Files:**
- Modify: `src/sky/dome/view.js` (`camera`)
- Test: `src/sky/dome/view.test.js`

**Interfaces:**
- Produces: `camera(view: { az, alt, fov, roll? }, width, height)`. `roll` is in degrees (default 0). The unrolled `right0`/`up0` are as today. Then `up = up0·cos ρ − right0·sin ρ` and `right = right0·cos ρ + up0·sin ρ`, so a positive roll turns the drawing clockwise on screen. Everything else (`project`, `unproject`, `turn`, `zoom`) is unchanged and simply uses the rolled axes.

- [ ] **Step 1: Write the failing tests**

```js
test('roll 0 keeps the old camera', () => {
  expect(camera({ az: 40, alt: 30, fov: 60, roll: 0 }, 400, 800)).toEqual(camera({ az: 40, alt: 30, fov: 60 }, 400, 800))
})

test('a 90° roll moves a point above the center to the right of it', () => {
  const cam = camera({ az: 0, alt: 0, fov: 60, roll: 90 }, 400, 800)
  const [x, y] = project(cam, direction(0, 10))
  expect(x).toBeGreaterThan(200)
  expect(y).toBeCloseTo(400, 6)
})

test('unproject still undoes project with roll', () => {
  const cam = camera({ az: 200, alt: 50, fov: 45, roll: -33 }, 390, 844)
  const v = direction(210, 55)
  const [x, y] = project(cam, v)
  unproject(cam, x, y).forEach((n, i) => expect(n).toBeCloseTo(v[i], 9))
})
```

- [ ] **Step 2: Run and see them fail:** `npx vitest run src/sky/dome/view.test.js`. Expected: the 90° roll test FAILS (x stays 200).
- [ ] **Step 3: Add the roll to `camera` in `src/sky/dome/view.js`.**
- [ ] **Step 4: Run all dome tests:** `npx vitest run src/sky/dome src/components/dome`. Expected: PASS (nothing else changes, since every existing view has no roll).
- [ ] **Step 5: Commit** (the user).

---

### Task 2: Phone angles to a view

**Files:**
- Create: `src/sky/dome/phoneAim.js`, `src/sky/dome/phoneAim.test.js`

**Interfaces:**
- Consumes: `direction`, `altAzOf`, `camera` from `view.js` (Task 1).
- Produces:
  - `readingOf(event) -> { alpha, beta, gamma, heading, accuracy } | null`. `heading` is the compass heading in degrees: `event.webkitCompassHeading` when it's a number (iPhone), else `(360 − alpha) % 360` when `event.absolute` or the event type is `deviceorientationabsolute`, else null. `accuracy` is `event.webkitCompassAccuracy` or null. Returns null if `beta` or `gamma` is null, or if no heading can be found.
  - `aimVectors(reading, screenAngle, declination = 0) -> { forward: [n,e,u], up: [n,e,u] }`
  - `viewFromAim(aim, fov) -> { az, alt, roll, fov }`
  - `smoothAim(previous | null, next, amount) -> aim`: lerp both vectors by `amount` (0–1), normalize, and re-orthogonalize `up` against `forward`. A null `previous` returns `next`.
  - `screenAngle(win) -> 0 | 90 | 180 | 270` from `win.screen?.orientation?.angle ?? win.orientation ?? 0`, normalized to 0–359.
  - `SMOOTHING = 0.25` (per animation frame; tuned on the Galaxy in Task 12)

The math is the W3C rotation matrix `R = Rz(α)·Rx(β)·Ry(γ)`, which takes device axes (x right, y top of the phone, z out of the screen) to earth axes (east, north, up). Use `α = 360 − heading − declination` (true heading = magnetic heading + declination, east positive):

```js
const m13 = cG * sA * sB + cA * sG
const m23 = sA * sG - cA * cG * sB
const m33 = cB * cG
const m12 = -cB * sA, m22 = cA * cB, m32 = sB
const m11 = cA * cG - sA * sB * sG, m21 = cG * sA + cA * sB * sG, m31 = -cB * sG
```

- The back of the phone is `−(column 3)`. The screen's up is `R·[sin s, cos s, 0]` for screen angle `s`.
- Convert earth `[east, north, up]` to the dome's `[north, east, up]`.
- `viewFromAim` takes az/alt from `altAzOf(forward)`. Roll is `atan2(−up·right0, up·up0)`, where `right0`/`up0` come from `camera({ az, alt, fov, roll: 0 })`.
- When `forward` is within 0.5° of straight up or down, keep the az from `forward` projected with `up`'s opposite (`−up` gives the az the top of the phone leans toward), so the az stays finite.

- [ ] **Step 1: Write the failing tests**

```js
const upright = { alpha: 0, beta: 90, gamma: 0, heading: 0, accuracy: null }

test('a phone held upright facing north looks north at the horizon, level', () => {
  const view = viewFromAim(aimVectors(upright, 0), 38)
  expect(view.az).toBeCloseTo(0, 6)
  expect(view.alt).toBeCloseTo(0, 6)
  expect(view.roll).toBeCloseTo(0, 6)
})

test('a heading of 90 looks east', () => {
  expect(viewFromAim(aimVectors({ ...upright, heading: 90 }, 0), 38).az).toBeCloseTo(90, 6)
})

test('tilting the top back 30° looks 30° up', () => {
  expect(viewFromAim(aimVectors({ ...upright, beta: 120 }, 0), 38).alt).toBeCloseTo(30, 6)
})

test('a phone lying flat, screen up, looks straight down and keeps a finite az', () => {
  const view = viewFromAim(aimVectors({ ...upright, beta: 0, heading: 120 }, 0), 38)
  expect(view.alt).toBeCloseTo(-90, 6)
  expect(Number.isFinite(view.az)).toBe(true)
  expect(Number.isFinite(view.roll)).toBe(true)
})

test('landscape keeps the horizon level', () => {
  const view = viewFromAim(aimVectors({ alpha: 0, beta: 0, gamma: -90, heading: 0, accuracy: null }, 90), 38)
  expect(view.alt).toBeCloseTo(0, 4)
  expect(Math.abs(view.roll)).toBeLessThan(0.01)
})

test('declination turns the view east by that much', () => {
  expect(viewFromAim(aimVectors(upright, 0, 15), 38).az).toBeCloseTo(15, 6)
})

test('smoothing from 359° to 1° goes through north, not south', () => {
  const from = aimVectors({ ...upright, heading: 359 }, 0)
  const to = aimVectors({ ...upright, heading: 1 }, 0)
  const az = viewFromAim(smoothAim(from, to, 0.5), 38).az
  expect(Math.min(az, 360 - az)).toBeLessThan(1.01)
})

test('readingOf prefers the iPhone compass heading', () => {
  expect(readingOf({ alpha: 10, beta: 80, gamma: 0, webkitCompassHeading: 250, webkitCompassAccuracy: 12 })).toMatchObject({ heading: 250, accuracy: 12 })
  expect(readingOf({ type: 'deviceorientationabsolute', absolute: true, alpha: 90, beta: 80, gamma: 0 }).heading).toBe(270)
  expect(readingOf({ alpha: null, beta: null, gamma: null })).toBe(null)
  expect(readingOf({ absolute: false, alpha: 30, beta: 80, gamma: 0 })).toBe(null)
})
```

- [ ] **Step 2: Run and see them fail:** `npx vitest run src/sky/dome/phoneAim.test.js`. Expected: FAIL, module not found.
- [ ] **Step 3: Write `src/sky/dome/phoneAim.js`** with the exports above.
- [ ] **Step 4: Run again.** Expected: PASS. If the landscape test's sign is wrong, fix the screen-up vector, not the test: the horizon must be level.
- [ ] **Step 5: Commit** (the user).

---

### Task 3: Compass trust

**Files:**
- Create: `src/sky/dome/compassTrust.js`, `src/sky/dome/compassTrust.test.js`

**Interfaces:**
- Produces:
  - `addSample(samples, { t, az, alt }) -> samples`: keeps the last `WINDOW = 1500` ms.
  - `isShaky(samples, accuracy) -> boolean`. It's true when `accuracy` is a number and either below 0 or above `BAD_ACCURACY = 25`. It's also true when the phone is still (alt range under `STILL_ALT = 3`°) but the az spread (circular range) is over `JUMP = 10`°.
  - `steadyBadge(shakyNow, shakyUntil, now) -> { shaky, shakyUntil }`: when `shakyNow`, it gives `{ shaky: true, shakyUntil: now + HOLD }` with `HOLD = 3000` ms; otherwise `shaky` stays true until `shakyUntil`, so the badge doesn't blink.

- [ ] **Step 1: Write the failing tests**

```js
const still = (azs, alt = 20) => azs.reduce((list, az, i) => addSample(list, { t: i * 100, az, alt }), [])

test('a steady phone is not shaky', () => expect(isShaky(still([90, 91, 90, 92]), null)).toBe(false))
test('jumps while the phone is still are shaky', () => expect(isShaky(still([90, 104, 88, 101]), null)).toBe(true))
test('jumps across north count the short way', () => expect(isShaky(still([358, 2, 359, 1]), null)).toBe(false))
test('turning on purpose is not shaky', () => {
  const turning = [0, 1, 2, 3].reduce((list, i) => addSample(list, { t: i * 100, az: 90 + i * 15, alt: 20 + i * 4 }), [])
  expect(isShaky(turning, null)).toBe(false)
})
test('a poor iPhone accuracy is shaky', () => {
  expect(isShaky(still([90, 90]), 40)).toBe(true)
  expect(isShaky(still([90, 90]), -1)).toBe(true)
})
test('old samples drop out', () => expect(addSample(still([1, 2, 3]), { t: 5000, az: 4, alt: 20 })).toHaveLength(1))
test('the badge holds shaky for three seconds', () => {
  expect(steadyBadge(false, 4000, 3500).shaky).toBe(true)
  expect(steadyBadge(false, 4000, 4100).shaky).toBe(false)
})
```

- [ ] **Step 2: Run and see them fail:** `npx vitest run src/sky/dome/compassTrust.test.js`.
- [ ] **Step 3: Write `src/sky/dome/compassTrust.js`.**
- [ ] **Step 4: Run again.** Expected: PASS.
- [ ] **Step 5: Commit** (the user).

---

### Task 4: Magnetic declination (NOAA WMM2025)

**Files:**
- Create: `src/sky/dome/wmm2025.js` (the coefficients as one exported array), `src/sky/dome/declination.js`, `src/sky/dome/declination.test.js`

**Interfaces:**
- Produces: `declination(latitude, longitude, date) -> degrees` (east positive), at height 0 on the WGS84 ellipsoid. It follows NOAA's WMM technical report: geodetic to spherical coordinates, Schmidt semi-normalized Legendre functions to degree 12, secular variation from 2025.0, and `D = atan2(Y, X)`. It's valid 2025–2030. Outside those years, it uses the nearest end year.

- [ ] **Step 1: Ask the user before downloading.** The file is NOAA's `WMM2025COF.zip` (about 10 KB), from `https://www.ncei.noaa.gov/products/world-magnetic-model`. It holds `WMM.COF` and `WMM2025_TestValues.txt`. It's a public domain U.S. government work. Unzip it into the scratchpad, never into `src/`. Copy the 90 coefficient rows into `wmm2025.js` as `[n, m, g, h, gDot, hDot]` arrays.
- [ ] **Step 2: Write the failing tests.** Copy the first three height-0 rows of `WMM2025_TestValues.txt` (date, latitude, longitude, D) into a table test with `toBeCloseTo(D, 2)`. Add two sanity checks:

```js
test('Seattle points east of true north, Maine west', () => {
  expect(declination(47.6, -122.3, new Date('2026-12-01'))).toBeGreaterThan(14)
  expect(declination(44.8, -68.8, new Date('2026-12-01'))).toBeLessThan(-13)
})
```

- [ ] **Step 3: Run and see them fail:** `npx vitest run src/sky/dome/declination.test.js`.
- [ ] **Step 4: Write `declination.js`.**
- [ ] **Step 5: Run again.** Expected: PASS for all of NOAA's rows.
- [ ] **Step 6: Commit** (the user).

---

### Task 5: The hero and "In view now"

**Files:**
- Create: `src/sky/dome/hero.js`, `src/sky/dome/hero.test.js`

**Interfaces:**
- Consumes: draw-list `hits` (`{ x, y, r, item }`, with items shaped as in `skyAt.js`: `kind` `'body' | 'star' | 'faint' | 'shape' | 'deep'`; bodies carry `object.kind` `'sun' | 'moon' | 'planet'` and `mag`); `unproject`, `altAzOf` from `view.js`; `wideCompass`, `fists` from `src/sky/words.js`.
- Produces:
  - `HERO_REACH = 72`, `SHAPE_REACH = 0.42` (a share of the shorter side), `HOLD = 400` ms
  - `heroRank(item) -> number`: Sun −10, Moon 0, planets `1 + mag / 10`, named stars brighter than 1.5 `3 + mag / 10`, constellations 5, anything else `Infinity`
  - `pickHero(hits, width, height) -> item | null`:
    - The Sun counts anywhere on screen.
    - Bodies and stars count within `HERO_REACH` of the center.
    - Uranus and Neptune never count.
    - With no candidates, the constellation nearest the center within `SHAPE_REACH · min(width, height)` is used.
    - Lowest rank wins; ties go to the one nearer the center.
  - `holdHero(current: { item, pending, since } | null, next, now) -> { item, pending, since }`: `item` is the hero shown. A different `next` becomes `pending` with `since = now`, and replaces `item` only once it has stayed the pick for `HOLD` ms. A null `current` shows `next` at once.
  - `heroWords(item, facts) -> { title, line }`: the Sun gives `{ title: 'The Sun', line: 'Never look at it directly.' }`; everything else gives `{ title: facts.title, line: facts.hint }` from `cardFacts`.
  - `inViewGroups(hits, cam) -> { title, rows: { item, name, where }[] }[]`:
    - Items appear once each (by `item.id`). Only these kinds show: bodies except the Sun, stars with names, shapes and deep sky.
    - The groups are "Planets and the Moon", "Constellations", "Named stars" and "Sky treasures", in that order, with empty groups left out.
    - Rows are sorted brightest first (`mag`, missing counts as 3).
    - `where` is "{Wide compass}, {fists}" from `altAzOf(unproject(cam, hit.x, hit.y))`, with "Straight overhead" above 80°.

- [ ] **Step 1: Write the failing tests**

```js
const body = (name, kind, mag, x, y) => ({ x, y, r: 22, item: { kind: 'body', id: name, name, mag, object: { kind } } })
const star = (name, mag, x, y) => ({ x, y, r: 14, item: { kind: 'star', id: name, name, mag, object: {} } })
const shape = (name, x, y) => ({ x, y, r: 26, item: { kind: 'shape', id: name, name, object: { rank: 1 } } })

test('the Moon at the edge never steals the label from Jupiter in the ring', () => {
  expect(pickHero([body('Moon', 'moon', -12, 20, 90), body('Jupiter', 'planet', -2.7, 205, 410)], 390, 844).name).toBe('Jupiter')
})
test('inside the ring the Moon beats a planet, and a planet beats Sirius', () => {
  expect(pickHero([body('Jupiter', 'planet', -2.7, 200, 430), body('Moon', 'moon', -12, 230, 400)], 390, 844).name).toBe('Moon')
  expect(pickHero([star('Sirius', -1.46, 190, 420), body('Mars', 'planet', 0.4, 230, 400)], 390, 844).name).toBe('Mars')
})
test('the Sun anywhere on screen wins', () => {
  expect(pickHero([body('Sun', 'sun', -26, 10, 10), body('Moon', 'moon', -12, 195, 422)], 390, 844).name).toBe('Sun')
})
test('with nothing bright in the ring, the nearest constellation is the hero', () => {
  expect(pickHero([star('Vega', 0.03, 20, 20), shape('Orion', 220, 470), shape('Taurus', 300, 200)], 390, 844).name).toBe('Orion')
})
test('a new hero waits before it shows', () => {
  const jupiter = { id: 'Jupiter' }, moon = { id: 'Moon' }
  const shown = holdHero({ item: jupiter, pending: null, since: 0 }, moon, 1000)
  expect(holdHero(shown, moon, 1200).item).toBe(jupiter)
  expect(holdHero(shown, moon, 1500).item).toBe(moon)
})
test('In view now groups and sorts what is on screen', () => {
  const cam = camera({ az: 90, alt: 25, fov: 38 }, 390, 844)
  const groups = inViewGroups([body('Mars', 'planet', 0.4, 210, 400), body('Jupiter', 'planet', -2.7, 190, 420), shape('Gemini', 100, 300), body('Jupiter', 'planet', -2.7, 190, 420)], cam)
  expect(groups.map(group => group.title)).toEqual(['Planets and the Moon', 'Constellations'])
  expect(groups[0].rows.map(row => row.name)).toEqual(['Jupiter', 'Mars'])
  expect(groups[0].rows[0].where).toMatch(/^East, /)
})
```

- [ ] **Step 2: Run and see them fail:** `npx vitest run src/sky/dome/hero.test.js`.
- [ ] **Step 3: Write `src/sky/dome/hero.js`,** moving `heroRank`/`findHero` from the mockup.
- [ ] **Step 4: Run again.** Expected: PASS.
- [ ] **Step 5: Commit** (the user).

---

### Task 6: The Find guide

**Files:**
- Create: `src/sky/dome/guide.js`, `src/sky/dome/guide.test.js`

**Interfaces:**
- Consumes: `project`, `altAzOf` from `view.js`.
- Produces:
  - `FOUND = 4` (degrees), `EDGE = { side: 30, top: 90, bottom: 110 }`
  - `guideWords(view, v, advanced = false) -> string`: moved from the mockup.
    - Turn first, then tilt, joined by " and ", ending with ".".
    - Under 8° says "a little"; otherwise "about N fist(s)" at 10° a fist.
    - Over 150° says "Turn around".
    - Under 3° drops that part.
    - Advanced adds " (N°)" after each amount.
  - `isFound(view, v) -> boolean`: the angle between `direction(view.az, view.alt)` and `v` is under `FOUND`.
  - `arrowSpot(cam, view, v, width, height) -> { x, y, angle } | null`. It's null when `v` projects inside the screen minus `EDGE`. Otherwise it's the point on the ellipse with radii `(width / 2 − 44, height / 2 − 130)`, pointing the way to turn, with `angle` in degrees for CSS `rotate()`. The angle is the mockup's `atan2(−tilt, turn·cos alt)` plus `view.roll`, so it still points the right way when the phone is tipped sideways.

- [ ] **Step 1: Write the failing tests**

```js
const view = { az: 90, alt: 20, fov: 38, roll: 0 }

test('guide words in fists', () => {
  expect(guideWords(view, direction(70, 40))).toBe('Turn left about 2 fists and tilt up about 2 fists.')
  expect(guideWords(view, direction(95, 20))).toBe('Turn right a little.')
  expect(guideWords(view, direction(280, 20))).toBe('Turn around.')
  expect(guideWords(view, direction(95, 20), true)).toBe('Turn right a little (5°).')
})
test('within 4° it is found', () => {
  expect(isFound(view, direction(92, 22))).toBe(true)
  expect(isFound(view, direction(96, 20))).toBe(false)
})
test('no arrow when the target is on screen, an edge arrow when it is behind', () => {
  const cam = camera(view, 390, 844)
  expect(arrowSpot(cam, view, direction(92, 22), 390, 844)).toBe(null)
  const left = arrowSpot(cam, view, direction(10, 20), 390, 844)
  expect(left.x).toBeLessThan(195)
  expect(Math.abs(Math.abs(left.angle) - 180)).toBeLessThan(1)
})
test('the arrow turns with the phone', () => {
  const tipped = { ...view, roll: 90 }
  const spot = arrowSpot(camera(tipped, 390, 844), tipped, direction(10, 20), 390, 844)
  expect(Math.abs(spot.angle - 270) % 360).toBeLessThan(1)
})
```

- [ ] **Step 2: Run and see them fail:** `npx vitest run src/sky/dome/guide.test.js`.
- [ ] **Step 3: Write `src/sky/dome/guide.js`.**
- [ ] **Step 4: Run again.** Expected: PASS.
- [ ] **Step 5: Commit** (the user).

---

### Task 7: Motion permission, listening and Wake Lock

**Files:**
- Create: `src/components/dome/phoneSensors.js`, `src/components/dome/phoneSensors.test.js`, `src/components/dome/usePhoneAim.js`

**Interfaces:**
- Consumes: `readingOf`, `aimVectors`, `smoothAim`, `viewFromAim`, `screenAngle`, `SMOOTHING` (Task 2); `addSample`, `isShaky`, `steadyBadge` (Task 3); `declination` (Task 4).
- Produces (in `phoneSensors.js`, each taking the browser objects as arguments):
  - `canFollow(win) -> boolean`: `'DeviceOrientationEvent' in win && win.matchMedia('(pointer: coarse)').matches`
  - `askForMotion(win) -> Promise<'granted' | 'denied'>`. If `win.DeviceOrientationEvent.requestPermission` is a function, it calls it and maps anything but `'granted'` to `'denied'`, including a thrown error. Otherwise it gives `'granted'`. **It must be called synchronously inside the tap handler** (no `await` before it).
  - `listenToMotion(win, onReading) -> stop`. It listens to `deviceorientationabsolute` when `'ondeviceorientationabsolute' in win`, otherwise to `deviceorientation`. It passes only non-null `readingOf` results.
  - `NO_SENSOR_WAIT = 1500`; `waitForReading(win, ms) -> Promise<boolean>`: true once a real reading comes, false after `ms`.
  - `keepAwake(nav, doc) -> stop`. It asks `nav.wakeLock?.request('screen')` and asks again when `doc.visibilityState` turns `'visible'`. It quietly does nothing where Wake Lock is missing or refused. `stop` releases the lock and removes the listener.
- Produces (in `usePhoneAim.js`): `usePhoneAim({ on, place, fov, offset }) -> { view, shaky, raw }`.
  - While `on`, it listens, smooths once per animation frame, and returns a view only when it moved over 0.05°.
  - The declination comes from `declination(place.latitude, place.longitude, new Date())`.
  - `offset` (degrees, from Line it up) is added to the heading.
  - `raw` is the latest unsmoothed `{ az, alt }`, used by Line it up.
  - It calls `keepAwake(navigator, document)` while `on`.

- [ ] **Step 1: Write the failing tests** (fake windows, no DOM)

```js
function fakeWindow({ ask, absolute = true, coarse = true } = {}) {
  const listeners = {}
  const win = {
    DeviceOrientationEvent: ask ? { requestPermission: ask } : {},
    matchMedia: () => ({ matches: coarse }),
    addEventListener: (type, fn) => { listeners[type] = fn },
    removeEventListener: type => { delete listeners[type] },
    fire: (type, event) => listeners[type]?.({ type, ...event }),
    listeners,
  }
  if (absolute) win.ondeviceorientationabsolute = null
  return win
}

test('phones with a sensor can follow; mice cannot', () => {
  expect(canFollow(fakeWindow())).toBe(true)
  expect(canFollow(fakeWindow({ coarse: false }))).toBe(false)
})
test('iPhone asks, and a no or an error means denied', async () => {
  expect(await askForMotion(fakeWindow({ ask: async () => 'granted' }))).toBe('granted')
  expect(await askForMotion(fakeWindow({ ask: async () => 'denied' }))).toBe('denied')
  expect(await askForMotion(fakeWindow({ ask: async () => { throw new Error('no gesture') } }))).toBe('denied')
  expect(await askForMotion(fakeWindow())).toBe('granted')
})
test('Android listens to the absolute event and skips empty readings', () => {
  const win = fakeWindow()
  const seen = []
  const stop = listenToMotion(win, reading => seen.push(reading))
  win.fire('deviceorientationabsolute', { absolute: true, alpha: null, beta: null, gamma: null })
  win.fire('deviceorientationabsolute', { absolute: true, alpha: 90, beta: 80, gamma: 0 })
  expect(seen.map(r => r.heading)).toEqual([270])
  stop()
  expect(win.listeners.deviceorientationabsolute).toBeUndefined()
})
test('no readings in time means no sensor', async () => {
  vi.useFakeTimers()
  const result = waitForReading(fakeWindow(), NO_SENSOR_WAIT)
  vi.advanceTimersByTime(NO_SENSOR_WAIT)
  expect(await result).toBe(false)
  vi.useRealTimers()
})
test('Wake Lock asks again when the page comes back, and is fine when missing', async () => {
  const requests = []
  const doc = { visibilityState: 'visible', addEventListener: (t, fn) => { doc.back = fn }, removeEventListener: () => { doc.back = null } }
  const stop = keepAwake({ wakeLock: { request: async () => { requests.push(1); return { release: async () => {} } } } }, doc)
  await Promise.resolve()
  doc.back()
  await Promise.resolve()
  expect(requests).toHaveLength(2)
  stop()
  expect(() => keepAwake({}, doc)()).not.toThrow()
})
```

- [ ] **Step 2: Run and see them fail:** `npx vitest run src/components/dome/phoneSensors.test.js`.
- [ ] **Step 3: Write `phoneSensors.js` and `usePhoneAim.js`.** The hook has no node test, because effects don't run under `renderToStaticMarkup`. Task 12 checks it on the phone.
- [ ] **Step 4: Run again.** Expected: PASS.
- [ ] **Step 5: Commit** (the user).

---

### Task 8: The following layout in DomeControls

**Files:**
- Modify: `src/components/dome/DomeControls.jsx`, `src/pages/StarDome.css` (pill, badge and following positions)
- Test: `src/components/dome/DomeControls.test.jsx`

**Interfaces:**
- Consumes: the existing `DomeControls` props.
- Produces new props: `canFollow` (boolean), `following` (boolean), `onFollow()`, `badge` (`{ shaky: boolean }`), `onBadge()`.
  - **`layout="following"`:**
    - top left: the title pill
    - top right: the follow pill, then a round list button with aria "In view now list" (calls `onList`)
    - bottom left: a "Find" pill with the search icon (calls `onFind`)
    - bottom right: the compass badge
    - no compass dial, no time pill, no Layers
  - **`layout="full"`** with `canFollow`: the follow pill sits first in the top-right float on phones. It's never shown when `canFollow` is false.
  - The follow pill is `<button className="dome-pill dome-follow" aria-label="Follow my phone" aria-pressed={following}>`, with a phone icon and "Following" or "Follow". While following it's `--teal` with `--ink` text.
  - Badge text and aria are as in Global Constraints.
  - The ✓ is a drawn check icon. "Compass shaky" uses a wavy icon, never red.

- [ ] **Step 1: Write the failing tests**

```js
test('following shows only Find, In view now, the badge and the Following pill', () => {
  const html = draw({ layout: 'following', canFollow: true, following: true, badge: { shaky: false }, onFollow: none, onBadge: none })
  expect(html).toContain('aria-label="Follow my phone" aria-pressed="true"')
  expect(html).toContain('>Following<')
  expect(html).toContain('aria-label="In view now list"')
  expect(html).toContain('>Find<')
  expect(html).toContain('aria-label="Compass is steady. Tap for help"')
  expect(html).not.toContain('Layers')
  expect(html).not.toContain('change the time')
})
test('a shaky compass says so in words', () => {
  expect(draw({ layout: 'following', canFollow: true, following: true, badge: { shaky: true }, onFollow: none, onBadge: none })).toContain('Compass shaky')
})
test('the full dome on a phone offers Follow; computers never see it', () => {
  expect(draw({ canFollow: true, following: false, onFollow: none })).toContain('aria-pressed="false"')
  expect(draw({ canFollow: false })).not.toContain('Follow my phone')
})
```

- [ ] **Step 2: Run and see them fail:** `npx vitest run src/components/dome/DomeControls.test.jsx`.
- [ ] **Step 3: Add the props and the `following` layout,** and add `.dome-follow` and `.dome-badge` to `StarDome.css`.
- [ ] **Step 4: Run again.** Expected: PASS, and the existing DomeControls tests still pass.
- [ ] **Step 5: Commit** (the user).

---

### Task 9: Start step, compass sheet, list, overlay and desktop note

**Files:**
- Create:
  - `src/components/dome/FollowStart.jsx`
  - `src/components/dome/CompassSheet.jsx`
  - `src/components/dome/InViewList.jsx`
  - `src/components/dome/FollowOverlay.jsx`
  - `src/components/dome/PhoneNote.jsx`
  - `src/components/dome/Follow.css`
  - `src/components/dome/follow.test.jsx`
- Create: `src/components/dome/phoneQr.svg` (see Step 3)

**Interfaces:**
- Consumes: `DomePanel`, `iconOf` (FindPanel.jsx), `SkyIcon`, `inViewGroups` output (Task 5), `usePlace()` (`place`, `isSample`, `openPicker`).
- Produces:
  - `FollowStart({ place, isSample, onPlace, onStart, onDrag })`: the mockup's `StartScreen` and `HoldUpArt`, over a dimmed dome. The yellow Start button is the only yellow button. It's disabled when `isSample`.
  - `CompassSheet({ open, following, light, onLineUp, onFollow, onLight, onClose })`: the switches are real `<input type="checkbox" role="switch">`, checked from props.
  - `InViewList({ open, groups, subtitle, onPick, onClose })`: one `<h2>` and `dome-list` per group.
  - `FollowOverlay({ hero, target, found, guide, arrow, lineUp, onHero, onStopFinding, onLinedUp })`:
    - the ring (`.follow-ring`, 68px, `aria-hidden`, gets `.found` when found)
    - the hero plate (a button with icon, title, line and ›, sitting `RING + 14px` under the center; hidden while finding)
    - the guide plate (`role="status"`)
    - the arrow SVG (left out under reduced motion's pulse, but still shown)
    - the Line it up plate (`lineUp`: `{ step: 'tap' } | { step: 'point', name }`)
  - `PhoneNote()`: the QR image (`alt=""`), the two lines and the address text.

- [ ] **Step 1: Write the failing tests**

```js
test('Start asks for motion kindly and offers dragging', () => {
  const html = renderToStaticMarkup(<FollowStart place={{ name: 'St. Louis' }} isSample={false} onPlace={none} onStart={none} onDrag={none} />)
  expect(html).toContain('Hold up your phone and see what you’re looking at!')
  expect(html).toContain('It all stays on your phone.')
  expect(html).toContain('Near St. Louis')
  expect(html).toContain('Look around by dragging instead')
})
test('without a real place, Start waits for one', () => {
  const html = renderToStaticMarkup(<FollowStart place={{ name: 'Sample' }} isSample onPlace={none} onStart={none} onDrag={none} />)
  expect(html).toContain('Set your location first')
  expect(html).toMatch(/<button[^>]*disabled[^>]*>Start</)
})
test('the compass sheet has the tips, Line it up and both switches', () => {
  const html = renderToStaticMarkup(<CompassSheet open following light="normal" onLineUp={none} onFollow={none} onLight={none} onClose={none} />)
  for (const text of ['Compass help', 'Step away from cars, railings and metal.', 'Line it up', 'Stop following my phone', 'Red light']) expect(html).toContain(text)
})
test('In view now shows its groups as headings', () => {
  const groups = [{ title: 'Planets and the Moon', rows: [{ item: { kind: 'body', id: 'Jupiter', object: { kind: 'planet' } }, name: 'Jupiter', where: 'East, about 2 fists up' }] }]
  const html = renderToStaticMarkup(<InViewList open groups={groups} subtitle="Pointing east, about 2 fists up" onPick={none} onClose={none} />)
  expect(html).toContain('<h2>Planets and the Moon</h2>')
  expect(html).toContain('East, about 2 fists up')
})
test('finding swaps the hero for the guide, and found says There it is!', () => {
  const target = { title: 'Saturn', line: 'Look for its rings in a telescope.' }
  expect(renderToStaticMarkup(<FollowOverlay hero={null} target={target} found={false} guide="Turn right a little." arrow={null} />)).toContain('Finding Saturn')
  expect(renderToStaticMarkup(<FollowOverlay hero={null} target={target} found guide="" arrow={null} />)).toContain('There it is! Saturn')
})
test('the desktop note names the address in text too', () => {
  expect(renderToStaticMarkup(<PhoneNote />)).toContain('stephwi777.github.io/starling/tools/phone')
})
```

- [ ] **Step 2: Run and see them fail:** `npx vitest run src/components/dome/follow.test.jsx`.
- [ ] **Step 3: The QR code.** It's made once as a static SVG of `https://stephwi777.github.io/starling/tools/phone`, with `--ink` modules on a `--snow` square drawn by `fill="currentColor"`. Making it needs a QR encoder. **Ask the user** whether to run `npx --yes qrcode@1.5.4 -t svg -o src/components/dome/phoneQr.svg "https://stephwi777.github.io/starling/tools/phone"` once. That fetches a package into the npm cache without adding it to `package.json`. If the user says no, the note shows the address text alone, and the user can add the SVG later.
- [ ] **Step 4: Write the five components and `Follow.css`,** moving the markup and styles from the mockup.
- [ ] **Step 5: Run again.** Expected: PASS.
- [ ] **Step 6: Commit** (the user).

---

### Task 10: Following inside the Star dome

**Files:**
- Modify: `src/pages/StarDome.jsx`, `src/components/dome/DomeCanvas.jsx`, `src/components/dome/ObjectCard.jsx`
- Create: `src/pages/StarDome.test.jsx` (or extend it if it exists)

**Interfaces:**
- Consumes: everything above.
- Produces:
  - `DomeCanvas` gets two optional props: `onHits(hits, width, height)`, called after each draw, and `pickCenter(hits, width, height) -> item | null`, used by Enter instead of `pickAtCenter` when given.
  - `ObjectCard` gets an optional `centerLabel` (default "Center it").
  - `StarDome({ phone = false })`:
    - New state: `following` (false), `motion` (`'idle' | 'starting' | 'on' | 'refused' | 'none'`), `target` (an item for Find, or null), `hero` (`{ item, since }`), `offset` (0), `lineUp` (null).

Behavior:
1. `phone && canFollow(window) && motion === 'idle'` shows `FollowStart` over a dimmed dome.
   - Start's click handler calls `askForMotion(window)` with nothing awaited before it. Then `waitForReading(window, NO_SENSOR_WAIT)`.
   - Granted with readings: `following = true`, `motion = 'on'`, and the time goes live (`goNow()`).
   - Denied: `motion = 'refused'`, and the refused note shows in `dome-under`.
   - No readings: `motion = 'none'`, and `PhoneNote` shows.
   - "Look around by dragging instead" sets `motion = 'refused'` without the note.
2. `phone && !canFollow(window)` shows the plain dome with `PhoneNote` in `dome-under`.
3. The Follow pill in the full dome works the same way (it asks inside its own tap the first time). Tapping it while following turns following off. The view keeps its az, alt and fov, with roll back to 0.
4. While following:
   - The view is `usePhoneAim({ on: following, place, fov: view.fov, offset }).view`.
   - `handView` takes only `fov` from gestures, clamped to 12–90.
   - The opening fov is 38.
   - `DomeControls` gets `layout="following"`.
   - The canvas label is the following one.
5. `onHits` computes `pickHero`, then `holdHero` with `performance.now()`. State is set only when the held item changes. `pickCenter` returns the held hero, so Enter, the ring, the plate and speech agree.
6. **Find while following:** `FindPanel` and `InViewList` rows set `target` instead of centering.
   - The overlay shows `guideWords` (with `mode === 'advanced'`), `arrowSpot` and `isFound`.
   - The card's button reads "Find it" and sets `target`.
   - The Sun is left out of the Find entries while following.
7. **Live region:** say `"{title}, {line}"` when the held hero changes. Say the guide words at most every 2000 ms, and "There it is! {name}" once when found. Use the existing `SAY_EVERY` timer pattern with a second constant, `GUIDE_EVERY = 2000`.
8. **Line it up:**
   - The sheet's button closes the sheet and sets `lineUp = { step: 'tap' }`.
   - The next canvas tap on an item sets `{ step: 'point', name, item }` instead of opening the card.
   - "Lined up" sets `offset += shortWay(raw.az, itemAz)` and shows the "Lined up ✓ Undo" note. Undo sets `offset = 0`.
   - The offset lives only in page state.
9. "Stop following my phone" in the sheet turns following off (same as the pill). The Red light switch calls `setLight`.
10. **Daytime while following:** show the daytime line from Global Constraints in `dome-under`, not the dome's "here's tonight" note.
11. The dome page title is "Phone sky view | Starling" on `/tools/phone` and "Star dome | Starling" otherwise. The title pill still says "Star dome": it's the same tool, and the user sees the pill change to "Follow".

- [ ] **Step 1: Write the failing tests** (static render: the first paint only)

```js
test('the phone page opens on the Start step on a phone', () => {
  stubWindow({ coarse: true })
  expect(drawPage(<StarDome phone />)).toContain('Hold up your phone and see what you’re looking at!')
})
test('the phone page on a computer shows the made-for-your-phone note', () => {
  stubWindow({ coarse: false })
  expect(drawPage(<StarDome phone />)).toContain('This one’s made for your phone.')
})
test('the plain dome on a phone offers Follow, on a computer it does not', () => {
  stubWindow({ coarse: true })
  expect(drawPage(<StarDome />)).toContain('Follow my phone')
  stubWindow({ coarse: false })
  expect(drawPage(<StarDome />)).not.toContain('Follow my phone')
})
test('the card can say Find it', () => {
  expect(renderToStaticMarkup(<ObjectCard facts={sampleFacts} saved={false} onSave={none} onCenter={none} onClose={none} centerLabel="Find it" />)).toContain('>Find it<')
})
```

`stubWindow` sets `globalThis.window`, `matchMedia`, `innerWidth`/`innerHeight` (390×844) and a `DeviceOrientationEvent`. `drawPage` wraps the page in `MemoryRouter`, `SettingsProvider` and a `PlaceContext` with a saved St. Louis place. Copy both from `src/pages/Almanac.test.jsx`'s helpers.

- [ ] **Step 2: Run and see them fail:** `npx vitest run src/pages/StarDome.test.jsx src/components/dome`.
- [ ] **Step 3: Add `onHits`/`pickCenter` to DomeCanvas and `centerLabel` to ObjectCard.**
- [ ] **Step 4: Wire following into `StarDome.jsx`** as described above. Keep the new code in its own sections: `// FOLLOWING`, `// HERO`, `// FINDING`, `// LINE IT UP`.
- [ ] **Step 5: Run again.** Expected: PASS, and all the dome's existing tests still pass.
- [ ] **Step 6: Check on a computer** with the dev server: `/starling/tools/dome` shows no Follow pill. `/starling/tools/phone` shows the note. In Chrome DevTools' Sensors panel (Orientation, with a touch device), the dome follows the made-up angles, the hero names Jupiter on Jupiter, and Find's arrow points the right way.
- [ ] **Step 7: Commit** (the user).

---

### Task 11: Route, tile and Credits

**Files:**
- Modify: `src/App.jsx` (route), `src/fullScreen.js` and `src/fullScreen.test.js`, `src/components/tools/toolList.js` and `toolList.test.js`, `src/pages/Credits.jsx`

**Interfaces:**
- Produces:
  - `<Route path="tools/phone" element={<StarDome phone />} />`, using the same lazy `StarDome` import
  - `FULL_SCREEN = ['/tools/dome', '/tools/phone']`
  - a Credits line under the NOAA entry: `{ text: 'World Magnetic Model 2025: NOAA NCEI, public domain', href: 'https://www.ncei.noaa.gov/products/world-magnetic-model' }`, with its `use` line updated to add ", and magnetic north for Phone sky view"
  - the tile stays `ready: false` until Task 12's checks pass. The `Scene` is chosen by the user (see Step 4).

- [ ] **Step 1: Write the failing tests**

```js
test('the phone sky view is full screen', () => expect(isFullScreen('/tools/phone')).toBe(true))
```

and in `toolList.test.js`, `expect(findTool('phone').to).toBe('/tools/phone')`.

- [ ] **Step 2: Run and see them fail:** `npx vitest run src/fullScreen.test.js src/components/tools`.
- [ ] **Step 3: Add the route, the full-screen entry and the Credits line.**
- [ ] **Step 4: Ask the user for the tile picture.** Make an options sheet `mockups/tool-phone-tiles.html` with three to five scene ideas in the same style as the other tiles (for example: a phone raised to a sky with Jupiter ringed; a hand-held phone whose screen shows the same constellation as the sky behind it; a phone with a compass arc and a label "Jupiter"). Build the picked one as `src/components/tools/PhoneScene.jsx`, following `DomeScene.jsx`.
- [ ] **Step 5: Run again.** Expected: PASS.
- [ ] **Step 6: Commit** (the user).

---

### Task 12: Real-phone checks, then ready

**Files:**
- Modify: `src/sky/dome/phoneAim.js` (`SMOOTHING`), `src/sky/dome/compassTrust.js` (thresholds), `src/components/dome/CompassSheet.jsx` ("see how" steps) only as the checks require
- Modify after the checks pass: `src/components/tools/toolList.js` (`ready: true`, `Scene: PhoneScene`)
- Modify: `docs/superpowers/specs/2026-11-26-phone-tool-design.md` ("Open questions" → what was found)

- [ ] **Step 1: Get a test build onto the Galaxy** the way the user picked. Choices (to be asked in chat):
  - **A)** Chrome on the Galaxy with `chrome://flags/#unsafely-treat-insecure-origin-as-secure` set to the computer's Wi-Fi address and `npm run dev -- --host`. No package and no deploy, but Chrome only.
  - **B)** The user pushes, and the hidden `/tools/phone` page goes on the live site while the tile still says "coming soon". Works in Samsung Internet and on a borrowed iPhone.
  - **C)** The dev-only HTTPS package `@vitejs/plugin-basic-ssl`. Needs the user's yes to install.
- [ ] **Step 2: Galaxy checks, outdoors at night, in Chrome and Samsung Internet.** Record each in the spec:
  - Start begins with no prompt.
  - Jupiter's label lands on the real Jupiter, within about a fist, after applying declination. If it's off by about the local declination, the browser already corrects, so turn the correction off for that browser.
  - Portrait and landscape both stay level.
  - Smoothing feels attached, not shaky (tune `SMOOTHING`).
  - Standing by a car makes the badge say "Compass shaky", and standing away clears it (tune `JUMP`).
  - Line it up fixes a known offset.
  - The screen stays on.
  - TalkBack reads the hero after about a second, and not on every move.
  - Red light turns everything red.
- [ ] **Step 3: One evening on a borrowed iPhone:**
  - Start shows the system prompt.
  - "Don't allow" gives the refused note. Write the exact Settings steps behind "see how".
  - Check `webkitCompassHeading` and `webkitCompassAccuracy`.
  - Check whether iPhone headings are magnetic.
- [ ] **Step 4: Mark the tile ready** (`ready: true`, `Scene: PhoneScene`) once Steps 2 and 3 pass, and run `npx vitest run src/components/tools`. Expected: PASS.
- [ ] **Step 5: Commit** (the user).
