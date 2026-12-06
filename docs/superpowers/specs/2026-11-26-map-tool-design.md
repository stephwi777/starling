# Sky map: design

Date: started 2026-11-26, written 2026-12-02. Status: **approved by the user on 2026-12-02.** Next: mockups in `mockups/tool-map.html` settle the look, then a build plan per step.

Tools page tile: `map`, "Sky map", "Dark places, light pollution, clouds and the aurora on one map." The tile opens `/map`, Starling's Map page (roadmap Phase 6) and the header's "Map" link, not a `/tools/...` page. The Home door "Find dark skies: Parks and observatories near you" also opens it.



## Why

The user calls it the "ultimate map" and one of the most important, detailed tools on the site. A person opens it to answer one question: **where should I go for my stargazing trip?**

To answer that, the map shows three things together:

1. **Light pollution:** how bright the sky is anywhere in the world.
2. **Places to go:** every stargazing place around the globe, with the ones near you first when your location is on.
3. **The aurora:** a line on nights it could reach you (see "Aurora").

Clouds join later as a fourth layer (the Live cloud satellite tool was merged in; see its own design).

Who it's for: mostly hobbyists and beginners planning an evening out, who need plain words ("you'd see the Milky Way easily") rather than numbers. Advanced mode adds the numbers experienced observers look for.



## Decided with the user

- **Purpose:** "where should I go for my stargazing trip" (2026-11-26).
- **Build order:** the base map first, then each layer added one at a time (2026-11-26).
- **Which places count** (2026-11-26):
  - **A, now:** certified DarkSky International places.
  - **B, now:** public parks, campgrounds and viewpoints in dark areas, shown as a different kind of place with "Check it's open at night before you go."
  - **C, later:** spots recommended by stargazers, like EarthSky's community map. Needs accounts and a back-end (Phase 7). **Keep C in every later plan.**
- **Layout** (2026-12-02): the user rejected boxed page layouts (`mockups/tool-map-layouts.html`) and asked for **the majority of the screen to be the full map, with menus that open and close**. They shared lightpollutionmap.app as layout inspiration only, not style. From the clickable round (`mockups/tool-map-fullscreen.html`) they picked **layout 1, the side panel**, as "a good start", and agreed with the playback: no-location state, clouds in the panel and along the bottom, footer below the map.
- **No important place missed** (2026-12-02): the user named Stacy Park (Olivette, near St. Louis) as an example. It's a DarkSky-certified *Urban* Night Sky Place with monthly public telescope nights by the St. Louis Astronomical Society, under a bright suburban sky. So the map **never hides a place for being bright**, and club star nights count.
- **Public star nights** (2026-12-02):
  - **a, now:** a hand-written line on the place ("Free public telescope nights about once a month with the St. Louis Astronomical Society") with a link to the club.
  - **c, now:** a "Find star parties near you" link to NASA's Night Sky Network event search.
  - **b, later:** real upcoming dates pulled from the Night Sky Network, only with their permission; dates could then show on the Calendar too.
- **Look** (2026-12-03): the user liked the calm, readable look of the first full-screen mockup (`mockups/tool-map-fullscreen.html?v=1`) and picked it as the default: **the calm base map** (deep night colors, no road lines, only towns, cities, states and countries labeled, in bigger bold type) **with NASA's bright night lights** under a soft violet tint. Toggles in the Layers menu switch to the **Darkness steps** view (colors "1b") and turn **Roads** on.
- **How it's built** (2026-12-02): option 1, MapLibre with OpenFreeMap's base map restyled in Starling's colors, and our own light pollution pictures from the 2016 World Atlas (non-commercial license).



## Goals

- The answer comes first: one plain sentence naming the nearest good place, before anyone has to read the map.
- The map fills the screen and stays the star; panels open and close around it.
- Every stargazing place in the world is on it, with honest words about how dark each one is.
- Click anywhere to learn how dark that spot is.
- Picking a place shows what you'd see there tonight and how to get there.
- Accessibility first: everything on the map is also in words and lists, so nobody needs the map itself to get the answer.



## Non-goals

