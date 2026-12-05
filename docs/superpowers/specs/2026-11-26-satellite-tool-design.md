# Live cloud satellite: design

Date: 2026-11-26. Status: approved by the user on 2026-11-26 (the clouds work stays in its own session rather than moving into the Sky map session). Next: mockups in `mockups/tool-satellite.html` settle the open look and layout questions before any build plan.

Tools page tile: `satellite`, "Live cloud satellite", "Watch the clouds move in from space." The idea came from astrospheric.com's cloud map.



## Why

On a night with clouds in the forecast, a stargazer wants two answers:

1. **Will the clouds clear here in time for stargazing tonight, and when?**
2. **If not, where is it clear, so I could drive out from under the clouds?** (The user would drive about 2 to 3 hours.)

Tonight already shows hour-by-hour cloud cover for home. The extra value is the "where": seeing which way the clouds are moving and which dark places nearby will be clear.



## Decided with the user

- **Satellite, then forecast, on one timeline (option A).** The last 3 hours of real satellite pictures, then "now", then forecast clouds through the night. Picked over a satellite-only loop because "where should I drive?" can't be read from the past alone.
- **Merged into the Sky map.** No separate `/tools/satellite` page. Clouds are a layer on the Sky map (`/map`, planned in its own session), because driving out means needing clear and dark together, and dark places and light pollution already live on the Sky map. The Tools page keeps the "Live cloud satellite" tile (every tool gets a tile), and it opens the Sky map with clouds already on.
- **Drive radius: about 2 to 3 hours.**
- The data sources, the 150-mile radius, the "nearest clear dark place" sentence and the directions link were played back and the user said they "look solid".



## Goals

- The answer comes first, in one plain sentence, before anyone has to read the map.
- The map shows real clouds now and how they moved, then where the forecast says they'll be later tonight.
- Clear dark places within reach stand out, with distance, direction and a way to get directions.
- Accessible first: readable on a phone outside at night, works with keyboard, screen reader and 200% zoom, and nothing depends on color alone or on watching motion.



## Non-goals

- No driving times or routes. That needs a paid routing service. Distances are straight-line ("as the crow flies") and the directions link hands off to the visitor's own maps app.
- No rain radar, wind, temperature or other weather layers. This is about clouds for stargazing.
- No layer menu of satellite channels (visible, water vapor, air mass and so on). One picture of the clouds, chosen for us.
- No guessing cloud motion from the satellite frames (a "nowcast"). The forecast does that job.
- No notifications ("tell me when it clears"). Those need a back-end.



## Anti-goals

- A weather-expert tool: band numbers, rainbow color scales, model pickers, long button lists (as on College of DuPage, NOAA's viewer, Ventusky).
- Rainbow or red/green coloring that clashes with Starling and fails people with color blindness.
- Pretending the forecast is a photo. The real and the forecast parts must always be labeled.
- A busy map: ads, pop-ups, crowded menus (as on Zoom Earth and meteoblue).



## Approaches considered

1. **Satellite then forecast on one timeline, on the Sky map (picked).** Answers both questions and keeps clear and dark together on one map. Costs: the Sky map grows, the forecast part is a coarser model guess, and the two sessions' plans must fit together.
2. **Satellite loop only, with Tonight's forecast sentence.** Every pixel is real, but the visitor has to guess where the clouds will be later, and "where should I drive?" is left to them. Not picked.
3. **Its own page at `/tools/satellite`.** A focused page, but the drive decision needs the dark places from the Sky map, and two similar maps that behave differently are harder to learn. Claude first proposed this, then recommended merging; the user agreed.



## How it works

### When clouds are on

The Sky map gets a "Clouds" layer switch. Turning it on adds three things; turning it off removes them, so the Sky map stays calm the rest of the time.

1. **The answer sentence** above the map.
2. **Cloud pictures** on the map: the satellite picture or the forecast clouds for the moment chosen on the timeline.
3. **The timeline** directly below the map.

Update 2026-12-02: the user removed the Live cloud satellite tile from the Tools page, since it opened the same page as the Sky map; the Sky map tile's line now mentions clouds. A link that opens the map with clouds on (an address like `/map?layer=clouds`) is still useful from other pages, such as Tonight.

Rough sketch, wide screen (layout to be settled with mockups):

```
 Cloudy here until about 1am. Clear and dark at Hidden Lake,
 52 miles west, from 11pm.  [Get directions]

 ┌──────────────────────────────────────────────────────────┐
 │                       map                                │
 │        clouds (tinted)        · home                     │
 │                         ( 150-mile ring )                │
 │   ★ Hidden Lake (clear)                                  │
 │                                     Satellite · 7:38pm   │
 └──────────────────────────────────────────────────────────┘
  [◀] [▶ Play] [▶]   4:40pm ······· now ······ 11pm ····· 7am
                     └── satellite ──┘└──── forecast ─────┘
                                         night shaded
```

Phone: the sentence on top, the map below it (about 60% of the screen height), the timeline under the map, never on top of it.

### The answer sentence

Built from the forecast, in Starling's warm plain voice. Times are given to the hour because the forecast is hourly. The cases:

| Situation | Example |
|---|---|
| Clear here all of tonight | "Clear skies here all night!" |
| Cloudy here now, clears later tonight | "Clouds should clear here around 10pm." |
| Cloudy here all night, a clear dark place in range | "Cloudy here all night. Clear and dark at Hidden Lake, 52 miles west, from 11pm." + a "Get directions" link |
| Cloudy here and everywhere in range | "Cloudy here and within 150 miles all night. Maybe tomorrow?" + a link to Tonight's 7-night list |
| Forecast couldn't load | "We couldn't get the cloud forecast just now." The satellite part still works. |

| Clear here now, clouding over later | "Clear here until about 11pm, then clouds move in." |
| Clear here for only part of the night | "Clear here from about 2am to 5am." |
| No saved place | No sentence, ring or table. The map shows the clouds for the area in view, with one line: "Set your location to see when it clears near you." and the usual location button. |

The sentence answers for tonight as a whole. It doesn't change as the timeline moves, so the answer never jumps around; the timeline readout handles the chosen moment. (The "clear here" rows mean clear for all of tonight's dark hours.)

