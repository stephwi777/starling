# Learn page — design

## Intent

Build the real `/learn` page (currently a `<Placeholder>`). The user described it as "a fun learn/explore tool" — not a blog, not a full course. It replaces the Home page's existing promise ("the picture of the day, constellations and friendly guides" in About.jsx; the Home door already deep-links here keyed to the month's constellation).

## Goals

- Show today's NASA APOD (Astronomy Picture of the Day).
- Show this month's constellation (the same one the Home door points to), with enough detail to actually find it in the sky.
- Offer a handful of short, friendly guide topics — some original, some pointing into tools Starling already has (star wheel, Moon map, dark-sky map) — plus a short, clearly-marked list of a few outside sites for people who want to go deeper.
- Feel like it belongs next to Tonight, Calendar, Map and Tools: same tokens, same card/tile language, same accessibility bar (44px targets, text equivalents for every visual, works with keyboard/screen reader/200% zoom — see `accessibility-first`).

## Non-goals / anti-goals

- No APOD archive/browsing — only today's picture, per the user.
- No constellation browser for all 88 — only this month's, per the user.
- No new "article" sub-pages for the original guide cards (*Learn 3 easy constellations*, *Binoculars or a telescope?*, *Common sky myths*). The card's text **is** the whole guide — short enough to read in the card, no click-through. Keeping this small is what keeps the page "fun," not a content-management project.
- No accounts, bookmarking, or personalization beyond the existing location (used only for month → constellation, same as the Home door).
- Anti-goal: this must not turn into a generic link dump or a copy of another site's layout (the user has explicitly disliked that elsewhere — see `visual-direction`, `reference-sites`).

## Constraints

- Must match the approved mockup (`mockups/learn-page.html`), which the user reviewed and approved as-is: three sections in this order — **Today's picture**, **This month's constellation**, **Guides** (card grid), then **More to explore** (short outbound list).
- Use existing design tokens/components only (`src/styles/theme.css`, `Card`, `IconWell`, the `.tool`/`.tool-grid` tile language from `Tools.css`) — no new palette.
- Reuse existing data instead of inventing new catalogs:
  - `monthConstellation(now, place)` from `src/sky/monthConstellation.js` (same call the Home door already makes) picks the constellation.
  - Its shape/line data comes from `SKY_SHAPES` (`src/sky/catalog/sky.js`) — the same source `SkyIcon` already renders from, so the constellation art should reuse `SkyIcon` or the same drawing approach rather than a new renderer.
  - Its named stars come from `STARS` (`src/sky/catalog/stars.js`), filtered by `con` and sorted by `mag`, picking the 2–3 brightest — this is computed, not hand-written. Two of the twelve names in `monthConstellation.js` are asterisms, not official constellations (`Big Dipper` → part of Ursa Major; `Great Square` → the four corner stars of Pegasus and Andromeda), and no `STARS` entry has `con: 'Big Dipper'` or `con: 'Great Square'`. For those two months, filter by the asterism's parent constellation(s) instead (a small 2-entry lookup, e.g. `{ 'Big Dipper': ['Ursa Major'], 'Great Square': ['Pegasus', 'Andromeda'] }`) so the star-chip row is never empty.
- NASA APOD needs an API key. Default to the public `DEMO_KEY` (30 req/hr, 50/day per IP — plenty for this site's traffic); no setup required. The user can swap in a free personal key from api.nasa.gov later with a one-line change.
- Cache today's APOD response in localStorage (same pattern as `src/sky/calendar/cometStore.js`: `{ ...data, fetchedAt }`, keyed by date, `storage ?? globalThis.localStorage` for testability) so a revisit the same day doesn't refetch.
- Loading/error state follows the existing `status: 'loading' | 'ready' | 'failed'` convention from `src/sky/useForecast.js`, not a new pattern. On failure, show a short friendly message, not a broken image — never a raw error.
- APOD's `media_type` is sometimes `"video"` (not an image). When that happens, don't embed anything (no iframe) — show the credit/title with a plain link out to apod.nasa.gov for that date. This is a builder call, flagged as such.
- External links (the three "More to explore" entries, and the APOD credit link) open in a new tab with `rel="noopener noreferrer"`, and are visually/semantically distinct from internal links (the mockup's arrow (↗) marker) so it's clear they leave Starling.
- Respect `prefers-reduced-motion` / the site's `.still` class for any entrance animation, same as `Tools.css`.

## Approaches considered

1. **Single long article page** — rejected: buries the two live, daily-changing features (APOD, constellation) under static text, and doesn't fit "fun learn/explore tool."
2. **Pure tile hub** (everything, including APOD and the constellation, behind a click like Tools) — rejected: hides the things people land on Learn *for*; APOD and the constellation should be visible immediately, not one tap away.
3. **Hybrid** (chosen): APOD and this month's constellation shown inline and large at the top (the "fresh" content), a card grid of guide topics below (the open-ended, growable content), and a short plain list of outbound links at the very bottom. Matches how Tonight and Map already separate "shown now" from "link to go deeper," and matches the approved mockup.

## What's decided

- Page structure and visual language: per `mockups/learn-page.html`, approved by the user without changes.
- Section order: Today's picture → This month's constellation → Guides → More to explore.
- Guide card content (6 cards): *Learn 3 easy constellations*, *Binoculars or a telescope?*, *Reading the Moon's phases* (→ `/tools/moon-map`), *Make a star wheel* (→ `/tools/printables`), *Find a dark sky near you* (→ `/map`), *Common sky myths*. Exact copy can be refined by the builder but the topics and the three tool-linking cards are fixed.
- Outbound list (3 entries): EarthSky, Stellarium Web, Sky & Telescope — exact one-line descriptions are the builder's call.
- NASA DEMO_KEY as the default, swappable later.

## What's left to the builder

- Exact component/file layout (e.g. `src/pages/Learn.jsx` + `Learn.css`, plus a small `src/sky/apod.js` or similar for the fetch/cache, following `cometStore.js`'s shape).
- ~~The per-constellation "how to find it" short blurb~~ — not new copy after all: every one of the twelve names already has a one-line hint in `HINTS` (`src/sky/catalog/hints.js`, e.g. Orion: "Three stars in a row make the hunter's belt."), and `SKY_SHAPES` already exposes it as `.hint` on each shape object (`src/sky/catalog/sky.js:82`). Use `constellation.hint` directly; no new writing needed here.
- Exact guide card copy (one line each) and the three outbound link descriptions.
- Whether to show "best viewing time" copy for the constellation (the mockup shows "Best after 9pm" as a sample meta line) — only if it can be computed reasonably from existing sky data; otherwise drop it rather than fake it.
- Test coverage, following the project's existing per-module `.test.js`/`.test.jsx` convention.
- Route wiring: replace `<Route path="learn" element={<Placeholder title="Learn" />} />` in `src/App.jsx` with the real page; no other routes change.