- No driving times or routes. That needs a paid routing service. Distances are straight-line ("as the crow flies"), and "Get directions" hands off to the visitor's own maps app.
- No user accounts, reviews, photos or submissions (that's C, later).
- No live star party dates yet (that's b, later).
- No weather beyond clouds (no wind, rain radar or temperature layers).
- No 3D terrain, satellite photos or street view.
- No light pollution history or "compare years" slider.



## Anti-goals

- **Looking like lightpollutionmap.app:** glassy rounded boxes with light borders, a crowded icon row, rainbow scale, too much information at once. The user strongly dislikes that look; only its layout idea and the *kind* of information (darkness number, Milky Way, stars you can see, a plain description) are borrowed.
- **Rainbow or red/green light pollution colors.** They clash with Starling and fail people with color blindness.
- **Ads, pop-ups or a busy map** (Dark Site Finder is buried in ads).
- **A map you need to read to get the answer.** If the sentence and list don't answer "where should I go?", the page failed even if the map works.
- **Hiding close, bright places** like Stacy Park because they aren't "dark".
- **Calling our classes "Bortle".** Bortle is a scale judged by eye; ours is calculated from satellite data. Advanced mode may say "about Bortle 8".



## Approaches considered

1. **MapLibre with OpenFreeMap's base map, restyled (picked by the user).** No account, key or monthly limit, commercial use allowed, and every road and label can be colored in Starling's palette. Costs: OpenFreeMap is volunteer-run with no uptime promise (fallback: option 3); MapLibre draws map shapes on a canvas that screen readers can't see, so places are real HTML buttons and every place is also in the panel's list.
2. **Leaflet with ready-made dark map pictures.** Simpler and more accessible out of the box (the mockups use it), but every usable dark style has a catch: CARTO needs a key visible in the site's code and forbids proxying, Stadia's free plan is non-commercial only, and OpenStreetMap's own pictures are light and can't be recolored. Starling would be stuck with someone else's colors.
3. **MapLibre with a base map we host ourselves (Protomaps).** Total control, no dependency. A world map zoomed to town level is several gigabytes; GitHub Pages can hold a zoomed-out world (about 50 MB, zoom 6), anything deeper needs Cloudflare storage. Kept as the backup for option 1.

Light pollution pictures for all three: the 2016 World Atlas of artificial night sky brightness (Falchi et al.), turned into map pictures once and hosted by Starling. It measures how bright the *sky* is, which is the question. Costs: non-commercial license, 2014 data. NASA's night-lights pictures (free for any use, newer) show light seen from space rather than sky brightness, so they're the fallback.



## How it works

### The page

```
┌ Starling header (Tonight · Calendar · Map · Learn · Tools) ─────────┐
│┌ Sky map            ✕ ┐                                 [≋ Layers]  │
││ ⌕ Search a place     │                                             │
││ ┌ The nearest dark ┐ │              full-screen map                │
││ │ sky is Hawn State│ │                                             │
││ │ Park, 55 mi south│ │       ★ certified   ○ park or viewpoint     │
││ └──────────────────┘ │       ⌂ observatory  ● home                 │
││ Stargazing places    │                                             │
││  near you (list)     │                                             │
││ Observatories and    │                                             │
││  planetariums        │                                             │
││ Find star parties ↗  │                                             │
││ Suggest a place      │                                             │
│└──────────────────────┘ [How bright the sky is ▭▭▭▭▭]      [+][−]  │
└─────────────────────────────────────────────────────────────────────┘
  footer (below the map; the map itself never scrolls away)
```

- **The map fills the screen** under the site header: height is the window minus the header. The footer sits below; scrolling the page reaches it, but the map never scrolls inside the page.
- **Side panel (left, about 370 px wide, solid `--high` fill, about 22 px corners, soft shadow for lift, no border, no glass).** Opens on load on wide screens. ✕ closes it; a "Places near you" button in the same corner opens it again. Its views:
  1. **List view:** search, the answer sentence, "Stargazing places near you", "Observatories and planetariums", a "Find star parties near you" link (Night Sky Network) and a quiet "Suggest a place" link (Contact page with the topic set to suggestion).
  2. **Place view:** a teal back arrow "All places", then the place's details (below).
  3. **This spot view:** for a click on empty map (below).
- **Layers button (top right)** opens a small menu: the layer switches, the light pollution scale with words, and a key to the marker shapes. Escape or the button closes it.
- **Light pollution scale chip (bottom left, beside the panel)** whenever light pollution is on: a simple "Night lights seen from space" bar in the Night lights view, the 9 steps in the Darkness steps view.
- **Zoom buttons (bottom right)** and a "Back to my place" button. Credits in the bottom-right corner, small, as the licenses require.

### Phones (under 700 px)

The panel becomes a **bottom sheet** that starts small (just the answer sentence) so the map shows first, and grows to about 70% of the screen with its handle button. Layers stays top right. The scale chip moves into the Layers menu. Zoom buttons hide (pinch to zoom).

### The answer sentence

In Starling's warm plain voice, at the top of the list view.

| Situation | Example |
|---|---|
| Place set, a dark place within reach | "The nearest dark sky is Hawn State Park, 55 miles south." Second line: "Your sky in St. Louis is bright (8 of 9), so you'll see about 200 stars and no Milky Way. At Hawn you'd see it easily." |
| Place set, already dark at home | "Your sky is already dark (3 of 9)! The Milky Way should be easy to see from home." |
| Place set, nothing dark within 300 miles | "The nearest dark sky is far away: Big Bend, 410 miles west. Closer to home, try Stacy Park's public telescope nights." (names the nearest place with star nights if there is one) |
| No place set | No sentence. "Set your location to see places near you" with the site's usual location button. The map opens on a world view; search still works. |

"Dark" here means 4 or less on Starling's light pollution scale (Claude's call). The nearest place is chosen by straight-line distance among certified places and parks (A and B) that are dark; certified places win ties.

### Places in the list

**"Stargazing places near you"**: every place within 300 miles (Claude's call), nearest first, never filtered by darkness. Each row: shape icon in a well, name, kind and distance with a compass word ("State park · 55 mi south"), and a light pollution pill in words ("Dark", "Bright"). Places with public star nights get a small "Star nights" tag. The list shows the 12 nearest, then "Show more".

**"Observatories and planetariums"**: the nearest 5, then "Show more".

Choosing a row (or a marker) opens the place view, highlights the marker and moves the map to it (no fly animation with reduced motion).

### Place view

- Name, kind, distance and direction.
- Facts in small tiles, in words first:
  - Light pollution: "Dark" with "3 of 9".
  - Milky Way: "Easy to see" / "Faint" / "Not visible".
  - Stars you can see: "About 2,500".
  - Clouds tonight: "Clear from 9pm" (Open-Meteo, reusing Tonight's clear rule in `src/sky/best.js`).
  - Moon: "Sets 11:40pm" (astronomy-engine, as Tonight).
  - Fully dark from: "6:12pm".
- Star nights line, if the place has one (hand-written, a).
- "Check it's open at night before you go." for parks, campgrounds and viewpoints (B).
- Buttons: **Get directions** (beak yellow; opens the visitor's maps app with only the destination, never their location) and **Website** (the place's own site, or its DarkSky page for certified places).
- Advanced mode adds: about-Bortle number, sky brightness in mag/arcsec², coordinates, and the certification year for certified places.

### This spot view

A click (or Enter on the focused map) on empty map drops a cream pin and shows "This spot": coordinates, distance from home, light pollution in words and number, Milky Way, stars you can see and clouds tonight, plus "Not a known place. Make sure it's somewhere you're allowed to be at night." Back returns to the list.

### Markers

Shape tells the kind, never color alone:

| Kind | Marker | Example |
|---|---|---|
| Certified dark-sky place (all DarkSky kinds: park, reserve, sanctuary, community, urban night sky place) | teal star | Stacy Park, Hidden Lake |
| Park, campground or viewpoint in a dark area (B) | lavender ring | Hawn State Park |
| Observatory or planetarium | bronze rounded square with a dome | |
| Home | beak-yellow dot | |
| This spot | cream pin | |

Markers are real buttons named "Hawn State Park, state park, dark, 55 miles south". When zoomed out, nearby markers group into a numbered bubble ("12 places") that zooms in when chosen. At world zoom only certified places show, so the map isn't a carpet of rings.

### Layers

| Layer | Starts | What it shows | Notes |
|---|---|---|---|
| Light pollution | on | two views, picked in the Layers menu: **Night lights** (default: NASA's night-lights picture, bright, under a soft violet tint) and **Darkness steps** (our 9-step pictures) | see "Look" and the scale below |
| Roads | off | highways and main roads | the calm map has no road lines by default (user, 2026-12-03) |
| Stargazing places | on | A and B markers | |
| Observatories | on | observatory and planetarium markers | |
| Clouds | off | satellite, then forecast clouds | designed in `2026-11-26-satellite-tool-design.md`; see "Clouds" below |

Each switch is a real switch with its name and a short note ("How bright the sky is"). Layer order on the map: base map, light pollution, clouds, markers, labels.

### Light pollution scale

Starling's own 9-step scale, where **higher means more light** ("8 of 9" reads as "lots of light pollution"). Named "Light pollution" on the page.

| Step | Word | Milky Way | Stars you can see (roughly) | Sky brightness (mag/arcsec²) | about Bortle |
|---|---|---|---|---|---|
| 1 | Darkest | Stunning | over 5,000 | 21.99 and darker | 1 |
| 2 | Very dark | Stunning | about 4,000 | 21.89–21.99 | 2 |
| 3 | Dark | Easy to see | about 2,500 | 21.69–21.89 | 3 |
| 4 | Fairly dark | Easy to see | about 1,500 | 20.49–21.69 | 4 |
| 5 | In between | Faint | about 1,000 | 19.50–20.49 | 5 |
| 6 | Suburban | Very faint | about 600 | 18.94–19.50 | 6 |
| 7 | Bright | Not visible | about 400 | 18.38–18.94 | 7 |
| 8 | City | Not visible | about 200 | 17.80–18.38 | 8 |
| 9 | Very bright | Not visible | under 100 | brighter than 17.80 | 9 |

Claude's call; the builder checks the thresholds and star counts against published Bortle/SQM tables before launch, and the "How the scale works" note explains it in plain words. Total sky brightness = Falchi artificial brightness + natural 0.171 mcd/m², converted with mag/arcsec² = 12.58 − 2.5 · log10(L in cd/m²).

Colors (picked 2026-12-03, "1b clearer dark steps" in `mockups/tool-map.html`): violet to moon cream, `#2b2a72`, `#3a3392`, `#5244ac`, `#6e58bc`, `#8f6fc2`, `#b98aa8`, `#e2b484`, `#f6ead0` for steps 2–9 (step 1 shows the base map), drawn at opacities 135, 175, 205, 222, 232, 236, 240, 244 out of 255 so the darker steps stay tellable apart. Pills and the scale show the colors as they look on the map. The steps are computed from the atlas whichever view is showing, so the answer sentence, pills and "This spot" always work. The tiles are gray, not colored: each pixel's gray value is the step times 25, and the browser paints it in the 9 colors above (red light tints them red). "This spot" and home read the step back from the tile's pixel (same-site pictures, so the browser allows it); a missing tile gives no step. Place steps come from the same pixel rule, so a place's pill always matches the map under it.

### Aurora

Replaced on 2026-12-05 by an aurora line in the "Your sky in …" box, shown only on nights the aurora could reach home. See `2026-12-05-sky-map-aurora-line-design.md`.

### Clouds

Designed in its own spec. On the full-screen map, its pieces go here (Sky map's call, to confirm with the satellite session):

- Its **answer sentence** replaces the darkness sentence at the top of the panel's list view while clouds are on ("Cloudy here until about 1am. Clear and dark at Hawn State Park from 11pm.").
- Its **timeline** sits along the bottom of the map, between the panel and the zoom buttons, in a solid bar; on phones it sits just above the bottom sheet.
- Its **text table** goes in the panel under the sentence.
- Clear places change marker shape (filled), as that spec says.

### Search

One box for both towns (Open-Meteo geocoding, already used by the location window) and our own places (by name, searched in the browser). Choosing a town moves the map there without changing the visitor's saved place; choosing a place opens its place view.

### Links into the map

Addresses the builder supports (Claude's call):

- `/map` (default)
- `/map?layers=clouds` (turns layers on; used by Tonight)
- `/map?place=<id>` (opens a place)
- `/map?at=<lat>,<lon>,<zoom>` (opens a view)

The address updates as layers or places change, so a link can be shared. It never contains the visitor's home location.

### Units

Miles when the saved place is in the US, UK, Liberia or Myanmar, kilometers elsewhere (matches the clouds spec). No units setting yet.



## Places data

All place data is prepared ahead of time by scripts (like `scripts/build-catalog.mjs`) and shipped as static files. **Nothing is looked up live from Overpass or DarkSky by visitors.**

| Kind | Source | How |
|---|---|---|
| Certified places (A) | Wikidata (CC0) as a seed (about 180 tagged), the GFZ 2024 International Dark Sky Places boundaries (CC BY 4.0), and DarkSky's public pages for facts only | `places-certified.json`: id, name, DarkSky kind, coordinates, country, certification year, DarkSky page link, own website. Facts only: no descriptions, photos or logos copied. Checked by hand against DarkSky's full list (all kinds, including urban night sky places and communities) |
| Parks, campgrounds, viewpoints (B) | OpenStreetMap (ODbL): `boundary=national_park`, `boundary=protected_area` and `leisure=nature_reserve` (national, state and provincial parks and reserves), `tourism=camp_site`, `tourism=viewpoint`, and `leisure=park` only when at least 20 hectares (about 50 acres), so village playgrounds and pocket parks never become the answer (Claude's call). Named, not `access=private` or `access=no` | Kept only where our light pollution step is 4 or less. **Starts with the US and Canada (user, 2026-12-02); more regions are added over time without code changes.** Now covers the US, Canada, Great Britain, Ireland (including Northern Ireland), Australia and New Zealand (2026-12-06). Split into region files loaded as the map moves (builder's choice of split). Refreshed every month or two by a script the user runs by hand, from regional extracts rather than the public Overpass server. `node scripts/build-osm-places.mjs` refreshes every region; `--fetch a,b` downloads only those regions; `--fixes-only` rebuilds from the saved downloads without fetching. After a refresh, run `npm run places-links` (checks websites) and then `--fixes-only` again so dead links are dropped |
| Observatories and planetariums | OpenStreetMap, `man_made=observatory` (excluding weather and radio where tagged) and `amenity=planetarium` | Same pipeline. Shown with "Check visiting hours", since many research observatories aren't open to the public |
| Star nights (a) | Hand-written per place, checked against the club's own site | A `starNights` line and club link on the place, with a "checked" date; lines older than a year are hidden until rechecked |
| Light pollution step for every place | Our light pollution pictures | Added by the script, so lists never wait on the map |

**Completeness check before launch** (from the user's Stacy Park example): for test cities (St. Louis first, then a few others in different countries), compare our list with DarkSky's list for that region, local "where to stargaze" guides (for St. Louis: St. Louis Magazine's guide), and local astronomy clubs' observing sites (Night Sky Network club pages). Missing places get added by hand. The "Suggest a place" link catches the rest until C exists.



## Data sources and licenses

Researched 2026-11-26 (full notes in the shared session notes, `map-tool-licenses.md`). Not legal advice; anything marked uncertain is rechecked before launch.

| What | Source | License and credit | Limits and notes |
|---|---|---|---|
| Base map | OpenFreeMap vector tiles, its "Dark" style edited into Starling's colors and kept in the repo | Commercial use allowed. Credit "OpenFreeMap © OpenMapTiles Data from OpenStreetMap" | No key, no quota, CORS `*`, no uptime promise. Backup: Protomaps PMTiles self-hosted |
| Map software | MapLibre GL JS 6.x | BSD-3 | About 300 KB gzipped; load it only on `/map` so other pages stay fast. Needs the user's OK to install |
| Light pollution | Falchi et al. 2016, World Atlas of Artificial Night Sky Brightness (GFZ, DOI 10.5880/GFZ.1.4.2016.001) | **CC BY-NC 4.0: non-commercial only.** Cite Falchi et al. 2016, Science Advances, plus the DOI | 2.9 GB GeoTIFF. It arrived 2026-12-06 as a direct download from GFZ's landing page (no form). Built once into gray step tiles, zoom 0–7, in `public/light` (13.2 MB, 21,845 files), hosted with the site. `npm run light-tiles` makes them from the unzipped atlas, which is kept outside the repo (`--atlas <path>` points at it). Data from 2014; the page says so. If Starling ever has ads or paid features, this layer must change |
| Night lights view (default look) | NASA Black Marble via GIBS (`VIIRS_Black_Marble`, 2016) | CC0; GIBS acknowledgement requested; don't imply NASA endorsement | Max zoom 8 (blurs when zoomed in closer), CORS `*`, sent with `no-store` so browsers don't cache it. Shows light seen from space, not sky brightness, so it never supplies the steps. Tinted by drawing each tile with a "screen" blend of `rgb(36 31 94 / 0.55)` (red-light version tints dark red) |
| Certified places | Wikidata; GFZ 2024 IDSP boundaries (DOI 10.5880/GFZ.1.4.2024.005); DarkSky public pages | Wikidata CC0; GFZ CC BY 4.0 (cite Spinner et al. 2024); DarkSky facts only with links back | **DarkSky's terms page blocked automated reading.** The user sends DarkSky a short permission email (Claude drafts it); certified places go live without waiting for the reply, using facts only (user, 2026-12-02) |
| Parks, campgrounds, viewpoints, observatories, planetariums | OpenStreetMap | ODbL. "© OpenStreetMap contributors" linked to openstreetmap.org/copyright, on the map and next to the lists | Built by script from extracts; never live Overpass (its public server forbids acting as an app's back-end and was overloaded when tested) |
| Clouds tonight at a place | Open-Meteo forecast | CC BY 4.0, "Weather data by Open-Meteo.com"; free tier non-commercial | Fetched only for the place being viewed |
| Moon, darkness times | astronomy-engine (local) | MIT | No network |
| Aurora | NOAA SWPC OVATION JSON | US Government work, public domain; show the forecast time; no NOAA logo or implied endorsement | CORS `*`, about 150 KB gzipped, regenerated about every 5 minutes. NOAA's own view line was retired May 2026; Starling's lines are labeled estimates |
| Clouds layer | See the clouds spec (NOAA nowCOAST, Open-Meteo) | | |
| Town search | Open-Meteo geocoding | CC BY 4.0 | Already used by the location window |
| Star parties link (c) | NASA Night Sky Network event search (link only) | Linking is fine. Showing their dates (b, later) needs permission; their terms couldn't be found | |

Rejected: lightpollutionmap.info tiles and David Lorenz's 2025 atlas (no license; permission needed), CARTO (key in the page, no proxying), Stadia and MapTiler free plans (non-commercial, quotas), RainViewer (satellite pictures ended January 2026), EarthSky's place list (their copyright; reference only).

All credits also go on the Credits page.



## Accessibility

Checked against Starling's accessibility-first list:

- **Every visual has a text equivalent:** the answer sentence, the lists, the place and spot views, and words on the scale. Nobody needs to read the map to get the answer.
- **Nothing relies on color alone:** marker shapes, words on every light pollution pill, ticks and switch positions on layers, the aurora and clouds labeled in words.
- **Keyboard:** order is panel (search, sentence, lists, links), then Layers, then the map, then zoom and "Back to my place". Markers are buttons. The map pans with arrow keys and zooms with + and −; Enter on the focused map shows "This spot" for its center. Opening a place moves focus to its back arrow; going back returns focus to the row that was chosen. Escape closes the Layers menu.
- **Screen readers:** the map region is named "Map of stargazing places and light pollution"; markers have full names; panel view changes are announced politely.
- **Touch targets** at least 44 px, including markers (the visible shape can be smaller inside a 44 px button).
- **200% zoom and narrow windows:** the panel becomes the bottom sheet; nothing covers the zoom buttons or the panel's close button.
- **Motion:** no fly-to animations with reduced motion or Pause animations; panels slide without bouncing.
- **Red light:** the panel, buttons and markers use theme tokens. The base map style and light pollution pictures need red versions (style colors swapped from tokens; pictures tinted red); exact look decided with mockups.



## When and how it gets built

One layer at a time, as the user asked; each step is usable on its own:

1. **Base map and page:** MapLibre with the restyled OpenFreeMap style, the side panel and bottom sheet, Layers menu (with switches for layers that don't exist yet hidden), search, home marker, no-location state, links into the map, footer below.
2. **Light pollution:** the gray step tiles from the World Atlas (arrived 2026-12-06, replacing the NASA-based estimate), the scale, "This spot", and "Your sky at home" in the answer.
3. **Places:** certified places first (worldwide; the DarkSky email is sent but not waited on), then parks/campgrounds/viewpoints for the US and Canada, then observatories and planetariums, star nights lines, the completeness check and "Suggest a place".
4. **Aurora line** (replaces the Aurora layer), per `2026-12-05-sky-map-aurora-line-design.md`.
5. **Clouds layer**, per the clouds spec.
6. **Later:** live star party dates (b), stargazer-recommended spots (C).

Order of work (Claude's calls after the builder check):

- **Look first:** after this design is approved, the mockups in `mockups/tool-map.html` settle the colors; then one build plan per step, starting with step 1, so step 1 never builds on placeholder colors.
- **Hosting:** start on GitHub Pages. Light pollution tiles go up to zoom 7 there as many small gray files (13.2 MB in `public/light`, well under GitHub's 1 GB site limit). A self-hosted base map backup, and the clouds forecast Worker move to Cloudflare when needed, which needs a Cloudflare account then.
- **Step 1 leaves room** for the clouds timeline bar along the bottom of the map, between the panel and the zoom buttons.
- **Advanced numbers for "This spot"** show the step's range ("18.38–18.94 mag/arcsec²"), because the pictures hold 9 steps, not exact values. Places show exact values, computed by the script.
- **Close-up step smoothing:** past zoom 7 (beyond the shipped tiles) the Darkness steps view is smoothed for display only, so close-up edges are not blocky. The steps used for sentences, pills and "This spot" are unchanged.

Packages to install need the user's OK: `maplibre-gl`, and build-time-only tools for the light pollution pictures and place scripts.



## References

- **earthsky.org "Best places to stargaze"** (user's screenshot): simple markers you click to find a spot. Liked. Built on Google Maps with their own place records; reference only.
- **lightpollutionmap.app** (user's screenshots): layout inspiration only (full-screen map, a left details drawer, a layers button top right). Its information is good: darkness number, Milky Way visibility, stars visible, plain description. Its look (glassy boxes, light borders, rainbow scale, crowded icon row) is rejected.
- **NOAA OVATION aurora oval** (user's picture): the aurora picture to echo; the Aurora tool already does.
- **Dark Site Finder:** buried in ads; what not to do.
- **darksky.org places map, gostargazing.co.uk, AllTrails, Hipcamp:** blocked or blank for automated capture; the user can share screenshots if wanted.
- **Mockups so far:** `mockups/tool-map-layouts.html` (boxed layouts A/B/C, not picked), `mockups/tool-map-fullscreen.html` (full-screen, layouts 1/2/3; 1 picked).

## Notes for the build (user, 2026-12-03)

The user approved the look mockup (`mockups/tool-map.html`, round 2) and said it's "looking just right", with these notes for the real page:

1. **Header slides into place.** When the visitor clicks Map, the site header animates into its new position on the map page instead of jumping, so nothing looks off. (Claude's reading, to confirm: the header sits over the sky on Home and Tonight but is a solid bar above the map here.) No animation with reduced motion or Pause animations.
2. **Search box matches the site.** A bigger search icon, using the site's own `SearchGlyph` and the same look as the other search boxes (`src/components/calendar/SearchBox.jsx`, the location window in `src/components/PlaceDialog.jsx`).
3. **"Suggest a place we missed" is small.** A quiet text link, not a full-width button, because it's low in the page's order of importance.
4. **Accurate night-lights legend.** The "Dark → Brightest lights" bar uses colors sampled from the tinted night-lights pictures themselves (dark tinted land, the warm glow, the white-hot city centers), not made-up stops.
5. **Markers.** Home becomes a solid yellow dot. The user will give more input on the other icons later; until then the star, ring and dome stay.
6. **Chevrons stay consistent with the rest of the site.** Use the site's `Chevron` component for "Show more", link rows and the external link, and the teal circle back arrow (as in `ToolTitle` and the Moon panel) for "All places", instead of the text glyphs in the mockup.

Still open from the look round: marker size (small or large) and the red-light look, both to check during the build.




## Left to the builder

How the code is split, the region split of the park files, marker grouping thresholds, the exact light pollution picture pipeline and tile sizes, the restyled base map's layer-by-layer colors (within the approved look), caching, and test cases for the answer sentence and distance rules.



## Open questions

1. **Look** (mockups after approval): light pollution colors, base map colors, marker sizes, the red-light versions.
2. **Clouds placement:** the satellite session agrees to the sentence-in-panel, timeline-along-the-bottom placement.
3. **Back arrow:** answered. The map shows the teal "Back to Sky tools" arrow beside "Sky map" only when the visitor arrives from the Tools page; from the header or Home there is none.
4. **Night Sky Network permission** for dates (b): parked by the user (2026-12-06), not now. The "Find star parties near you" link to the Night Sky Network stays.
