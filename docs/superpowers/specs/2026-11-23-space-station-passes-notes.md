# Space station passes: prep notes

Status: brainstorming resumed 2026-11-26. Not an approved design yet. Next step: the user's corrections to the draft under "Draft shown to the user", then the written plan, then mockups.



## Decided

- **Where it lives:** its own tool page under Tools (`/tools`, currently a placeholder). Same reasoning as the aurora tool: passes are short-term, so they don't belong on the 12-month Calendar.
- **Tonight's role:** Tonight's "Up tonight" mentions a bright pass when there is one tonight, linking to the tool. Tonight stays about the whole sky.
- **Who it's for:** "the nerds who are curious", the people who want to step outside and watch the station go over.
- **Not on the Calendar.** A calendar that's full this week and empty after looks broken.
- **Objects (2026-11-26):** the ISS, Tiangong and Hubble. The user chose to include Hubble after hearing it's faint (about a Big Dipper star), low, and only visible below about 43° latitude.
- **Layout (2026-11-26):** option A, "next pass first": a big card for the next visible pass with one drawing of its path and plain-word steps, then a list of the rest of the week below; tapping a row shows that pass in the big card. (Rejected: a card with a drawing for every pass, which is repetitive; a plain list only, which is the least special.)
- **Process (2026-11-26):** the user wants a written plan to approve, then mockups. Use reference sites and apps.



## Proposed, not yet confirmed

- **Which objects:** the two crewed stations, the ISS and China's Tiangong. Both are bright and easy to spot.
- **Left out:** Starlink "trains" are too unpredictable to forecast well. Hubble is possible later.
- **Page content:** a list of the next 7–10 days of visible passes. Each pass shows its start time, where it appears and disappears (compass words), how high it gets (fists, per the accessibility rules), how long it lasts and how bright it is.
- **Sky path drawing:** probably one per pass.



## Draft shown to the user (2026-11-26, awaiting corrections)

All Claude's proposals except the objects and layout:

- Hubble is a "harder to spot" bonus catch, listed only when it's visible from the visitor's place.
- No brightness cutoff: list every pass that's sunlit, in a dark sky (Sun below −6°) and at least 1 fist high. Brightness in everyday comparisons: "Brighter than any star", "As bright as the brightest stars", "Like a Big Dipper star, easy to miss".
- Passes peaking under 2 fists get "Low: find an open view to the [direction]."
- The next 7 days.
- "Clouds likely" per pass, from Tonight's existing 7-night forecast.
- Steps say "fades out" when the station enters Earth's shadow mid-sky.
- An empty state that says why (daylight-only week, too far north for Tiangong or Hubble).
- Tonight's Up tonight line: "The ISS flies over at 6:42pm. Very bright!", linking to the tool.
- Tile scene: the station gliding over Starling's hills.
- Out: reminders (need a server), Starlink.

Text sketch: a "Next pass" card (station, day and time, "in 2 hours", path drawing, brightness and length, three timed steps), then the list grouped Tonight / Tomorrow / date, each row with time, station, brightness word, height in fists and notes.



## Constraints

- **Predictions only reach a few days ahead,** a week at best. The orbit changes with air drag and engine burns, so the orbit data has to be refreshed about daily.
- **What counts as visible:** the station is sunlit while the observer's sky is dark (Sun below about −6°), and it climbs at least about 10° up. In practice that's within a couple of hours of dusk or dawn, and a pass lasts 2–6 minutes.
- **Some weeks have none.** With a dark-sky requirement, some stretches have no visible passes at all, so the page needs an empty state that explains why ("The station passes over only in daylight this week…").
- **Accessibility first:** use plain words, give every drawing a text version, don't rely on color alone, make touch targets at least 44px, and support keyboard and screen readers.



## Data and math (to verify when we start)

- **Orbit data:** CelesTrak's public data API, one object per request:
  - `https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=json` (ISS)
  - `CATNR=48274` (Tiangong's Tianhe core module; check this number)
- **CelesTrak's rules:** don't download the same data more often than it updates, or they block the address. Read their current usage policy before building.
- **CORS works (checked 2026-11-26):** CelesTrak sends `access-control-allow-origin: *`, so the browser can fetch it directly. Numbers checked: 25544 = ISS (ZARYA), 48274 = CSS (TIANHE), 20580 = HST (Hubble, 28.5° orbit tilt, about 500 km up).
- **Pass math:** the standard SGP4 orbit model, via the `satellite.js` library (MIT license). It would be the first new runtime library since astronomy-engine.
- **Whether the station is lit:** work out whether it's in Earth's shadow from the Sun's position, using astronomy-engine.
- **Brightness:** estimate it from the station's standard brightness, its distance, and the Sun–station–observer angle. Check the standard value and the formula against Heavens-Above before trusting them.
- **Checking results:** compare a week of computed passes for Kansas City with Heavens-Above or NASA's Spot the Station.



## Reuse from comets

The comet feature already has the fetch, cache and store pattern this needs:

- `src/sky/calendar/cometStore.js` handles the fetch, keeps a localStorage cache with a freshness window, and falls back to the old copy when a fetch fails. The empty-response check counts as a failure.
- `src/sky/calendar/useComets.js` starts the load once and shares it through `useSyncExternalStore`.
- The tests in `cometStore.test.js` inject `fetcher` and `storage`, so nothing hits the network.

Station data should get a shorter freshness window than comets' 24 hours, about 12 hours (to confirm against CelesTrak's update schedule).



## Still open

1. ~~The Tools page~~ (built 2026-11-26).
2. ~~Objects~~ (decided: ISS, Tiangong, Hubble).
3. ~~Pass list layout~~ (decided: A, next pass first, one path drawing).
4. **Faint passes:** proposed no cutoff (see the draft); awaiting the user.
5. **Wording in Up tonight:** proposed in the draft; awaiting the user.
6. **Alerts:** "remind me" notifications need a back-end, so they're out of scope for now.
