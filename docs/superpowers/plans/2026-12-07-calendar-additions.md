# Calendar Additions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Calendar thorough but calm: right meteor rates night by night, strength shading, an "Other" sub-list and a hidden-events hint, eight new kinds of events with icons, and four small fixes.

**Architecture:** Every addition is either a new event source in `src/sky/calendar/` returning the existing event shape (picked up by `monthEvents.js`), or a change to the Calendar UI in `src/components/calendar/` and `src/pages/Calendar.css`. Meteor shapes live in the shower catalog and one shared rate function in `src/sky/meteors.js` feeds both Tonight and the Calendar.

**Tech Stack:** React 19, Vite, astronomy-engine, Vitest, oxlint.

**Spec:** `docs/superpowers/specs/2026-12-07-calendar-additions-design.md`. The approved mockup `mockups/calendar-more.jsx` holds the approved icon drawings and the shading formulas.

## Global Constraints

- Accessibility first: lists are real `ul`/`li`, shading never stands alone, 44px tap areas, reduced motion respected.
- Code style: UPPERCASE section-header comments, 3 blank lines between sections, no other comments, few classes. Never name a class `moon` or `chevron`.
- Every new event has `id, kinds, group, date, day, time, here, where, tags, icon, subjects, short, tiny, name, note, rows`, plus `range` when it spans days.
- Wording rules (`src/sky/calendar/wording.test.js`): one joined sentence per note, never repeat the card's time in a row, Look rows say only where, short chips with "&".
- Meteor rates always say they're for a dark place.
- Don't mention weather, dwarf planets, Mercury half-lit, aurora outlooks or the Moon's distance from the Sun.
- No "Moon and planets together" event, no "Dark, moonless nights" kind, no separate "closest to Earth" kind for planets other than Mars.
- **No commits** unless the user asks. Where this plan says "Checkpoint", stop and show the user before/after screenshots (headless Chrome: `--headless=new --screenshot --window-size=W,H`) for any visual change, then wait for their OK.
- No push or deploy. Do the work in this session, not with helper agents.
- Tests: `npx vitest run --exclude ".claude/**"` (two Calendar tests sometimes time out in the full run, rerun them alone). Lint: `npm run lint`.

## Review Focus

1. **Southern place (Sydney, −33.87, 151.21, Australia/Sydney):** a northern shower whose radiant never rises gets no night list and no strength shading, and nothing says "0 an hour". Test in Task 3.
2. **Ranges across New Year (Quadrantids Dec 28–Jan 12, Ursids):** night lists and strength keys run across the year change in order. Test in Task 3.
3. **Returning visitors:** a version 1 saved checklist gains "Moon covers a bright star" and the new default kinds, and kinds they turned off stay off. Test in Task 5.
4. **Hint with search, "Visible from here" and favorites-only:** the count only covers events the checklist hides, matches the search and place filters, and the line disappears in favorites-only mode. Test in Task 6.
5. **Places with no real darkness (Oslo, 59.91, 10.75, Europe/Oslo, in June):** the New Moon gets no dark-night range, there's no earthshine, and nothing throws. Tests in Tasks 4 and 8.

---

### Task 1: Meteor activity shapes and Tonight wording

**Files:**
- Modify: `src/sky/catalog/showers.js` (add `shape` to every shower)
- Modify: `src/sky/meteors.js`
- Modify: `src/sky/upTonight.js:74`, `src/sky/upList.js:95`
- Test: `src/sky/meteors.test.js`, `src/sky/upList.test.js`

**Interfaces:**
- Produces: `shower.shape = { rise, fall, background = 0, backRise = rise, backFall = fall }` (slopes per degree of solar longitude; `background` is the share of peak ZHR in the wide component, main share is `1 − background`).
- Produces: `solarOffset(shower, date) -> number` (signed degrees from peak, negative before), `showerZhr(shower, date) -> number`, `defaultShape(shower) -> shape`.
- Changes: `activeShowers(date)` items carry `zhrNow` instead of `daysFromPeak`; `meteorRate(shower, radiantAlt)` uses `shower.zhrNow`.

- [ ] **Step 1: Write the failing tests** in `src/sky/meteors.test.js` (replace the `daysFromPeak` test and the old `meteorRate` test):

