# Solar System View Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Solar system view tool at `/tools/solar-system`: a turnable SVG model of the real planet positions in Starling's flat style, with squeezed distances and a Real distances switch, a day ruler with Play, a facts card and a planet list, matching `mockups/tool-solar-system.html?v=today` (round 2).

**Architecture:** Three pure modules in `src/sky/` hold the math (`solarSystem.js`), the planet data (`solarBodies.js`) and the words and dates (`solarWords.js`). A pure layout module (`src/components/solar-system/modelLayout.js`) decides which planets merge into the "Inner planets" knot and where each name goes. Small components draw the model, the controls, the facts card and the list; the page `src/pages/SolarSystem.jsx` owns the date, view, switch, pick and the three motions (Real distances slide, Play, the opening turn).

**Tech Stack:** React 19, React Router v8 (declarative), astronomy-engine 2.1.19, Vitest (node environment, components tested with `renderToStaticMarkup`), plain CSS, SVG. No new packages.

**Spec:** `docs/superpowers/specs/2026-11-26-solar-system-tool-design.md` (read it with this plan). Mockup: `mockups/tool-solar-system.html` with all its code in `mockups/tool-solar-system.jsx`. The mockup's math, layout rules, copy and CSS are approved: move them into the files below rather than rewriting them, fixing only what this plan names.

## Global Constraints

