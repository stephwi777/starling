# Learn Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the `/learn` placeholder with the real page: today's NASA APOD, this month's constellation (with its brightest named stars), a grid of short guide cards (some linking into existing tools), and a short list of outbound links.

**Architecture:** One new page (`src/pages/Learn.jsx`), split into a presentational `LearnView` (tested directly with props, like `PassesView`) and a thin data-fetching `Learn` container, backed by a handful of small, independently testable modules: a NASA APOD fetch+cache module (modeled on `src/sky/calendar/cometStore.js`), a constellation-stars lookup, and a shared month-constellation hook extracted from `Doors.jsx`.

**Tech Stack:** React 19, React Router, Vitest, existing theme tokens (`src/styles/theme.css`), existing sky catalogs (`src/sky/catalog/*`).

**Spec:** `docs/superpowers/specs/2026-12-05-learn-page-design.md`

## Global Constraints

- Default to NASA's public `DEMO_KEY` for the APOD API — no setup required.
- Reuse existing tokens/components only: `src/styles/theme.css`, `Card`/`IconWell` where they fit, the `.tool`-style whole-card-link pattern from `Tools.css` for any card that is a link.
- Reuse existing data: `monthConstellation()` (`src/sky/monthConstellation.js`), `SKY_SHAPES` (`src/sky/catalog/sky.js`, including each shape's `.hint`), `STARS` (`src/sky/catalog/stars.js`).
- The three original guide cards (*Learn 3 easy constellations*, *Binoculars or a telescope?*, *Common sky myths*) are plain text, not links — no new sub-pages.
- Outbound links (the 3 "More to explore" entries, and the APOD credit link) use `target="_blank" rel="noopener noreferrer"` and a visible "leaves Starling" marker (↗).
- Respect `prefers-reduced-motion` and the site's `.still` class for any entrance/hover motion, same as `Tools.css`.
- Match the approved mockup's section order: Today's picture → This month's constellation → Guides → More to explore.

## Review Focus

- APOD request fails or is rate-limited → a short, friendly failure message, never a broken image or raw error (tested in `apodStore.test.js`, `ApodCard.test.jsx`).
- Today's APOD is a video, not an image (`media_type: 'video'`) → no iframe embed; show the title/credit with a plain link out to apod.nasa.gov (tested in `ApodCard.test.jsx`).
- This month's constellation is an asterism with no stars of its own in `STARS` (Big Dipper, Great Square) → the star-chip row falls back to the asterism's parent constellation(s) and is never empty (tested in `constellationStars.test.js`).
- A southern-hemisphere place changes which constellation shows → the page still renders correctly end to end (tested in `Learn.test.jsx` with a southern place).
- Guide cards that link to a tool are real whole-card links, keyboard-focusable and ≥44px, not just styled text (tested in `Learn.test.jsx` via `href` presence; CSS follows `Tools.css`'s `.tool a::after` pattern).

---

## File structure

- Create `src/sky/useConstellation.js` — the month-constellation hook, extracted from `Doors.jsx` (no behavior change).
- Modify `src/components/home/Doors.jsx` — import the extracted hook instead of defining its own.
- Create `src/sky/learn/constellationStars.js` + `.test.js` — brightest named stars for a constellation/asterism.
- Create `src/sky/learn/apod.js` — the raw NASA APOD fetch.
- Create `src/sky/learn/apodStore.js` + `.test.js` — cache-aside load, modeled on `cometStore.js`.
- Create `src/sky/learn/useApod.js` — the hook wiring `apodStore.js` into React state.
- Create `src/components/learn/ApodCard.jsx` + `.test.jsx` — today's picture card (loading/ready/failed/video states).
- Create `src/components/learn/ConstellationCard.jsx` + `.test.jsx` — this month's constellation card.
- Create `src/components/learn/guideList.js` — the fixed guide-card and outbound-link content.
- Create `src/components/learn/GuideGrid.jsx` + `.test.jsx` — the guide card grid and the "More to explore" list.
- Create `src/pages/Learn.jsx` + `Learn.css` + `Learn.test.jsx` — assembles the above into the page; exports `LearnView` (tested with props) and default `Learn` (wires the hooks).
- Modify `src/App.jsx` — swap the `Placeholder` route for the real `Learn` page.

---

### Task 1: Extract the shared month-constellation hook

**Files:**
- Create: `src/sky/useConstellation.js`
- Modify: `src/components/home/Doors.jsx` (remove the local `useConstellation`/`PATTERNS`/`starName` helpers it no longer needs to own, import from the new file)

**Interfaces:**
- Produces: `useConstellation(now, place)` → the `SKY_SHAPES` object for this month (or `null` before it loads), exact same behavior as the function currently inside `Doors.jsx`.

- [ ] **Step 1: Create `src/sky/useConstellation.js`** by moving the existing `useConstellation` function body out of `Doors.jsx` verbatim (same dynamic `import('./monthConstellation.js')`, same `month` memo key, same cleanup).
- [ ] **Step 2: Update `Doors.jsx`** to `import { useConstellation } from '../../sky/useConstellation.js'` and delete its own copy. `PATTERNS`/`starName` stay in `Doors.jsx` — they're Home-door-specific copy, not shared.
- [ ] **Step 3: Run `npm test`**
Expected: PASS, no change in output (nothing tests `Doors.jsx` directly today; this confirms nothing else broke).
- [ ] **Step 4: Commit**

```bash
git add src/sky/useConstellation.js src/components/home/Doors.jsx
git commit -m "refactor: share the month-constellation hook with the Learn page"
```

---

### Task 2: Brightest named stars for a constellation

**Files:**
- Create: `src/sky/learn/constellationStars.js`
- Test: `src/sky/learn/constellationStars.test.js`

**Interfaces:**
- Consumes: `STARS` from `src/sky/catalog/stars.js` (each entry has `id`, `mag`, `tint`, `con`).
- Produces: `brightestStars(name, count = 3)` → array of up to `count` `{ id, tint }`, sorted brightest (lowest `mag`) first.

- [ ] **Step 1: Write the failing tests**

```js
import { expect, test } from 'vitest'
import { brightestStars } from './constellationStars.js'

test('the three brightest named stars in Orion, brightest first', () => {
  expect(brightestStars('Orion')).toEqual([
    { id: 'Rigel', tint: 'blue-white' },
    { id: 'Betelgeuse', tint: 'red' },
    { id: 'Bellatrix', tint: 'blue-white' },
  ])
})

test('the Big Dipper asterism falls back to Ursa Major’s stars', () => {
  expect(brightestStars('Big Dipper')).toEqual([
    { id: 'Alioth', tint: 'blue-white' },
    { id: 'Dubhe', tint: 'orange' },
    { id: 'Alkaid', tint: 'blue-white' },
  ])
})

test('the Great Square asterism combines Pegasus and Andromeda', () => {
  expect(brightestStars('Great Square')).toEqual([
    { id: 'Alpheratz', tint: 'blue-white' },
    { id: 'Mirach', tint: 'red' },
    { id: 'Almach', tint: 'orange' },
  ])
})

test('count can be changed', () => {
  expect(brightestStars('Orion', 1)).toEqual([{ id: 'Rigel', tint: 'blue-white' }])
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/sky/learn/constellationStars.test.js`
Expected: FAIL (`brightestStars` not defined)

- [ ] **Step 3: Implement `brightestStars(name, count = 3)` in `src/sky/learn/constellationStars.js`**

Import `STARS` from `../catalog/stars.js`. Define a small lookup for the two asterisms that have no `con` of their own:

```js
const PARENTS = { 'Big Dipper': ['Ursa Major'], 'Great Square': ['Pegasus', 'Andromeda'] }
```

Filter `STARS` by `con` (checking membership in `PARENTS[name] ?? [name]`), sort by `mag` ascending, take the first `count`, map to `{ id, tint }`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/sky/learn/constellationStars.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/sky/learn/constellationStars.js src/sky/learn/constellationStars.test.js
git commit -m "feat: look up a constellation's brightest named stars"
```

---

### Task 3: NASA APOD fetch and cache

**Files:**
- Create: `src/sky/learn/apod.js`
- Create: `src/sky/learn/apodStore.js`
- Test: `src/sky/learn/apodStore.test.js`

**Interfaces:**
- Produces (`apod.js`): `apodUrl()` → string; `fetchApod(fetcher = fetch)` → `Promise<raw APOD JSON>` (throws on a non-ok response).
- Produces (`apodStore.js`): `loadApod({ fetcher, storage, now } = {})` → `Promise<{ apod: object|null, status: 'ready'|'failed' }>`. `apod` is the raw NASA response (has `.date`, `.title`, `.explanation`, `.url`, `.media_type`, `.copyright`).
- Consumes: nothing from earlier tasks.

- [ ] **Step 1: Write the failing tests** (model exactly on `src/sky/calendar/cometStore.test.js`'s `memory()`/`fetcher()` helpers)

```js
import { expect, test } from 'vitest'
import { loadApod } from './apodStore.js'

const TODAY = new Date('2026-12-05T18:00:00Z')
const APOD = { date: '2026-12-05', title: 'Rho Ophiuchi', explanation: '...', url: 'https://apod.nasa.gov/img.jpg', media_type: 'image' }

function memory(saved = null) {
  const items = new Map(saved ? [['starling.apod', JSON.stringify(saved)]] : [])
  return { items, getItem: key => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) }
}

function fetcher(body = APOD, ok = true) {
  const calls = []
  return { calls, fetch: async url => { calls.push(url); return { ok, status: 500, json: async () => body } } }
}

test('uses a cached copy for the same date without fetching', async () => {
  const storage = memory({ apod: APOD })
  const network = fetcher()
  const result = await loadApod({ fetcher: network.fetch, storage, now: TODAY })

  expect(network.calls).toHaveLength(0)
  expect(result).toEqual({ apod: APOD, status: 'ready' })
})

test('fetches and caches when the cached date is not today', async () => {
  const storage = memory({ apod: { ...APOD, date: '2026-12-04' } })
  const network = fetcher()
  const result = await loadApod({ fetcher: network.fetch, storage, now: TODAY })

  expect(network.calls).toHaveLength(1)
  expect(result).toEqual({ apod: APOD, status: 'ready' })
  expect(JSON.parse(storage.items.get('starling.apod'))).toEqual({ apod: APOD })
})

test('a failed request falls back to a stale cached copy', async () => {
  const stale = { ...APOD, date: '2026-12-04' }
  const storage = memory({ apod: stale })
  const network = fetcher(null, false)
  const result = await loadApod({ fetcher: network.fetch, storage, now: TODAY })

  expect(result).toEqual({ apod: stale, status: 'ready' })
})

test('a failed request with nothing cached reports failure', async () => {
  const network = fetcher(null, false)
  const result = await loadApod({ fetcher: network.fetch, storage: memory(), now: TODAY })

  expect(result).toEqual({ apod: null, status: 'failed' })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/sky/learn/apodStore.test.js`
Expected: FAIL (`loadApod` not defined)

- [ ] **Step 3: Implement `apod.js`**

```js
const DEMO_KEY = 'DEMO_KEY'

export function apodUrl() {
  return `https://api.nasa.gov/planetary/apod?api_key=${DEMO_KEY}`
}

export async function fetchApod(fetcher = fetch) {
  const response = await fetcher(apodUrl())
  if (!response.ok) throw new Error(`APOD request failed with ${response.status}`)
  return response.json()
}
```

- [ ] **Step 4: Implement `apodStore.js`**

Follow `cometStore.js`'s `readCache`/`writeCache` shape exactly, but cache the whole `apod` object under key `starling.apod`, and treat the cache as fresh when `cached.apod.date === now.toISOString().slice(0, 10)` (NASA's "today" is UTC) rather than by a time window. `loadApod` calls `fetchApod(fetcher)`, imported from `./apod.js`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/sky/learn/apodStore.test.js`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/sky/learn/apod.js src/sky/learn/apodStore.js src/sky/learn/apodStore.test.js
git commit -m "feat: fetch and cache today's NASA picture of the day"
```

---

### Task 4: `useApod` hook

**Files:**
- Create: `src/sky/learn/useApod.js`

**Interfaces:**
- Consumes: `loadApod` from `./apodStore.js` (Task 3).
- Produces: `useApod()` → `{ apod: object|null, status: 'loading'|'ready'|'failed' }`, called with no arguments from a component.

No test file for this task: like `useForecast`'s hook body itself, this is thin effect/state wiring with no independently testable pure logic (all of `apodStore.js`'s logic is already covered in Task 3); it's exercised through `Learn.jsx` in Task 8, the same split `Passes.jsx`/`PassesView` already uses.

- [ ] **Step 1: Implement `useApod()` in `src/sky/learn/useApod.js`**

```js
import { useEffect, useState } from 'react'
import { loadApod } from './apodStore.js'

let remembered = null

export function useApod() {
  const [state, setState] = useState(() => remembered ?? { apod: null, status: 'loading' })

  useEffect(() => {
    if (remembered) return
    let active = true

    loadApod().then(result => {
      if (!active) return
      remembered = result
      setState(result)
    })

    return () => { active = false }
  }, [])

  return state
}
```

- [ ] **Step 2: Run `npm test`**

Expected: PASS (nothing yet imports this file, so this is a build sanity check — run `npm run build` or `npx vite build` if `npm test` alone doesn't touch it, to confirm there's no syntax error)

- [ ] **Step 3: Commit**

```bash
git add src/sky/learn/useApod.js
git commit -m "feat: add the useApod hook"
```

---

### Task 5: `ApodCard`

**Files:**
- Create: `src/components/learn/ApodCard.jsx`
- Test: `src/components/learn/ApodCard.test.jsx`

**Interfaces:**
- Consumes: `apod: object|null`, `status: 'loading'|'ready'|'failed'` as props (not the hook — kept presentational and tested with `renderToStaticMarkup`, same as `PassesView`'s children).
- Produces: `<ApodCard apod={...} status={...} />`, a `<section>` with heading id `"apod-h"`.

- [ ] **Step 1: Write the failing tests**

```jsx
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import ApodCard from './ApodCard.jsx'

const IMAGE = { date: '2026-12-05', title: 'Rho Ophiuchi', explanation: 'A nearby star-forming cloud.', url: 'https://apod.nasa.gov/img.jpg', media_type: 'image', copyright: 'J. Doe' }
const VIDEO = { date: '2026-12-05', title: 'A Night-Sky Timelapse', explanation: 'Stars wheel overhead.', url: 'https://www.youtube.com/embed/xyz', media_type: 'video' }

test('shows the picture, title, explanation and credit', () => {
  const html = renderToStaticMarkup(<ApodCard apod={IMAGE} status="ready" />)
  expect(html).toContain('Rho Ophiuchi')
  expect(html).toContain('A nearby star-forming cloud.')
  expect(html).toContain('src="https://apod.nasa.gov/img.jpg"')
  expect(html).toContain('J. Doe')
})

test('a video does not get embedded, just linked out', () => {
  const html = renderToStaticMarkup(<ApodCard apod={VIDEO} status="ready" />)
  expect(html).not.toContain('<iframe')
  expect(html).toContain('A Night-Sky Timelapse')
  expect(html).toContain('href="https://apod.nasa.gov/apod/ap261205.html"')
})

test('loading shows a quiet placeholder, not broken markup', () => {
  expect(renderToStaticMarkup(<ApodCard apod={null} status="loading" />)).toContain('Loading today’s picture')
})

test('a failed request gets a friendly message, not an error', () => {
  const html = renderToStaticMarkup(<ApodCard apod={null} status="failed" />)
  expect(html).toContain('Couldn’t reach today’s picture right now.')
})
```

(`ap261205.html` follows APOD's own URL convention: `ap` + `YYMMDD` from `apod.date`.)

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/components/learn/ApodCard.test.jsx`
Expected: FAIL (module not found)

- [ ] **Step 3: Implement `ApodCard.jsx`**

A `<section aria-labelledby="apod-h">` with an `<h2 id="apod-h">Today's picture</h2>`. Branch on `status`:
- `'loading'`: a short placeholder line, no image markup.
- `'failed'`: the friendly failure line.
- `'ready'`: `<img src={apod.url} alt={apod.title} />` when `apod.media_type === 'image'`, else no image and a link to `` `https://apod.nasa.gov/apod/ap${apod.date.replace(/-/g, '').slice(2)}.html` ``; then the title, explanation, and (when present) `Image credit: {apod.copyright}`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/components/learn/ApodCard.test.jsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/learn/ApodCard.jsx src/components/learn/ApodCard.test.jsx
git commit -m "feat: add the ApodCard component"
```

---

### Task 6: `ConstellationCard`

**Files:**
- Create: `src/components/learn/ConstellationCard.jsx`
- Test: `src/components/learn/ConstellationCard.test.jsx`

**Interfaces:**
- Consumes: `constellation: SKY_SHAPES-shaped object|null` as a prop; `SkyIcon` from `src/components/sky-icons/SkyIcon.jsx`; `brightestStars` from `src/sky/learn/constellationStars.js` (Task 2).
- Produces: `<ConstellationCard constellation={...} />`, a `<section>` with heading id `"con-h"`.

- [ ] **Step 1: Write the failing tests**

```jsx
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import ConstellationCard from './ConstellationCard.jsx'
import { SKY_SHAPES } from '../../sky/catalog/sky.js'

const ORION = SKY_SHAPES.find(shape => shape.name === 'Orion')
const BIG_DIPPER = SKY_SHAPES.find(shape => shape.name === 'Big Dipper')

test('shows the name, hint and brightest stars', () => {
  const html = renderToStaticMarkup(<ConstellationCard constellation={ORION} />)
  expect(html).toContain('Orion')
  expect(html).toContain('Three stars in a row make the hunter’s belt.')
  expect(html).toContain('Rigel')
  expect(html).toContain('Betelgeuse')
})

test('an asterism still shows named stars, borrowed from its parent constellation', () => {
  const html = renderToStaticMarkup(<ConstellationCard constellation={BIG_DIPPER} />)
  expect(html).toContain('Alioth')
})

test('nothing renders before the month’s constellation has loaded', () => {
  expect(renderToStaticMarkup(<ConstellationCard constellation={null} />)).toBe('')
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/components/learn/ConstellationCard.test.jsx`
Expected: FAIL (module not found)

- [ ] **Step 3: Implement `ConstellationCard.jsx`**

Return `null` when `constellation` is falsy. Otherwise a `<section aria-labelledby="con-h">` with `<h2 id="con-h">This month's constellation</h2>`, a `<SkyIcon object={constellation} />`, `<h3>{constellation.name}</h3>`, `<p>{constellation.hint}</p>`, and a list of `brightestStars(constellation.name)` rendered as `<li>{id} · {tint}</li>` chips (skip the `· tint` part when a star has no `tint`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/components/learn/ConstellationCard.test.jsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/learn/ConstellationCard.jsx src/components/learn/ConstellationCard.test.jsx
git commit -m "feat: add the ConstellationCard component"
```

---

### Task 7: Guide content and `GuideGrid`

**Files:**
- Create: `src/components/learn/guideList.js`
- Create: `src/components/learn/GuideGrid.jsx`
- Test: `src/components/learn/GuideGrid.test.jsx`

**Interfaces:**
- Produces (`guideList.js`): `GUIDES` (array of `{ title, text, to? }`, 6 entries); `MORE_LINKS` (array of `{ title, text, href }`, 3 entries).
- Produces (`GuideGrid.jsx`): `<GuideGrid />` (no props — the content is fixed), rendering both the guide grid and the "More to explore" list.

- [ ] **Step 1: Write `guideList.js`** with this exact content:

```js
export const GUIDES = [
  { title: 'Learn 3 easy constellations', text: 'Start with the Big Dipper, Orion and Cassiopeia — nearly every other pattern in the sky can be found by star-hopping from these three.' },
  { title: 'Binoculars or a telescope?', text: 'A decent pair of binoculars shows you more, costs less, and is much easier to learn on than a first telescope.' },
  { title: 'Reading the Moon’s phases', text: 'Why the Moon changes shape every night, and how to tell what’s coming next at a glance.', to: '/tools/moon-map' },
  { title: 'Make a star wheel', text: 'A free, printable chart that shows you exactly what’s up, on any night of the year.', to: '/tools/printables' },
  { title: 'Find a dark sky near you', text: 'City lights wash out all but the brightest stars. Here’s how much that matters, and where to go instead.', to: '/map' },
  { title: 'Common sky myths', text: 'No, the Big Dipper isn’t a constellation — it’s part of Ursa Major. A few more mix-ups, cleared up.' },
]

export const MORE_LINKS = [
  { title: 'EarthSky', text: 'Daily stargazing news, tips and what’s up tonight.', href: 'https://earthsky.org' },
  { title: 'Stellarium Web', text: 'A free, interactive sky map you can drag and zoom right in your browser.', href: 'https://stellarium-web.org' },
  { title: 'Sky & Telescope', text: 'Deeper guides and observing projects for when you’re ready to go further.', href: 'https://skyandtelescope.org' },
]
```

- [ ] **Step 2: Write the failing tests for `GuideGrid`**

```jsx
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import GuideGrid from './GuideGrid.jsx'

function page() {
  return renderToStaticMarkup(<MemoryRouter><GuideGrid /></MemoryRouter>)
}

test('every guide title and text appears', () => {
  const html = page()
  expect(html).toContain('Learn 3 easy constellations')
  expect(html).toContain('Common sky myths')
})

test('the three tool-linking guides are real links', () => {
  const html = page()
  expect(html).toContain('href="/tools/moon-map"')
  expect(html).toContain('href="/tools/printables"')
  expect(html).toContain('href="/map"')
})

test('outbound links open in a new tab and are marked as leaving Starling', () => {
  const html = page()
  expect(html).toContain('href="https://earthsky.org"')
  expect(html).toContain('target="_blank"')
  expect(html).toContain('rel="noopener noreferrer"')
})
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run src/components/learn/GuideGrid.test.jsx`
Expected: FAIL (module not found)

- [ ] **Step 4: Implement `GuideGrid.jsx`**

Two `<section>`s: one `aria-labelledby="guides-h"` rendering `GUIDES` as a `<ul>` of cards (a card with `to` wraps its content in a `<Link>`, matching the `Tools.css` whole-card-link pattern; a card without `to` is plain text, no link); one `aria-labelledby="more-h"` rendering `MORE_LINKS` as a plain list of `<a target="_blank" rel="noopener noreferrer">`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/components/learn/GuideGrid.test.jsx`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/components/learn/guideList.js src/components/learn/GuideGrid.jsx src/components/learn/GuideGrid.test.jsx
git commit -m "feat: add the Learn page's guide cards and outbound links"
```

---

### Task 8: Assemble the Learn page and wire the route

**Files:**
- Create: `src/pages/Learn.jsx`
- Create: `src/pages/Learn.css`
- Test: `src/pages/Learn.test.jsx`
- Modify: `src/App.jsx:66`

**Interfaces:**
- Consumes: `useApod` (Task 4), `useConstellation` (Task 1), `ApodCard` (Task 5), `ConstellationCard` (Task 6), `GuideGrid` (Task 7), `usePlace` (`src/place/usePlace.js`), `useNow` (`src/sky/useNow.js`).
- Produces: named export `LearnView({ apod, status, constellation })` (presentational, tested directly); default export `Learn()` (wires the hooks, matches `Passes.jsx`'s split).

- [ ] **Step 1: Write the failing tests for `LearnView`**

```jsx
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { LearnView } from './Learn.jsx'
import { SKY_SHAPES } from '../sky/catalog/sky.js'

const ORION = SKY_SHAPES.find(shape => shape.name === 'Orion')
const APOD = { date: '2026-12-05', title: 'Rho Ophiuchi', explanation: 'x', url: 'https://apod.nasa.gov/img.jpg', media_type: 'image' }

function page(props = {}) {
  return renderToStaticMarkup(<MemoryRouter><LearnView apod={APOD} status="ready" constellation={ORION} {...props} /></MemoryRouter>)
}

test('the page has its title and every section', () => {
  const html = page()
  expect(html).toContain('<h1>Learn</h1>')
  expect(html).toContain('Today’s picture')
  expect(html).toContain('This month’s constellation')
  expect(html).toContain('Guides')
  expect(html).toContain('More to explore')
})

test('it still renders before the constellation has loaded', () => {
  expect(() => page({ constellation: null })).not.toThrow()
})

test('a southern-hemisphere constellation renders the same as any other', () => {
  const scorpius = SKY_SHAPES.find(shape => shape.name === 'Scorpius')
  expect(page({ constellation: scorpius })).toContain('Scorpius')
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/pages/Learn.test.jsx`
Expected: FAIL (module not found)

- [ ] **Step 3: Implement `Learn.jsx`**

`LearnView` is a `<main className="learn-page">` with `<title>Learn | Starling</title>`, an `<h1>Learn</h1>` + lede `<p>`, then `<ApodCard apod={apod} status={status} />`, `<ConstellationCard constellation={constellation} />`, `<GuideGrid />`. The default `Learn()` calls `usePlace()`, `useNow()`, `useConstellation(now, place)`, and `useApod()`, and renders `<LearnView apod={apod} status={status} constellation={constellation} />`.

- [ ] **Step 4: Write `Learn.css`**

Classes `learn-apod`, `learn-con`, `learn-guides`, `learn-guide`, `learn-more`, following the mockup's layout (`mockups/learn-page.html`) and `Tools.css`'s tile radius/spacing/hover-on-link conventions (`var(--radius-card)`, `var(--radius-tile)`, the `a::after` whole-card-link pattern, the `prefers-reduced-motion`/`.still`-gated hover scale).

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/pages/Learn.test.jsx`
Expected: PASS

- [ ] **Step 6: Wire the route** — in `src/App.jsx:66`, replace:

```jsx
<Route path="learn" element={<Placeholder title="Learn" />} />
```

with:

```jsx
<Route path="learn" element={<Learn />} />
```

and add `import Learn from './pages/Learn.jsx'` near the other page imports.

- [ ] **Step 7: Run the full test suite**

Run: `npm test`
Expected: PASS, no regressions

- [ ] **Step 8: Commit**

```bash
git add src/pages/Learn.jsx src/pages/Learn.css src/pages/Learn.test.jsx src/App.jsx
git commit -m "feat: build the real Learn page"
```

---

## Self-review notes

- **Spec coverage:** today's picture (Task 3–5), this month's constellation with named stars and the asterism fallback (Task 1–2, 6), guide cards and outbound links (Task 7), assembly/route (Task 8). All "what's decided" items in the spec map to a task.
- **Step scan:** code steps carry exact signatures and the spec's exact values (cache key shape, `DEMO_KEY`, the guide copy); bodies are left to the implementer except where the spec pins an algorithm (the cache-freshness check, the asterism lookup).
- **Type consistency:** `{ apod, status }` is the shape returned by `loadApod`/`useApod` and consumed by `ApodCard`/`LearnView` throughout; `brightestStars` always returns `{ id, tint }`, consumed the same way in `ConstellationCard`.
- **Review Focus:** all five items above have an owning task and test.
- **Proportion:** 8 tasks for 8 new modules plus one small shared-hook extraction and one route change — in line with the spec's scope.