```js
test('Geminids a week early are about 8 an hour, not 40', () => {
  const geminids = SHOWERS.find(shower => shower.name === 'Geminids')
  expect(showerZhr(geminids, new Date('2026-12-08T08:00:00Z'))).toBeGreaterThan(4)
  expect(showerZhr(geminids, new Date('2026-12-08T08:00:00Z'))).toBeLessThan(12)
})

test('Geminids rise slowly and fall fast', () => {
  const geminids = SHOWERS.find(shower => shower.name === 'Geminids')
  const peak = peakTime(geminids, 2026)
  const before = showerZhr(geminids, new Date(peak.getTime() - 2 * DAY))
  const after = showerZhr(geminids, new Date(peak.getTime() + 2 * DAY))
  expect(showerZhr(geminids, peak)).toBeCloseTo(geminids.zhr, 0)
  expect(before).toBeGreaterThan(after)
})

test('every shower has a shape', () => {
  SHOWERS.forEach(shower => expect(shower.shape.rise).toBeGreaterThan(0))
})

test('meteor rate follows the radiant height', () => {
  const shower = { zhrNow: 100 }
  expect(meteorRate(shower, -5)).toBe(0)
  expect(meteorRate(shower, 90)).toBe(100)
  expect(meteorRate(shower, 30)).toBe(50)
})

test('default shape falls to a tenth at the ends of the active dates', () => {
  const shape = defaultShape({ start: '03-01', end: '03-21', peak: '03-11' })
  expect(10 ** (-shape.rise * 10.1)).toBeCloseTo(0.1, 1)
})
```

- [ ] **Step 2: Run** `npx vitest run src/sky/meteors.test.js`. Expected: FAIL (`showerZhr` not exported).

- [ ] **Step 3: Add shapes to `src/sky/catalog/showers.js`** from the Dutch Meteor Society table of Jenniskens 1994 (slopes per degree):

| Shower | rise | fall | background | backRise | backFall |
|---|---|---|---|---|---|
| Quadrantids | 2.5 | 2.5 | 0.15 | 0.37 | 0.45 |
| Eta Aquariids | 0.08 | 0.08 | | | |
| Southern Delta Aquariids | 0.091 | 0.091 | | | |
| Alpha Capricornids | 0.041 | 0.041 | | | |
| Perseids | 0.35 | 0.35 | 0.25 | 0.05 | 0.092 |
| Orionids | 0.12 | 0.12 | | | |
| Southern Taurids, Northern Taurids | 0.026 | 0.026 | | | |
| Geminids | 0.59 | 0.81 | 0.2 | 0.09 | 0.31 |
| Ursids | 0.9 | 0.9 | 0.17 | 0.08 | 0.2 |