**What counts as clear** (Claude's call, to match Tonight): the same rule Tonight already uses in `src/sky/best.js`, cloud cover under 40% during full darkness (Sun more than 18° below the horizon), so Tonight and the Sky map never disagree about home. The sentence for home should reuse that code rather than repeat it. "Clears around 10pm" means the start of tonight's first clear window.

**Which places can be named** (the user picked option B, 2026-11-26): certified dark-sky places first, then other public spots from the Sky map's list (state parks, viewpoints and the like) with a plain warning. Example: "Clear and dark at Lake Wappapello State Park, 112 miles south, from 11pm. Check it's open at night before you go." Only certified places were rejected as too rare (often "nothing in range" with a clear park nearby), and an unnamed "clear dark area" as leaving people to find a safe stop on their own.

**How the place is chosen** (Claude's call): within 150 miles straight-line, a clear window of at least 2 hours (worth the drive). The nearest clear certified place wins; if there is none, the nearest clear other spot, with the warning. Ties go to the darker place. Direction uses 8 compass words ("west", "northwest"). The text table lists certified places first too, and every non-certified place carries the same warning. When the Sky map later adds stargazer-recommended spots (its option C, after a back-end), they can be named the same way, with the same warning.

**Get directions** (Claude's call): a plain link to the place's coordinates in the visitor's maps app (Apple Maps on Apple devices, Google Maps elsewhere). It sends only the destination; the maps app works out "from here" itself, so Starling never puts the visitor's location in a link.

**Units** (Claude's call): miles when the saved place is in the US, UK, Liberia or Myanmar, kilometers elsewhere. Starling has no units setting today.

### The map

- **Clouds:** both satellite and forecast clouds are drawn in one soft Starling color over the Sky map's dark base map, thicker clouds more solid, no rainbow scale. Exact color, and whether forecast clouds look slightly different (smoother edges, a faint pattern) as well as being labeled, is decided with mockups.
- **Label in the map corner**, always visible: "Satellite · 7:38pm" or "Forecast · 11pm". Real text, not only shape or color.
- **Home** (the saved place) marked as on the rest of the Sky map.
- **A 150-mile ring** around home, so "within reach" is visible.
- **Dark places:** the Sky map's own markers. Places that are clear at the chosen time change shape (for example a filled star instead of an outline), not just color, and their name says "clear" to screen readers.
- **Starting view** with clouds on: centered on home, zoomed so the whole 150-mile ring fits with some margin.

### The timeline

- **Range:** 3 hours back to the end of tonight (next sunrise), so the whole night is always covered, even when someone checks at 2pm. Satellite frames every 15 minutes (12 frames); forecast every hour.
- **Ruler:** hour ticks with labels, a clear "Now" mark, night hours shaded (sunset to sunrise), and the two parts named in words under the ruler: "Satellite" and "Forecast".
- **Controls:** previous step, Play/Pause, next step, and a slider (a native range input). Starts paused on "now". Play loops through the 3 satellite hours, which is the "watch the clouds move in" moment, then stops on now. Stepping or dragging past now goes into the forecast.
- **Readout:** the chosen moment in words, for example "7:38pm, 6 minutes ago" or "11pm, forecast".
- Frames load before playing starts, so the loop never stutters on a blank frame.

### Below the map: the clouds as text

A short, always-visible list giving the same information without the map (Claude's call; it is also the screen-reader and zoom path):

- **Home, hour by hour through tonight:** cloud cover in words and numbers ("Mostly cloudy, 80%").
- **Up to 3 clear dark places in range:** name, distance and direction, the hours they're clear, and a directions link.

Shown as a small table for the night hours, in the boxed, contained style of the info pages.



## Data sources

| What | Source | Freshness | License and credit | Limits |
|---|---|---|---|---|
| Satellite clouds, Americas | NOAA nowCOAST WMS `https://nowcoast.noaa.gov/geoserver/satellite/wms`, layer `goes_longwave_imagery` (GOES infrared, gray) | New picture every 5 minutes; checked 2026-11-26 19:44 UTC, newest was 19:38 (about 6 minutes old); about 7 hours of history | US Government work, public domain. Capabilities say Fees NONE, AccessConstraints NONE. Credit "Satellite: NOAA nowCOAST, GOES". Don't imply NOAA endorses Starling | No key. CORS `*` (checked). No published rate limit; request only the frames shown |
| Satellite clouds, rest of the world (Europe, Africa, Asia, Australia) | Same service, layer `global_longwave_imagery_mosaic` | Hourly; blurrier | Same as above | Same |
| Fallback if nowCOAST is down | NASA GIBS `GOES-East/West_ABI_Band13_Clean_Infrared`, `Himawari_AHI_Band13_Clean_Infrared` (WMTS, max zoom 6) | Every 10 minutes but about 1 hour late; no Europe/Africa | NASA, free to use; GIBS acknowledgement requested. Its colors are a rainbow scale, so it would need re-tinting | No key, CORS `*` |
| Forecast clouds | Open-Meteo forecast API, hourly `cloud_cover` for a grid of points | Updates hourly; best available model per region (for example HRRR in the US) | CC BY 4.0, credit "Weather data by Open-Meteo.com". Free tier is non-commercial only | Free tier: under 10,000 calls a day, 5,000 an hour, 600 a minute. One request can ask for up to 1,000 points (a 100-point request answered in 0.25 s), but it's unclear whether that counts as 1 call or 100, so plan for 100 |
| Dark places, home, base map | The Sky map's own data and settings | | See the Sky map session's license notes | |

**Forecast grid** (Claude's call): points every 0.25° (about 17 miles) over a square that covers the 150-mile ring plus margin, roughly 400 points. To stay inside Open-Meteo's free limits, the grid is fetched by a small Cloudflare Worker (the same one already planned for 7Timer seeing) on a fixed worldwide lattice in 2°×2° blocks, cached for an hour, so visitors near each other share one download. Until that Worker exists, the builder can test with a coarser grid fetched straight from the browser. Before launch, ask Open-Meteo how multi-point requests are counted.

**Night limits of infrared** (said plainly on the page, once, near the credit): at night, infrared can miss low cloud and fog, and cold snowy ground can look a little like cloud. The forecast part helps make up for that.

Rejected sources: RainViewer (satellite pictures ended January 2026), EUMETSAT's own service (not needed, since the global mosaic covers Europe), NOAA's sector images (not map-shaped, so they can't be laid on the map).



## Accessibility

Checked against Starling's accessibility-first list:

- **Every visual has a text equivalent:** the answer sentence, the corner label, the readout and the text table below the map.
- **Nothing relies on color alone:** satellite vs forecast are labeled in words; clear places change shape and say "clear"; no color scale to decode.
- **Motion:** nothing moves on its own. The loop starts only when Play is pressed and can always be paused (WCAG 2.2.2). With reduced motion, frames switch without fading. The site's "Pause animations" setting stops playback too.
- **Keyboard:** controls in a sensible order (sentence and its link, layer switch, map, timeline buttons, slider, table). The slider moves one step per arrow key, Home/End jump to the start and end, and its spoken value is the readout ("11pm, forecast"), not a number.
- **Screen reader:** the readout is announced politely when the chosen moment changes; the sentence is plain text at the top; map places come from the Sky map's accessible markers.
- **Touch targets:** at least 44 px; the slider thumb too.
- **200% zoom and phones:** the timeline wraps (buttons above the ruler) instead of shrinking; the map never covers the controls.
- **Red light:** cloud tint, ring, timeline and labels use theme tokens, so red light works without extra work. The base map's red version is the Sky map's job.



## When it gets built

The clouds layer is built **after** the Sky map's base map and dark places exist (the Sky map is built base map first, then one layer at a time). This document does not choose the map library, the layer switch, the link format or the dark-places data; it only says what clouds need from them. Mockups for this design use a stand-in map.

The Cloudflare Worker for the forecast grid is part of this build and must be live before the clouds layer goes public, unless Open-Meteo confirms that a many-point request counts as one call (then the browser can ask directly). Only the forecast part waits on it; the satellite part doesn't need it.



## What the Sky map needs to provide

To be passed to the Sky map session (see the shared notes folder):

- A **layer switch** that can include "Clouds", and a way to open the map with clouds on from a link.
- **Room above the map** for the sentence and **room below** for the timeline and text table, shown only while clouds are on.
- A map library that can show a time-stamped WMS image layer and a canvas overlay. Both Leaflet and MapLibre can.
- **Layer order:** base map, then light pollution (if on), then clouds, then rings and markers, then labels.
- **Dark places** with name, coordinates and darkness (Bortle-like class or similar), available to the clouds code.
- If the aurora layer is also on, the timeline still only moves the clouds; the aurora stays "now".



## References

Captured with headless Chrome on 2026-11-26 (screenshots in this session's scratchpad, not kept in the repo):

- **Zoom Earth** (satellite): mostly map, a small play-and-time box at the bottom, credit line "NOAA/NESDIS/STAR, GOES-East". Closest in spirit. Avoid its ad and crowded side menu.
- **Ventusky** (forecast clouds): an hour ruler along the bottom with "Now" and play. Good model for our timeline. Its gray-on-gray clouds are hard to read and the long button list is busy.
- **Clear Outside**: cloud forecast as an hour-by-hour grid with low/medium/high clouds. Thorough but busy, and red/green.
- **NOAA GOES Image Viewer, College of DuPage**: powerful, built for meteorologists; band numbers everywhere. What not to do for hobbyists.
- **meteoblue**: a large consent pop-up covering the map on arrival.
- **astrospheric.com**: blocked the automated visit. The user may share a screenshot of its cloud map.
- **Windy**: capture stalled; not reviewed.



## Left to the builder

Exact frame spacing tuning, preload strategy, smoothing the forecast grid into soft shapes, the Worker's cache keys, how the Sky map's code is split, and test cases for the sentence rules.



## Handed over to the Sky map (2026-12-03)

The user closed this tool's own session and passed the clouds work to the Sky map session. Since this design was written, the Sky map moved to a full-screen map with a side panel (see `2026-11-26-map-tool-design.md`, "Clouds"). Its placement is confirmed from this side: the answer sentence at the top of the panel, the text table under it in the panel, and the timeline as a solid bar along the bottom of the map (above the bottom sheet on phones). That replaces the "sentence above the map, timeline below it" sketch earlier in this document; everything else here still applies.

**Mockup round 1** (`mockups/tool-satellite.html` + `tool-satellite.js`, run with `npm run dev`, open `/starling/mockups/tool-satellite.html`): live NOAA satellite, a real Open-Meteo grid (0.5° points, smoothed with a blur so they read as soft shapes), NASA Black Marble standing in for the base map, sample home St. Louis, made-up dark places. The user was **unsure** about the three choices, so all are still open:

- **Cloud color:** 1 Snow (lavender `--snow`), 2 Frost (white), 3 Moon cream. Claude leans 1.
- **Forecast look:** A Smooth, B Faint diagonal lines, C Flat steps (three flat bands at 40/70/90% cover). Claude leans C: clearly not a photo, and flat like Starling's art.
- **Timeline layout:** 1 Buttons beside the ruler, 2 Time first (big readout above). The Sky map's bottom bar may settle this on its own.

Worth carrying into the Sky map's mockups: the mockup's code for turning NOAA's gray infrared into a tint (`cloudsFromSatellite`), the forecast grid smoothing (`coverField` + `blur`), and the timeline slider (a native range input with custom arrow keys that jump frame to frame). Known mockup gaps: place labels can overlap on phones, and on fully cloudy nights the forecast is one flat sheet (true, but plain).



## Open questions

1. **Look of the clouds** (mockups): the tint color, how thick clouds show, and whether forecast clouds look different from satellite ones beyond the label.
2. **Timeline layout** on wide screens and phones (mockups).
3. **astrospheric screenshot**, if the user wants to compare against the original idea.
4. **Open-Meteo counting** of multi-point requests (ask them before launch).
5. **Fitting with the Sky map's plan** once that session settles its layout and library.