- Code style: uppercase section headers (`// VIEW`, `/* MODEL */`, `{/* TIME */}`), several blank lines between sections, no other comments, only the classes that are needed.
- Don't commit. The user reviews each task and commits it themselves. Other sessions share this folder: touch only the files listed in each task, and re-read `src/App.jsx`, `src/components/tools/toolList.js`, `src/components/tools/toolList.test.js` and `src/components/sky-icons/planets.jsx` right before editing them.
- Run only this tool's tests: `npx vitest run src/sky/solarSystem.test.js src/sky/solarWords.test.js src/sky/solarBodies.test.js src/components/solar-system src/components/tools/toolList.test.js`.
- Colors only from theme tokens, so red light (`:root[data-light="red"]`) works with no extra code.
- Motion is instant when `matchMedia('(prefers-reduced-motion: reduce)').matches` or `document.documentElement.classList.contains('still')`, re-checked when either changes (the mockup's `useStill`).
- Squeeze exponent `0.4`; dates from `new Date(1900, 0, 1)` to `new Date(2100, 11, 31)`; no network calls.
- The model, view controls and time area fit one screen: `.solar-model` height `clamp(260px, calc(100svh - 310px), 540px)`, and under 600px wide `clamp(220px, calc(100svh - 430px), 380px)`.
- Targets at least 44px; focus outlines `3px solid var(--beak)`, offset 2px (the model's own outline is offset -3px so it stays inside the rounded panel).
- Sentence case. Exact copy is the mockup's, including: intro "Here’s where the planets are around the Sun today. Give it a spin!"; note "Planets drawn much bigger than real." + " Distances squeezed to fit." / " Distances true to scale."; "You are here"; "Inner planets"; "Real distances"; "Reset view"; "Today"; "Play"/"Pause"; "Days" "Months" "Years"; list heading "The planets, from the Sun out"; card rows "From the Sun", "From us", "A year here", Earth's "Home!"; link "Look for it tonight"; button names "Turn left", "Turn right", "Tilt toward side view", "Tilt toward top view", "Zoom in", "Zoom out", "Back one day/month/year", "Forward one day/month/year"; radiogroup name "Each step moves"; facts and year lengths exactly as in the mockup's `BODIES`.
- The page title uses the shared `<ToolTitle>Solar system view</ToolTitle>` and the tab title is `Solar system view | Starling` (React 19 `<title>`, like the other tool pages).

## Review Focus

- **A screen reader user presses Play:** nothing chatters. The facts card and list update silently; only date changes from buttons and keys are announced, once each. (The mockup wrongly made the whole facts card `aria-live`.) Pinned in Task 6.
- **Stepping by months from the 31st** (January 31 → February 28, not March 3) and stepping, dragging or playing past 1900 or 2100 stops at the edge. Pinned in Task 2.
- **Scrolling the page over the model:** on a phone, one finger up and down scrolls the page; with a mouse, the wheel scrolls the page unless the model has focus. React's `onWheel` is passive, so the model needs its own `{ passive: false }` wheel listener or `preventDefault` silently fails. Checked in Task 7.
- **Real distances while a planet in the knot is picked, or with Pluto picked when the switch goes off:** the card keeps showing the picked planet, the knot label is tappable, and switching off with Pluto picked picks Neptune. Pinned in Tasks 3 and 7.
- **Pause animations turned on while the page is open:** Play disappears (and stops if running), and the opening turn and the Real distances slide happen instantly. Checked in Task 7.

---

### Task 1: Solar system math

**Files:**
- Create: `src/sky/solarSystem.js`
- Test: `src/sky/solarSystem.test.js`

**Interfaces:**
- Produces:
  - `SQUEEZE = 0.4`
  - `helio(name: string, time: number) -> { x, y, z }` (AU, ecliptic: `Astronomy.RotateVector(Astronomy.Rotation_EQJ_ECL(), Astronomy.HelioVector(name, new Date(time)))`, rotation made once at module level)
  - `length(point) -> number`
  - `squeeze(point, power) -> point` (same direction, length `|p| ** power`; the zero vector stays zero)
  - `project(point, view: { turn, tilt }, scale, center: { x, y }) -> { x, y, depth }` (degrees; the mockup's `project` with one fix: return `y: center.y + down * scale`, not `-`. The mockup's sign looked at the system from below the south side, so the planets circled clockwise and the Sun hid the wrong planets. With the fix the view is from above the north side, like most diagrams: planets go counterclockwise and north is up when edge-on. The picture is the mockup's mirror image.)
  - `sampleOrbit(body: { name, years }, time) -> point[]` (180 points over one year of that body from `time`; Pluto centred on `time`)
  - `fitScale({ width, height, tilt, zoom, power, showPluto }) -> number` (`edge = max(28, min(40, width * 0.1))`; `fit = min(width / 2 - edge, (height / 2 - 28) / max(cos(tilt), 0.3))`; `reach = (showPluto ? 49.5 : 30.5) ** power`; returns `fit / reach * zoom`)
  - `easeInOut(t) -> number` (`t < 0.5 ? 2t² : 1 - (-2t + 2)² / 2`)

- [ ] **Step 1: Write the failing tests**

```js
test('Earth is about 1 AU from the Sun and lies flat on the ecliptic', () => {
  const earth = helio('Earth', Date.UTC(2026, 11, 2))
  expect(length(earth)).toBeCloseTo(0.986, 2)
  expect(Math.abs(earth.z)).toBeLessThan(0.001)
})

test('squeezing keeps the direction and shrinks far planets more than near ones', () => {
  const neptune = { x: 30, y: 0, z: 0 }
  expect(squeeze(neptune, 0.4).x).toBeCloseTo(30 ** 0.4, 6)
  expect(squeeze({ x: 0, y: 2, z: 0 }, 1)).toEqual({ x: 0, y: 2, z: 0 })
  expect(squeeze({ x: 0, y: 0, z: 0 }, 0.4)).toEqual({ x: 0, y: 0, z: 0 })
})

test('top-down view puts +y up the screen; edge-on puts north (+z) up', () => {
  const center = { x: 100, y: 100 }
  expect(project({ x: 0, y: 1, z: 0 }, { turn: 0, tilt: 0 }, 10, center)).toMatchObject({ x: 100, y: 90 })
  expect(project({ x: 0, y: 0, z: 1 }, { turn: 0, tilt: 90 }, 10, center).y).toBeCloseTo(90, 6)
  expect(project({ x: 1, y: 0, z: 0 }, { turn: 90, tilt: 0 }, 10, center).y).toBeCloseTo(90, 6)
})

test('nearer things get a larger depth when tilted', () => {
  const view = { turn: 0, tilt: 60 }
  expect(project({ x: 0, y: -1, z: 0 }, view, 1, { x: 0, y: 0 }).depth).toBeGreaterThan(0)
  expect(project({ x: 0, y: 1, z: 0 }, view, 1, { x: 0, y: 0 }).depth).toBeLessThan(0)
})

test('an orbit sample closes on itself after one year', () => {
  const points = sampleOrbit({ name: 'Mars', years: 1.8808 }, Date.UTC(2026, 0, 1))
  expect(points).toHaveLength(180)
  const gap = length({ x: points[0].x - points[179].x, y: points[0].y - points[179].y, z: 0 })
  expect(gap).toBeLessThan(0.1)
})

test('the squeezed system fits the panel, and real distances fit too', () => {
  const squeezed = fitScale({ width: 800, height: 500, tilt: 28, zoom: 1, power: 0.4, showPluto: false })
  expect(30.5 ** 0.4 * squeezed).toBeLessThanOrEqual(800 / 2 - 40)
  const real = fitScale({ width: 800, height: 500, tilt: 28, zoom: 1, power: 1, showPluto: true })
  expect(49.5 * real).toBeLessThanOrEqual(800 / 2 - 40)
})

test('easing starts, crosses the middle and ends where it should', () => {
  expect([easeInOut(0), easeInOut(0.5), easeInOut(1)]).toEqual([0, 0.5, 1])
})
```

- [ ] **Step 2: Run** `npx vitest run src/sky/solarSystem.test.js`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** the exports above in `src/sky/solarSystem.js`, moving `helio`, `length`, `squeeze`, `project` (with the sign fix) and `sampleOrbit` from the mockup's `// MATH` section and the fit lines from its `Model`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Stop for the user's review** (no commit).

---

### Task 2: Planet data, words and dates

**Files:**
- Create: `src/sky/solarBodies.js`, `src/sky/solarWords.js`
- Test: `src/sky/solarBodies.test.js`, `src/sky/solarWords.test.js`

**Interfaces:**
- Produces:
  - `BODIES` in `solarBodies.js`: `[{ name, years, year, fact, dwarf? }]`, Mercury to Pluto in order, values and copy exactly as the mockup's `BODIES`
  - `bodiesShown(real: boolean) -> BODIES` (Pluto only when `real`)
  - In `solarWords.js`: `MIN_TIME`, `MAX_TIME` (ms), `UNITS = { days: { label: 'Days', ms, play: 20 }, months: { label: 'Months', ms: 30.44 days, play: 4 }, years: { label: 'Years', ms: 365.25 days, play: 2 } }`, `clampTime(time) -> number`, `stepTime(time, unit, count) -> number`, `longDate(time) -> string`, `sunWords(au) -> string`, `kmWords(au) -> string`

- [ ] **Step 1: Write the failing tests**

```js
test('the planets go out from the Sun, and Pluto is the only dwarf', () => {
  expect(BODIES.map(b => b.name)).toEqual(['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'])
  expect(BODIES.filter(b => b.dwarf).map(b => b.name)).toEqual(['Pluto'])
  expect(bodiesShown(false).map(b => b.name)).not.toContain('Pluto')
  expect(bodiesShown(true)).toHaveLength(9)
})

test('stepping a month from the 31st lands on the last day of the next month', () => {
  const next = new Date(stepTime(new Date(2027, 0, 31, 12).getTime(), 'months', 1))
  expect([next.getMonth(), next.getDate()]).toEqual([1, 28])
})

test('stepping a year from February 29 lands on February 28', () => {
  const next = new Date(stepTime(new Date(2028, 1, 29, 12).getTime(), 'years', 1))
  expect([next.getMonth(), next.getDate()]).toEqual([1, 28])
})

test('dates stop at 1900 and 2100', () => {
  expect(stepTime(new Date(1900, 0, 3).getTime(), 'days', -10)).toBe(MIN_TIME)
  expect(stepTime(new Date(2100, 11, 1).getTime(), 'years', 1)).toBe(MAX_TIME)
  expect(clampTime(MAX_TIME + 1)).toBe(MAX_TIME)
})

test('distances in plain words', () => {
  expect(sunWords(0.39)).toBe('Less than half as far out as Earth')
  expect(sunWords(0.72)).toBe('About three-quarters as far out as Earth')
  expect(sunWords(1)).toBe('About as far out as Earth')
  expect(sunWords(1.52)).toBe('About 1.5 times as far out as Earth')
  expect(sunWords(5.2)).toBe('About 5 times as far out as Earth')
  expect(kmWords(1)).toBe('150 million km')
  expect(kmWords(30)).toBe('4.5 billion km')
})

test('the date reads in full words', () => {
  expect(longDate(new Date(2026, 10, 26).getTime())).toBe('Thursday, November 26, 2026')
})
```

- [ ] **Step 2: Run** `npx vitest run src/sky/solarBodies.test.js src/sky/solarWords.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** Move `BODIES`, `UNITS`, `longDate`, `sunWords`, `kmWords` from the mockup. `stepTime` keeps the time of day, moves the calendar by `count` units, and when the target month is shorter, uses that month's last day (set the date to 1, move the month or year, then `Math.min(day, daysInMonth)`), then clamps.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Stop for the user's review.**

---

### Task 3: Knot and label layout

**Files:**
- Create: `src/components/solar-system/modelLayout.js`
- Test: `src/components/solar-system/modelLayout.test.js`

**Interfaces:**
- Consumes: `length` from Task 1.
- Produces:
  - `crowd(places, sun, sunSize) -> { kept, knot }` where each place is `{ name, real, x, y, depth }`. Farthest-from-the-Sun first (by `length(real)`); a place joins the knot when it is within `sunSize + 8` px of the Sun or `24` px of a kept place. A knot of one goes back into `kept`.
  - `placeLabels(kept, pick, sun, sunSize, iconScale, width, height) -> { [name]: { x, y, anchor } | undefined }`, the mockup's `placeLabels` unchanged: picked planet first, Earth second, then the rest; tries right, left, below, above; a planet that is neither picked nor Earth and fits nowhere gets no label.

- [ ] **Step 1: Write the failing tests**

```js
const sun = { x: 200, y: 200 }
const at = (name, x, y, au) => ({ name, real: { x: au, y: 0, z: 0 }, x, y, depth: 0 })

test('planets crowding the Sun merge into one knot; the farther one keeps its place', () => {
  const { kept, knot } = crowd([at('Mercury', 205, 200, 0.4), at('Venus', 210, 200, 0.7), at('Neptune', 380, 200, 30)], sun, 10)
  expect(kept.map(p => p.name)).toEqual(['Neptune'])
  expect(knot.map(p => p.name).sort()).toEqual(['Mercury', 'Venus'])
})

test('a lone crowded planet is still drawn', () => {
  const { kept, knot } = crowd([at('Venus', 205, 200, 0.7), at('Earth', 260, 200, 1)], sun, 10)
  expect(knot).toEqual([])
  expect(kept.map(p => p.name).sort()).toEqual(['Earth', 'Venus'])
})

test('Earth always gets a label; another planet with no room gets none', () => {
  const labels = placeLabels([at('Venus', 30, 25, 0.7), at('Earth', 30, 40, 1)], 'Earth', { x: -100, y: -100 }, 10, 1, 60, 70)
  expect(labels.Earth).toBeDefined()
  expect(labels.Venus).toBeUndefined()
})

test('the picked planet is placed first and the others move around it', () => {
  const kept = [at('Venus', 300, 200, 0.7), at('Earth', 310, 200, 1), at('Mars', 320, 200, 1.5)]
  const labels = placeLabels(kept, 'Mars', sun, 10, 1, 800, 500)
  expect(labels.Mars.anchor).toBe('start')
  expect(labels.Earth.anchor).toBe('middle')
})

test('a label near the right edge goes to the left', () => {
  const labels = placeLabels([at('Neptune', 780, 200, 30)], 'Earth', sun, 10, 1, 800, 500)
  expect(labels.Neptune.anchor).toBe('end')
})
```

- [ ] **Step 2: Run** `npx vitest run src/components/solar-system/modelLayout.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** both functions by moving them from the mockup's `Model` and `placeLabels`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Stop for the user's review.**

---

### Task 4: The model

**Files:**
- Modify: `src/components/sky-icons/planets.jsx` (add `Earth` to `PLANETS`)
- Create: `src/components/solar-system/SolarModel.jsx`, `src/components/solar-system/useSize.js`, `src/components/solar-system/SolarSystem.css`
- Test: `src/components/solar-system/SolarModel.test.jsx`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces:
  - `<PlanetIcon name="Earth" />` draws the mockup's `Earth` (sea circle r 7.4 in `--earth-sea`, two land shapes in `--earth-land`, clipped).
  - `useSize(ref) -> { width, height }` (ResizeObserver; starts at `{ width: 300, height: 300 }`).
  - `SolarModel({ time, view, onView, power, real, pick, onPick, label })` where `onView(change: view => view)`. Renders `<div className="solar-model">` holding a focusable `<svg role="img" aria-label={label}>` whose drawing sits in one `<g aria-hidden="true">`.

- [ ] **Step 1: Write the failing tests** (render with `renderToStaticMarkup`)

```js
test('the model is one labelled picture, and the planets inside are hidden from screen readers', () => {
  const html = draw({ label: 'Model of the solar system on Thursday, November 26, 2026.' })
  expect(html).toContain('role="img"')
  expect(html).toContain('aria-label="Model of the solar system on Thursday, November 26, 2026."')
  expect(html).toContain('tabindex="0"')
  expect(html).toMatch(/<g aria-hidden="true">/)
})

test('Earth is marked as home and the picked planet gets a ring', () => {
  const html = draw({ pick: 'Earth' })
  expect(html).toContain('You are here')
  expect(html).toContain('class="pick-ring"')
})

test('Pluto is drawn only with real distances', () => {
  expect(draw({ real: false })).not.toContain('data-pick="Pluto"')
  expect(draw({ real: true, power: 1 })).toContain('data-pick="Pluto"')
})
```

`draw(props)` fills the rest with `{ time: Date.UTC(2026, 10, 26), view: { turn: 0, tilt: 28, zoom: 1 }, onView() {}, power: 0.4, real: false, pick: 'Earth', onPick() {}, label: 'x' }`.

- [ ] **Step 2: Run** `npx vitest run src/components/solar-system/SolarModel.test.jsx`. Expected: FAIL.
- [ ] **Step 3: Implement** from the mockup's `Model`, with these values: sun radius `max(10, min(w, h) * 0.03)`, glow radius ×4.2 (`radialGradient` `--beak` 0.45 → `--bronze` 0.14 → 0); icon scale `clamp(width / 560, 1, 1.6)`; 22px invisible tap circle; pick ring r `15 × iconScale`; orbits cached once per mount with `useMemo`; planets behind the Sun (depth < 0) drawn before it; the knot label 116×30 pill with a 124×44 tap area, 26px above the Sun. Pointer rules: mouse drag `turn += dx / 3`, `tilt -= dy / 3`; one touch finger `turn += dx / 3` only; two fingers `tilt -= dy / 4` and zoom by the pinch ratio; a press that moved under 6px is a tap (planet → `onPick`, knot → zoom ×5). Keys on the svg: ←/→ turn ∓/±10, ↑/↓ tilt ±8, `+`/`=`/`-` zoom ×/÷1.25. Wheel: add a native `wheel` listener with `{ passive: false }` in an effect; zoom ×1.12 per notch only when the svg is `document.activeElement`, otherwise let the page scroll. Clamp tilt 0–88 and zoom 0.6–60. Stars: the mockup's 70 seeded dots. Move the mockup's `/* MODEL */` CSS into `SolarSystem.css` with the class `.model` renamed `.solar-model`; keep `touch-action: pan-y`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Stop for the user's review.**

---

### Task 5: View and time controls

**Files:**
- Create: `src/components/solar-system/ViewControls.jsx`, `src/components/solar-system/DayRuler.jsx`, `src/components/solar-system/TimeControls.jsx`
- Modify: `src/components/solar-system/SolarSystem.css` (add the mockup's `/* VIEW CONTROLS */` and `/* TIME */` sections, including `.view-extra`)
- Test: `src/components/solar-system/controls.test.jsx`

**Interfaces:**
- Consumes: `UNITS`, `MIN_TIME`, `MAX_TIME`, `clampTime`, `stepTime`, `longDate` (Task 2).
- Produces:
  - `ViewControls({ onView, real, onReal })`: six icon buttons (the mockup's `GLYPHS.turn` flipped for left, `edge`, `above`, `zoomIn`, `zoomOut`), then `.view-extra` with Reset view (`{ turn: 0, tilt: 28, zoom: 1 }`) and the `role="switch"` Real distances button. Steps: turn ±20, tilt ±15 (side view = +), zoom ×/÷1.4.
  - `DayRuler({ time, unit, onTime(time, speak), onStep(count) })`: `role="slider"`, `aria-valuemin/max/now`, `aria-valuetext={longDate(time)}`; ticks every 14px; major ticks on the 1st of each month (short month name), January (year) and every tenth year ("1990s") for days, months and years; drag moves `-(dx / 14) × unit.ms`; keys ←/↓ −1, →/↑ +1, PageDown/PageUp ∓10, Home/End to `MIN_TIME`/`MAX_TIME`.
  - `TimeControls({ time, onTime, unit, onUnit, playing, onPlaying, still, announce })`: date `h2`, Today, the ruler, the `role="radiogroup"` of units, step back, Play/Pause (`.press.play`, hidden when `still`), step forward. Buttons and keys call `announce(longDate(newTime))`; dragging doesn't.

- [ ] **Step 1: Write the failing tests** (`ruler`, `time` and `view` render each component with `renderToStaticMarkup`, filling the other props with today, `'days'`, `still: false`, `real: false` and no-op callbacks)

```js
test('the ruler is a slider that says the date in words', () => {
  const html = ruler({ time: new Date(2026, 10, 26).getTime(), unit: 'days' })
  expect(html).toContain('role="slider"')
  expect(html).toContain('aria-valuetext="Thursday, November 26, 2026"')
})

test('Play is hidden when animations are paused', () => {
  expect(time({ still: false })).toContain('>Play<')
  expect(time({ still: true })).not.toContain('>Play<')
})

test('the step buttons name the chosen unit', () => {
  expect(time({ unit: 'months' })).toContain('aria-label="Back one month"')
  expect(time({ unit: 'months' })).toMatch(/aria-checked="true"[^>]*>Months</)
})

test('every view button has a name and the switch says whether it is on', () => {
  const html = view({ real: true })
  for (const name of ['Turn left', 'Turn right', 'Tilt toward side view', 'Tilt toward top view', 'Zoom in', 'Zoom out']) expect(html).toContain(`aria-label="${name}"`)
  expect(html).toContain('role="switch" aria-checked="true"')
})
```

- [ ] **Step 2: Run** `npx vitest run src/components/solar-system/controls.test.jsx`. Expected: FAIL.
- [ ] **Step 3: Implement** from the mockup's `ViewControls`, `Ruler` and `TimeControls`, using `stepTime` for the step buttons and keys and `clampTime` for dragging.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Stop for the user's review.**

---

### Task 6: Facts card and planet list

**Files:**
- Create: `src/components/solar-system/PlanetFacts.jsx`, `src/components/solar-system/PlanetList.jsx`
- Modify: `src/components/solar-system/SolarSystem.css` (the mockup's `/* FACTS */` and `/* LIST */`)
- Test: `src/components/solar-system/facts.test.jsx`

**Interfaces:**
- Consumes: `helio`, `length` (Task 1); `BODIES`, `bodiesShown` (Task 2); `sunWords`, `kmWords` (Task 2); `PlanetIcon` with Earth (Task 4); `IconWell` is not used (the card needs a 38px icon, so it keeps the mockup's `.well` span).
- Produces:
  - `PlanetFacts({ name, time })`: `<section aria-labelledby="facts-title">`, **no `aria-live`**. Exact numbers line: `{au.toFixed(2)} AU, {kmWords(au)}` (Earth `toFixed(3)`). The link is a React Router `<Link to="/tonight/up" className="card-link">Look for it tonight</Link>`, not shown for Earth.
  - `PlanetList({ time, real, pick, onPick })`: buttons with `aria-pressed`, Pluto's row "Pluto (dwarf planet)" only when `real`, Earth's line "You are here", others `sunWords(au)`.

- [ ] **Step 1: Write the failing tests** (wrap in `MemoryRouter`)

```js
test('the facts card never talks over Play', () => {
  expect(facts({ name: 'Jupiter' })).not.toContain('aria-live')
})

test('Jupiter’s card says how far, how long its year is, and links to tonight', () => {
  const html = facts({ name: 'Jupiter', time: Date.UTC(2026, 10, 26) })
  expect(html).toContain('About 5 times as far out as Earth')
  expect(html).toContain('Lasts 12 Earth years')
  expect(html).toContain('href="/tonight/up"')
})

test('Earth’s card says home instead and has no tonight link', () => {
  const html = facts({ name: 'Earth' })
  expect(html).toContain('Home!')
  expect(html).not.toContain('Look for it tonight')
})

test('the list marks the picked planet and shows Pluto only with real distances', () => {
  expect(list({ pick: 'Mars', real: false })).toMatch(/aria-pressed="true"[^>]*>(?:(?!<\/button>).)*Mars/)
  expect(list({ real: false })).not.toContain('Pluto')
  expect(list({ real: true })).toContain('Pluto (dwarf planet)')
})
```

- [ ] **Step 2: Run** `npx vitest run src/components/solar-system/facts.test.jsx`. Expected: FAIL.
- [ ] **Step 3: Implement** from the mockup's `Facts` and `PlanetList`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Stop for the user's review.**

---

### Task 7: The page and its route

**Files:**
- Create: `src/pages/SolarSystem.jsx`
- Modify: `src/App.jsx` (lazy import and `<Route path="tools/solar-system" element={<SolarSystem />} />` after `tools/dome`), `src/components/solar-system/SolarSystem.css` (the mockup's `/* PAGE */`, `.layout`, `.stage`, `.note`, `/* PHONES */`)
- Test: `src/components/solar-system/pickAfter.test.js` (with a helper in `src/components/solar-system/pickAfter.js`)

**Interfaces:**
- Consumes: everything above, `ToolTitle`.
- Produces: `pickAfter(pick, real) -> string` (`'Neptune'` when `pick === 'Pluto' && !real`, else `pick`).

- [ ] **Step 1: Write the failing test**

```js
test('switching Real distances off while Pluto is picked picks Neptune', () => {
  expect(pickAfter('Pluto', false)).toBe('Neptune')
  expect(pickAfter('Pluto', true)).toBe('Pluto')
  expect(pickAfter('Mars', false)).toBe('Mars')
})
```

- [ ] **Step 2: Run** `npx vitest run src/components/solar-system/pickAfter.test.js`. Expected: FAIL. Then implement `pickAfter` and run again. Expected: PASS.
- [ ] **Step 3: Build the page** from the mockup's `SolarSystem`: state `time` (now), `view` (`{ turn: 0, tilt: 28, zoom: 1 }`), `real`, `power`, `pick` (`'Earth'`), `unit` (`'days'`), `playing`, `spoken`. Three motions, each instant or skipped when motion is off:
  - **Real distances:** on change, zoom back to 1 and slide `power` to `1` or `SQUEEZE` over 1500 ms with `easeInOut`; apply `pickAfter`.
  - **Play:** advance `UNITS[unit].play × UNITS[unit].ms` per second, stop at `MAX_TIME`; stop when motion turns off.
  - **Opening turn:** 900 ms after mount, ease `turn` from 0 to 20 over 2400 ms, once; any `onView` call from the model or the buttons ends it.
  The model label is `Model of the solar system on ${longDate(time)}. ${real ? 'Real distances.' : 'Distances squeezed to fit.'} Arrow keys turn and tilt it, plus and minus zoom.` The polite live region is a `<p className="visually-hidden" aria-live="polite">{spoken}</p>`. Layout: `.layout` grid `minmax(0, 1fr) 330px` (one `minmax(0, 1fr)` column under 900px), the facts card beside the stage, the list below.
- [ ] **Step 4: Route.** Re-read `src/App.jsx`, then add the lazy import and the route.
- [ ] **Step 5: Check in the browser** (`npm run dev`, open `/starling/tools/solar-system`):
  - 1280×800: the model, the view buttons and the whole time area fit in one screen (the model's top to the time area's bottom ≤ 800px).
  - 375×812: the same block fits; the view buttons sit in two rows; no sideways scroll.
  - The model turns about 20° once after load, then stops; with Pause animations on it doesn't, Play is gone, and Real distances jumps.
  - Mouse wheel over the unfocused model scrolls the page; after clicking the model it zooms.
  - With Real distances on, "Inner planets" zooms in when tapped; switching off with Pluto picked shows Neptune.
  - Red light: every color follows.
  - With VoiceOver, pressing Play announces nothing; stepping a day announces the new date once.
- [ ] **Step 6: Stop for the user's review.**

---

### Task 8: Ready tile

**Files:**
- Create: `src/components/tools/SolarSystemScene.jsx`
- Modify: `src/components/tools/toolList.js`, `src/components/tools/toolList.test.js`

**Interfaces:**
- Consumes: `PlanetIcon` with Earth (Task 4).
- Produces: `SolarSystemScene()`, the mockup's `SceneTilted` (the user's pick, "A, tilted dish"), as a `viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"` SVG on a `--raised` background like every other ready tile (the mockup used `--sky-night`); the gradient gets a unique id (`solar-tile-glow`).

- [ ] **Step 1: Write the failing test** in `toolList.test.js`

```js
test('the Solar system view is ready, with its own scene', () => {
  const solar = TOOLS.find(tool => tool.id === 'solar-system')

  expect(solar.ready).toBe(true)
  expect(solar.Scene).toBeTypeOf('function')
  expect(solar.to).toBe('/tools/solar-system')
})
```

- [ ] **Step 2: Run** `npx vitest run src/components/tools/toolList.test.js`. Expected: the new test FAILS.
- [ ] **Step 3: Implement.** Re-read `toolList.js`, import the scene and set `{ ...tool('solar-system', …), ready: true, Scene: SolarSystemScene }`.
- [ ] **Step 4: Run** the same command. Expected: PASS. Then open `/starling/tools` and check the tile opens the tool.
- [ ] **Step 5: Stop for the user's review.**