For Lyrids, Leonids and Draconids, look up published activity shapes (IMO Meteor Shower Calendar, IMO's Visual Meteor Database profiles, or NASA Meteoroid Environment Office reports) and record each source in a test name. Draconids and Leonids also get `bursts: true`.

- [ ] **Step 4: Implement in `src/sky/meteors.js`:** `solarOffset` (reuse the precession-corrected sun longitude already in `daysFromPeak`, signed with `((sun − peak + 540) % 360) − 180`), `showerZhr` (`zhr · ((1 − background) · 10^(−B·|Δ|) + background · 10^(−Bb·|Δ|))`, picking rise or fall by sign), `defaultShape` (`B = 1 / degrees from peak to the farther active end`, symmetric, used when a shower has no `shape`). `activeShowers` sets `zhrNow: showerZhr(shower, date)`; drop `daysFromPeak`.

- [ ] **Step 5: Change Tonight's wording.** `upTonight.js`: `` `About ${peak.rate} an hour at ${hour} from a dark place` ``. `upList.js`: `` `${hour} · about ${peak.rate} an hour from a dark place` ``. Update the matching expectations in `upList.test.js`.

- [ ] **Step 6: Run** `npx vitest run src/sky`. Expected: PASS.

- [ ] **Step 7: Checkpoint.** Before/after screenshot of Tonight's Up tonight meteor row (mockup section 1 is the approved look).

---

### Task 2: IMO minor showers and faint showers

**Files:**
- Modify: `src/sky/catalog/showers.js`, `src/sky/calendar/kinds.js`, `src/sky/calendar/showerEvents.js`
- Test: `src/sky/calendar/sunShowers.test.js` (add), `src/sky/calendar/kinds.test.js` (create if missing)

**Interfaces:**
- Produces: kind `{ id: 'faint-shower', group: 'meteor', name: 'Faint showers', on: false }`.
- Produces: `showerKind(shower) -> 'major-shower' | 'minor-shower' | 'faint-shower'` exported from `showerEvents.js` (major = today's `MAJOR` list, faint = `zhr < 3`, else minor).

- [ ] **Step 1: Write failing tests:**

```js
test('IMO working list is in the catalog', () => {
  const names = SHOWERS.map(shower => shower.name)
  expect(names).toEqual(expect.arrayContaining(['alpha Centaurids', 'gamma Normids', 'phi Cassiopeiids', 'gamma Ursae Minorids']))
  expect(SHOWERS.length).toBeGreaterThan(30)
})

test('faint showers start off', () => {
  expect(showerKind({ name: 'Geminids', zhr: 150 })).toBe('major-shower')
  expect(showerKind({ name: 'Draconids', zhr: 10 })).toBe('minor-shower')
  expect(showerKind({ name: 'phi Cassiopeiids', zhr: 2 })).toBe('faint-shower')
  expect(DEFAULT_KINDS).not.toContain('faint-shower')
})
```

- [ ] **Step 2: Run** them. Expected: FAIL.

- [ ] **Step 3: Add every shower in IMO's Working List of Visual Meteor Showers** (IMO Meteor Shower Calendar 2026, table 5) to `showers.js` with the existing fields (`name, start, end, peak, sun, zhr, ra, dec, speed, parent, hint`). Use IMO's spelling. Write `hint` per the wording rules; leave `parent` empty when IMO gives none, and skip the "Comes from" row when it's empty. "Var" ZHRs go in as the typical value, with `bursts: true`.

- [ ] **Step 4: Add the kind and `showerKind`;** `showerEvent` uses `kinds: [showerKind(shower)]`. When `shower.bursts`, its note ends with "Rates vary a lot from year to year." (add an assertion for the Draconids to the test).

- [ ] **Step 5: Run** `npx vitest run src/sky`. Expected: PASS.

---

### Task 3: Night by night on shower cards and strength shading

**Files:**
- Modify: `src/sky/calendar/showerEvents.js`
- Create: `src/components/calendar/NightBars.jsx`
- Modify: `src/components/calendar/EventCard.jsx`, `src/components/calendar/MonthGrid.jsx` (`Day`), `src/components/calendar/shadedRange.js`, `src/pages/Calendar.css`, `src/styles/theme.css`
- Test: `src/sky/calendar/sunShowers.test.js`, `src/components/calendar/EventCard.test.jsx`, `src/components/calendar/MonthGrid.test.jsx`, `src/components/calendar/shadedRange.test.js`

**Interfaces:**
- Consumes: `showerZhr` (Task 1).
- Produces on shower events: `nights: [{ day: 'YYYY-MM-DD', label: 'Sun 13', rate: number }]` (at most 15 nights centered on the peak night, clipped to the active range; absent when the radiant never rises here), and `range.strength: { 'YYYY-MM-DD': 0..1 }` over the whole active range (rate ÷ the range's highest rate).
- Produces: `range.shade?: 'dark'` (used by Task 4). `shadedRange` passes `strength` and `shade` through unchanged.
- Produces: `<NightBars nights={event.nights} />`.

- [ ] **Step 1: Write failing tests:**

```js
test('Geminid nights build to the peak and drop fast', () => {
  const event = showerEvents(new Date('2026-12-01'), new Date('2027-01-01'), KC, observerFor(KC)).find(e => e.name === 'Geminids peak')
  const peak = event.nights.find(night => night.day === event.day)
  expect(event.nights.length).toBeLessThanOrEqual(15)
  expect(peak.rate).toBe(Math.max(...event.nights.map(night => night.rate)))
  expect(event.range.strength[event.day]).toBe(1)
  expect(event.range.strength['2026-12-07']).toBeLessThan(0.15)
})

test('a shower whose radiant never rises has no night list', () => {
  const event = showerEvents(new Date('2026-12-01'), new Date('2027-01-01'), SYDNEY, observerFor(SYDNEY)).find(e => e.name === 'Ursids peak')
  expect(event.nights).toBeUndefined()
  expect(event.range.strength).toBeUndefined()
})

test('Quadrantid nights run across New Year in order', () => {
  const event = showerEvents(new Date('2027-01-01'), new Date('2027-02-01'), KC, observerFor(KC)).find(e => e.name === 'Quadrantids peak')
  const days = event.nights.map(night => night.day)
  expect(days).toEqual([...days].sort())
  expect(days[0] < '2027-01-01').toBe(true)
})
```

EventCard test: renders a list named "Meteors an hour, night by night" with one `li` per night whose text is like `Sun 13` and `about 115 an hour` (or `under 1 an hour`). MonthGrid test: with `range={{ from, to, day, strength: { '2026-12-13': 1 } }}` the Dec 13 cell has class `by-strength` and style `--s: 1`.

- [ ] **Step 2: Run** them. Expected: FAIL.

- [ ] **Step 3: Implement `nightRates(shower, range, place, observer) -> [{ day, label, rate }]`** in `showerEvents.js`: for each night key in the range, scan from local noon + 6 h to + 19 h every 30 minutes while the Sun is below −12°, take the highest `showerZhr(shower, t) · sin(radiantAlt)`, round. Build `strength` from all nights; `nights` is the slice of up to 15 centered on the peak night. Return neither when every night is 0.

- [ ] **Step 4: Build `NightBars`.** Heading `h3` "Meteors an hour, night by night", line "From a dark place at the best hour. Towns and moonlight cut this a lot.", then `ul.night-bars` with `li` per night: `<b>` number (visible), decorative bar `span` (`aria-hidden`, height from `--h`), `<small>` with weekday and date; peak night `li.peak`. Screen-reader text per `li`: "Sun 13, about 115 an hour" (or "under 1 an hour"). Styles from `mockups/calendar-more.html` (`.night-bars`), with bars in `var(--c)`. EventCard renders it after `event-card-note` when `event.nights` exists.

- [ ] **Step 5: Shade by strength.** `Day` adds class `by-strength` and `style={{ '--s': value }}` when `range.strength?.[key]` exists, or `by-dark` when `range.shade === 'dark'`. CSS:

```css
.month-days li.in-range.by-strength {
  background: color-mix(in srgb, var(--c) calc(4% + var(--s) * 30%), var(--high));
}

.month-days li.in-range.by-dark {
  background: color-mix(in srgb, var(--night-deep) calc(20% + var(--s) * 80%), var(--high));
}
```

Add `--night-deep: #05061a` to `theme.css` and `--night-deep: #020000` in the `:root[data-light="red"]` block.

- [ ] **Step 6: Run** `npx vitest run src/sky/calendar src/components/calendar`. Expected: PASS.

- [ ] **Step 7: Checkpoint.** Screenshots: Geminids card (mockup 2A), December grid with the Geminids card open, a phone width (375px) of both, and red-light mode.

---

### Task 4: New Moon dark-night shading

**Files:**
- Modify: `src/sky/calendar/moonEvents.js` (`newEvent`, `phaseEvents`)
- Test: `src/sky/calendar/moonEvents.test.js`

**Interfaces:**
- Consumes: `skyPath(observer, noon)`, `moonlessWindows(night)` from `src/sky/darkPanel.js`; `range.shade` (Task 3).
- Produces on new-Moon events: `range: { from, to, shade: 'dark', strength }`, where nights are the unbroken run around the New Moon night with at least 3 moonless dark hours, and strength = hours ÷ the run's most hours.

- [ ] **Step 1: Write failing tests:**

```js
test('December 2026 New Moon shades the dark nights around it', () => {
  const event = moonEvents(new Date('2026-12-01'), new Date('2027-01-01'), KC, observerFor(KC)).find(e => e.kinds.includes('new-moon'))
  expect(event.range.shade).toBe('dark')
  expect(event.range.from <= '2026-12-03').toBe(true)
  expect(event.range.to >= '2026-12-13').toBe(true)
  expect(event.range.strength['2026-12-23']).toBeUndefined()
})

test('no dark-night range where summer nights never get dark', () => {
  const event = moonEvents(new Date('2026-06-01'), new Date('2026-07-01'), OSLO, observerFor(OSLO)).find(e => e.kinds.includes('new-moon'))
  expect(event.range).toBeUndefined()
})
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement `darkNights(newMoon, place, observer) -> range | undefined`** walking out night by night from the New Moon (up to 15 each side) and stopping at the first night under 3 hours. Add the visually hidden range sentence the card already prints.
- [ ] **Step 4: Run** `npx vitest run src/sky/calendar/moonEvents.test.js`. Expected: PASS.
- [ ] **Step 5: Checkpoint.** December grid with the New Moon card open (mockup option B), phone width, red-light mode. Check that the darkest days stand out from unshaded days.

---

### Task 5: New kinds, groups, colors, storage and the "Other" sub-list

**Files:**
- Modify: `src/sky/calendar/kinds.js`, `src/sky/calendar/calendarStorage.js`, `src/components/calendar/KindList.jsx`, `src/pages/Calendar.css`, `src/styles/theme.css`
- Test: `src/sky/calendar/calendarStorage.test.js`, `src/components/calendar/KindList.test.jsx`

**Interfaces:**
- Produces groups `{ id: 'asteroid', name: 'Asteroids' }`, `{ id: 'deep', name: 'Stars and star clusters' }` (after `comet`).
- Produces kinds (ids used by later tasks): `earthshine` (moon, on), `highest` (planet, "Highest after sunset or before dawn", on), `faint-pair` (planet, "Pairs with Uranus or Neptune", off), `asteroid` (asteroid, "Brightest asteroids at their best", on), `flyby` (asteroid, "Asteroid flybys", on), `famous` (deep, "Famous sights well placed", on), `algol` (deep, "Algol at its dimmest", off). `star-occultation` becomes `on: true`. `faint-shower` from Task 2.
- Produces CSS tokens `--rock-blue: #5b86f5` (red mode `#c4392a`); groups use `[data-group="asteroid"] { --c: var(--rock-blue) }` and `[data-group="deep"] { --c: var(--bow-violet) }`.

- [ ] **Step 1: Write failing tests:**

```js
test('version 1 checklists gain the new defaults and keep what was turned off', () => {
  const storage = fakeStorage({ version: 1, known: OLD_IDS, kinds: OLD_DEFAULTS.filter(id => id !== 'parade'), world: false })
  const { kinds } = loadCalendar(storage)
  expect(kinds).toEqual(expect.arrayContaining(['star-occultation', 'earthshine', 'highest', 'asteroid', 'flyby', 'famous']))
  expect(kinds).not.toContain('parade')
  expect(kinds).not.toContain('algol')
})
```

`OLD_IDS` and `OLD_DEFAULTS` are the kind lists as of commit 7f5a208, written out in the test. KindList test: opening Moon shows the kinds that start on, then a closed "Other" disclosure with count 6. Opening it shows "Moon near a bright star", and the group checkbox still toggles all 13. Eclipses has no "Other".

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** `kinds.js` per the spec table. `calendarStorage.js`: `VERSION = 2`, and loading version 1 also adds `star-occultation`. `KindList` `Group`: kinds with `on: true` first, then `<details className="kind-other"><summary>Other <small>{n}</small><Chevron className="kind-chevron" /></summary>…</details>` when the group has any `on: false` kinds. Keep the summary's chevron unrotated inside open groups (rotated only when `details[open]`). Group colors and tokens as above, including the red-mode token.
- [ ] **Step 4: Run** `npx vitest run src/sky/calendar src/components/calendar`. Expected: PASS.
- [ ] **Step 5: Checkpoint.** Choose events panel (floating and phone inline), compared with mockup section 3; red-light mode.

---

### Task 6: Hidden-events hint in "All events by month"

**Files:**
- Modify: `src/sky/calendar/monthEvents.js`, `src/components/calendar/YearList.jsx`, `src/pages/Calendar.css`
- Test: `src/sky/calendar/monthEvents.test.js`, `src/components/calendar/YearList.test.jsx` (create)

**Interfaces:**
- Produces: `hiddenEvents(events, filters) -> event[]`: events that pass the place (`world || here`) and search filters but that `shownEvents` leaves out. Returns `[]` when `favoritesOnly` is on with favorites.

- [ ] **Step 1: Write failing tests:**

```js
test('hidden events follow search and place but not the checklist', () => {
  const events = monthEvents(KC, 2026, 11)
  const filters = { kinds: DEFAULT_KINDS, world: false, query: '' }
  const hidden = hiddenEvents(events, filters)
  expect(hidden.every(event => event.here && !shownEvents(events, filters).includes(event))).toBe(true)
  expect(hiddenEvents(events, { ...filters, query: 'Regulus' }).every(event => event.name.includes('Regulus'))).toBe(true)
  expect(hiddenEvents(events, { ...filters, favoritesOnly: true, favorites: [{ key: 'parade' }] })).toEqual([])
})
```

YearList test: a month with hidden events ends with "N more this month in kinds you’ve turned off." and a "Show them" button. Clicking it lists them dimmed, changes the text to "…, shown just here." with "Hide them", and leaves the checklist unchanged. A month with none shows no line.

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** `YearList` keeps a `Set` of revealed month keys. Revealed rows render in `ul.event-rows.quiet` (opacity 0.75) after the hint. The button is a `soft-button`. Use `aria-expanded` on the button and `aria-controls` on the quiet list.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Checkpoint.** Year list month before and after "Show them" (mockup section 5), phone width.

---

### Task 7: New icons

**Files:**
- Modify: `src/components/ui/icons.jsx`, `src/components/calendar/EventIcon.jsx`
- Test: `src/components/calendar/EventIcon.test.jsx`

**Interfaces:**
- Produces icon keys for `event.icon`: `earthshine`, `highest`, `comet-sun`, `asteroid`, `flyby`, `algol`. Famous sights use the existing `sky:<id>`.

- [ ] **Step 1: Write a failing test:** each of the six keys renders an `svg` inside `EventIcon`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Move the approved drawings** from `mockups/calendar-more.jsx` into `icons.jsx` as `EarthshineIcon` (version A, crescent `M0 -9 A9 9 0 0 1 0 9 A5 9 0 0 0 0 -9 Z`), `HighestIcon`, `CometSunIcon` (built from `SunRays`, the `SeasonIcon` sun and the existing comet paths, without duplicating `cometTail`), `AsteroidIcon`, `FlybyIcon`, `AlgolIcon`. Map them in `EventIcon`'s `ICONS`.
- [ ] **Step 4: Run.** Expected: PASS.

---

### Task 8: Earthshine

**Files:**
- Create: `src/sky/calendar/earthshineEvents.js`
- Modify: `src/sky/calendar/monthEvents.js` (add to `sources`)
- Test: `src/sky/calendar/earthshineEvents.test.js`

**Interfaces:**
- Produces: `earthshineEvents(start, end, place, observer) -> event[]`. Kind `earthshine`, group `moon`, icon `earthshine`, `time` "Evening" or "Before dawn", `range` over the qualifying nights, `day` = the night with the Moon highest at Sun −12°, subjects key `earthshine`, chip `Earthshine`.

- [ ] **Step 1: Write failing tests:** KC December 2026 has one evening earthshine range starting within 3 days after Dec 8 and one morning range ending within 3 days before; Oslo June 2026 has none; every event passes the wording rules.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** A night qualifies when the Moon's lit fraction is between 0.03 and 0.25, and the Moon is at least 5° up when the Sun is at −12°: after sunset on the evening side, before sunrise on the morning side. Note: "The dark part of the thin crescent Moon glows softly with sunlight bounced off Earth." Rows: Best seen, Look.
- [ ] **Step 4: Run.** Expected: PASS.

---

### Task 9: The Moon covers more bright stars

**Files:**
- Modify: `src/sky/calendar/starEvents.js` (replace the occultation part's fixed `TARGETS` use), `src/sky/calendar/occultations.js` (no API change)
- Test: `src/sky/calendar/occultations.test.js`

**Interfaces:**
- Consumes: `findCover`, `coverSight`, `occultationEvent`; `STARS`; the Pleiades, Beehive and Hyades from `DEEP_SKY`.
- Produces: `starCovers(start, end, place, observer) -> event[]` replacing the star occultation part in `STAR_PARTS`. Candidates are stars of magnitude 3.5 and brighter with ecliptic latitude under 6.6°, plus those three clusters. Each candidate is checked by redefining `Astronomy.Body.Star8` before calling `findCover`. Star1–Star7 stay with the existing targets.

- [ ] **Step 1: Write failing tests:** the user's examples, Moon covers Elnath (β Tau) and Nunki (σ Sgr), are found at least once between 2026 and 2028 at some place in the test table. The existing Regulus, Spica, Antares, Aldebaran, Pleiades and Beehive cases still pass. (Look up and pin specific published dates, IOTA or in-the-sky.org lists, in the test names.)
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** a cheap geocentric pass (hourly Moon RA/dec vs the candidates' of-date positions, within 1.6°), then `findCover` for the place only on hits.
- [ ] **Step 4: Run** `npx vitest run src/sky/calendar`. Expected: PASS. Time `monthEvents(KC, 2026, 12)` before and after, and keep the increase under 30%.

---

### Task 10: Mercury and Venus highest after sunset or before dawn

**Files:**
- Modify: `src/sky/calendar/planetEvents.js` (new part `highestEvents` in `PLANET_PARTS`)
- Test: `src/sky/calendar/planetEvents.test.js`

**Interfaces:**
- Produces events with kind `highest`, icon `highest`, subjects key `highest:<body>`, chip `<body> highest`, `time` "After sunset" or "Before dawn".

- [ ] **Step 1: Write failing tests:** for each of Mercury's 2026–2027 appearances seen from KC there is one event within ±40 days of `SearchMaxElongation`. The event's altitude at civil dusk/dawn is the highest of its appearance (check neighbors ±3 days). The note mentions the direction and degrees.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement:** for each elongation found by `elongationEvents`, scan nights ±40 days, compute the planet's altitude when the Sun reaches −6° on that side, and pick the maximum (skip if under 3°). Note like "Mercury stands 12° up in the west at dusk, its easiest night to find." Rows: Best seen, Look.
- [ ] **Step 4: Run.** Expected: PASS.

---

### Task 11: Pairs with Uranus or Neptune, and outer planet distance

**Files:**
- Modify: `src/sky/calendar/planetEvents.js` (`pairEvents`, `oppositionEvents`)
- Test: `src/sky/calendar/planetEvents.test.js`

**Interfaces:**
- Produces: pairs where either planet is Uranus or Neptune get kind `faint-pair`. Their note adds "Use binoculars or a telescope for {Uranus/Neptune}."
- Produces: "At its best" notes for Jupiter, Saturn, Uranus and Neptune end with the distance, e.g. "It’s 4.1 AU away that night." (use the existing `distance(au, country)` helper).

- [ ] **Step 1: Write failing tests:** a Saturn–Neptune pair is found near its 2026 conjunction (pin the published date from in-the-sky.org in the test name) with kind `faint-pair`. Jupiter's next "At its best" note contains its distance.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** by pairing `ALL` planets and tagging the kind by membership.
- [ ] **Step 4: Run.** Expected: PASS.

---

### Task 12: Comet closest to the Sun and closest to Earth

**Files:**
- Modify: `src/sky/calendar/cometEvents.js` (`seasonOf`, `cometEvent`)
- Test: `src/sky/calendar/cometEvents.test.js`

**Interfaces:**
- Produces phases `perihelion` (icon `comet-sun`, name "Comet {name} closest to the Sun", chip "{name}: near Sun") and `closest` (icon `comet`, name "Comet {name} closest to Earth", chip "{name}: closest"). They use the comet's existing kind and `range`, are dated (not ranges), and only appear when they fall inside the comet's season span.

- [ ] **Step 1: Write failing tests** with the fixture comets in `__fixtures__`: a comet with perihelion inside the span gets one `perihelion` event on that day. Its closest approach (minimum of `cometPlace(...).delta`, refined to the hour) gets one `closest` event, whose note states the distance with `distance()`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.

---

### Task 13: Brightest asteroids at their best

**Files:**
- Create: `src/sky/catalog/asteroids.js`, `src/sky/calendar/asteroidEvents.js`
- Modify: `src/sky/calendar/monthEvents.js` (`sources`)
- Test: `src/sky/calendar/asteroidEvents.test.js`

**Interfaces:**
- Produces: `ASTEROIDS = [{ name: 'Vesta', number: 4, epoch: JD, a, e, incl, node, peri, M, H, G }, …]` for Vesta, Ceres, Pallas, Juno (JPL Small-Body Database osculating elements, epoch noted in the file).
- Produces: `asteroidPlace(asteroid, date) -> { vector, r, delta }` (convert to the comet form `q = a(1−e)`, `perihelion = epoch − M/n`, then reuse `cometPlace`), and `asteroidMagnitude(H, G, r, delta, phaseAngle)` (standard H-G system).
- Produces events: kind `asteroid`, group `asteroid`, icon `asteroid`, name "{name} at its best", chip `{name}`, subjects key `asteroid:{name}`, note with magnitude words: "eyes from a dark place" ≤ 6, "binoculars" ≤ 9, else "a small telescope".

- [ ] **Step 1: Write failing tests:** each asteroid's next opposition date matches JPL Horizons within 2 days (pin the dates in the test). Vesta's opposition magnitude is within 0.3 of Horizons.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** opposition as the maximum of the Sun–Earth–asteroid angle: daily scan, then refine.
- [ ] **Step 4: Run.** Expected: PASS.

---

### Task 14: Asteroid flybys

**Files:**
- Create: `scripts/build-flybys.mjs`, `src/sky/calendar/flybys.json`, `src/sky/calendar/flybyEvents.js`
- Modify: `src/sky/calendar/monthEvents.js` (`sources`), `package.json` (script `build:flybys`)
- Test: `scripts/build-flybys.test.js`, `src/sky/calendar/flybyEvents.test.js`

**Interfaces:**
- Produces `flybys.json`: `{ made: 'YYYY-MM-DD', approaches: [{ name, date: ISO, au, h, km?, speed }] }`, built from `https://ssd-api.jpl.nasa.gov/cad.api?date-min=now&date-max=%2B3650&dist-max=0.05&fullname=true&diameter=true`. Keep an approach when `h ≤ 22`, or when it's closer than 0.00257 AU (the Moon's distance).
- Produces events: kind `flyby`, group `asteroid`, icon `flyby`, name "Asteroid {name} passes Earth", chip "{name} flyby", note with distance in Moon-distances and km/miles by country, size when known. Tag "Naked eye" when the estimated magnitude at closest approach is 6 or brighter (Apophis). When `made` is more than a year old, add a row "List made" with that date.

- [ ] **Step 1: Write failing tests:** the filter keeps a large far one and a tiny very close one and drops a tiny far one (fixture JSON). Apophis on 2029-04-13 becomes an event tagged "Naked eye".
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** and run `npm run build:flybys` once to create the snapshot.
- [ ] **Step 4: Run.** Expected: PASS.

---

### Task 15: Famous sights well placed, and new catalog entries

**Files:**
- Modify: `src/sky/catalog/deepSky.js` (add `LMC`, `SMC`, `NGC2264` Christmas Tree Cluster with the Cone Nebula in its hint, `Cr399` Coathanger, `B33` Horsehead Nebula), `src/sky/catalog/hints.js`
- Create: `src/sky/calendar/famousEvents.js`
- Modify: `src/sky/calendar/monthEvents.js` (`sources`)
- Test: `src/sky/calendar/famousEvents.test.js`

**Interfaces:**
- Produces: `FAMOUS` ids: M42, M31, M45, Hyades, M44, Double Cluster (C14), M13, M57, M27, M8, M20, M16, Omega Centauri, 47 Tucanae, Carina Nebula, Jewel Box, M51, M104, M81 (with M82 in the note), M1, Albireo, Mizar and Alcor, LMC, SMC, NGC2264, Cr399, B33. Use each catalog's real ids.
- Produces events: kind `famous`, group `deep`, icon `sky:<id>`, name "{name} is well placed", chip short name, `date` = when the Sun's ecliptic longitude is the object's + 180° (`SearchSunLongitude`), `time` "Around midnight". `here` is false when the object's highest altitude from the place is under 10°, with `where` saying which hemisphere sees it. Horsehead's note says it's very hard to see without a big telescope and a filter.

- [ ] **Step 1: Write failing tests:** the Christmas Tree Cluster's event falls in December/January. Every `FAMOUS` id resolves to a catalog object. From KC the LMC is `here: false`; from Sydney it's `here: true`. Each month of 2027 has between 0 and 5 famous events.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Check that the new catalog entries draw sensibly with `SkyIcon`, and that Tonight's up list, the Star dome and the Printables still behave with them (they read `DEEP_SKY`).
- [ ] **Step 4: Run** the full suite. Expected: PASS.
- [ ] **Step 5: Checkpoint.** Screenshots of a famous-sight card, plus Tonight and the Star dome where the new objects appear.

---

### Task 16: Algol at its dimmest

**Files:**
- Create: `src/sky/calendar/algolEvents.js`
- Modify: `src/sky/calendar/monthEvents.js` (`sources`)
- Test: `src/sky/calendar/algolEvents.test.js`

**Interfaces:**
- Produces events: kind `algol`, group `deep`, icon `algol`, name "Algol at its dimmest", chip "Algol dims", subjects key `algol`. Note like "Algol, the Demon Star, fades to a third of its usual brightness for a few hours, then brightens again." Rows: Best seen (the minimum time), Look.
- Elements: minimum at JD 2445641.5135 + 2.867328 × E (GCVS). Keep a minimum only when Algol is at least 20° up and the Sun is below −12°.

- [ ] **Step 1: Write failing tests:** minima match a published list (Sky & Telescope's Algol minima for December 2026, pinned in the test) within 30 minutes. KC December 2026 has between 2 and 8 events.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.

---

### Task 17: Small fixes

**Files:**
- Modify: `src/sky/calendar/planetEvents.js` (`paradeEvents`), `src/sky/calendar/moonEvents.js` (supermoon, biggest full Moon), `src/sky/calendar/skyTools.js` (`regionOf`)
- Create: `scripts/build-region-grid.mjs`, `src/sky/calendar/regionGrid.json`
- Test: `src/sky/calendar/planetEvents.test.js`, `src/sky/calendar/moonEvents.test.js`, `src/sky/calendar/eclipseEvents.test.js`

**Interfaces:**
- Parades: a run is extended past the month's edges (scan backward and forward until it ends). It's returned only by the month where it starts, gets `range: { from, to }`, and its id stays `parade-${session}-${from}`.
- Supermoon: Nolle's definition per orbit. A full Moon is super when its distance ≤ perigee + 0.1 × (apogee − perigee), using that lunation's nearest perigee and apogee. `SUPER_KM` goes away.
- Biggest full Moon: the year's closest full Moon gets the tag `Biggest of {year}`.
- Regions: `regionOf(lat, lon)` reads a 2° grid of country names (built from `world-atlas` countries-50m with `d3-geo`, run-length encoded per row), and keeps the ocean names for sea cells.

- [ ] **Step 1: Write failing tests:** a parade crossing the end of a month is one event, present in only that start month's `monthEvents`. The 2026 supermoons are exactly the published list (confirm on timeanddate.com's supermoon page and pin the dates). The 2026-12-24 full Moon is tagged `Biggest of 2026` (confirm it's the year's closest). `regionOf` names Brazil for (−10, −55), Egypt for (26, 30), and keeps ocean names in mid-Pacific.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement,** and run the grid script once.
- [ ] **Step 4: Run** the full suite. Expected: PASS.

---

### Task 18: Final check

- [ ] **Step 1: Run** `npx vitest run --exclude ".claude/**"` and `npm run lint`. Expected: all pass, no lint errors.
- [ ] **Step 2: Time** `monthEvents` for KC over 12 months, compared with before this work. Note the result for the user.
- [ ] **Step 3: Checkpoint.** One review sheet of screenshots: Calendar at desktop, 900px and 375px widths for December 2026 and March 2027, Choose events, a card for each new kind, the year list hint, and red-light mode. Ask the user whether to commit.
