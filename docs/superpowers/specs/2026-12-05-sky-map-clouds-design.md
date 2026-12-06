# Sky map clouds: design

Step 5 of the Sky map (`/map`): the Clouds layer. It replaces the older plans in `2026-11-26-satellite-tool-design.md` and the "Clouds" section of `2026-11-26-map-tool-design.md` wherever they disagree. Where this document is silent, those two still apply.

Mockup: `mockups/tool-map-clouds.html` + `mockups/tool-map-clouds.jsx`. Run `npm run dev`, then open `/starling/mockups/tool-map-clouds.html` (it needs a saved location). It mounts the real app at `/map` and adds the clouds parts on top, so it shows them in their real places.



## Why

A stargazer's two questions on a cloudy evening are "will it clear here tonight?" and "if not, where can I drive to get under clear, dark sky?" Tonight already answers the first for home. The Sky map is where the dark places are, so the clouds belong on the same map: clear *and* dark, together, within a drive.

Success: someone opens the map, reads one sentence that tells them whether to wait, drive or give up, and can see the real clouds moving to judge it for themselves.



## Decided with the user

- **Merged into the Sky map** as a layer (2026-11-26). No separate satellite page.
- **Named places** (2026-11-26, option B): certified dark-sky places first, then other public spots, with "Check it's open at night before you go."
- **Forecast source** (2026-12-05, option 1): each visitor's browser asks Open-Meteo directly for a coarse grid around home. No Cloudflare Worker for now.
- **Only real photos on the map** (2026-12-05). The user liked the real satellite clouds and didn't want drawn forecast clouds. The map shows the last 3 hours of real satellite photos and stops at "now". Later tonight is answered in words only. This replaces the earlier "satellite, then forecast" timeline and makes the forecast-look choice (A/B/C/D) moot.
- **Cloud color:** 1, Snow (`--snow`).
- **Timeline layout:** 1, buttons beside the slider.
- **Clear places:** X2, cloudy markers fade. The place you've selected never fades.
- **Worldwide clouds** (2026-12-05): load clouds as map tiles so they're not a square. Use NOAA's sharp 5-minute photo where it exists and NOAA's hourly worldwide picture everywhere else.
- **Near you by default** (2026-12-05): clouds are drawn only inside the dotted 150-mile ring. The Layers menu has a Clouds switch and, under it, a Near you / Worldwide choice.
- **Panel** (2026-12-05):
  - The clouds sentence sits inside the "Your sky in …" box.
  - Right under the sentence, with no divider, is a closed "Clouds here tonight, hour by hour" section.
  - The "Clear and dark within 150 miles" list is removed ("adds too much to the menu").
- **Timeline title** (2026-12-05): "Latest satellite photo of clouds" (or "Satellite photo of clouds" for older frames), with "Taken at 4:58pm · 8 minutes ago" on the same line, right-aligned.
- **Icons:** rounded SVG arrows and play/pause, matching the Solar system tool's arrows.
- **Layers card polish** (2026-12-05, already in the code, uncommitted):
  - one-line notes;
  - submenu headings hidden on screen but kept for screen readers;
  - each two-option choice is one rounded track with two equal halves;
  - the panel's closing links sit in one footer.



## Goals

- One plain sentence about tonight's clouds at home. If it's cloudy all night, it names the best clear, dark place within 150 miles.
- An hour-by-hour list for home, closed until opened.
- Real satellite clouds for the last 3 hours on the map, playable, near home by default, worldwide on request.
- Dark-place markers show at a glance which ones are under cloud in the photo being shown.
- Works for anyone anywhere, not only North America.
- Costs Starling nothing to run, and stays light on phones.



## Non-goals

- No drawn forecast clouds, and no "pushing" the photo forward along the wind.
- No rain, wind, temperature or visible-light satellite layers.
- No Cloudflare Worker, accounts or keys. The Worker comes back only if the site gets popular (see Data).
- No clouds for a place other than home (the place view keeps its own "Clouds tonight" line).



## Anti-goals

- A map that looks like a meteorologist's tool: band numbers, rainbow scales, many buttons.
- Anything that looks more certain than it is: a forecast drawn as if it were a photo, or exact-looking edges.
- A panel that grows long. The user removed the list for this reason.
- Downloading every frame for the whole world before anyone asks.



## Approaches considered

**Where the forecast comes from**
1. *Picked:* the browser asks Open-Meteo for a 64-point grid around home, cached for the hour. Free, no server. Open-Meteo counts each point as a call, so the free tier covers roughly 150 visitors a day.
2. A Cloudflare Worker that asks once and shares the answer. Scales better, but needs an account and a server. Deferred.
3. NOAA forecast pictures. Not available: nowCOAST has no cloud forecast layer.

**What the map shows after "now"**
1. *Picked:* nothing. Photos only, and the forecast is told in words. Every cloud on the map is real.
2. Forecast drawn as clouds (looks A–D). Rejected: drawn shapes were either blurry or made up.
3. The latest photo slid forward along the wind. Real shapes but guessed positions. Harder to build, and soon wrong.

**How the photos are drawn**
1. *Picked:* map tiles through a custom MapLibre protocol, like `src/map/lightTiles.js`. Works anywhere, only fetches what's on screen, and can be clipped to the ring.
2. One picture of a box around home (what the first mockup did). Simple, but it ends in a square and can't go worldwide.



## How it works

### The panel

**Only while the Clouds layer is on** (the user, 2026-12-05). With Clouds off, the panel and the forecast requests are exactly as they are today. Turning Clouds on adds these, inside the "Your sky in …" box (`HomeSky` in `src/components/map/ListView.jsx`), after the step pill and before "What 1–9 means":

- **A small heading:** "Clouds tonight".
- **The sentence** (cases below).
- **Optionally a small note and a "Get directions" link**, when the sentence names a place.
- **"Clouds here tonight, hour by hour"**, a closed `<details>` in the same style as "What 1–9 means", with no divider above it. Inside: one row per dark hour, giving the hour, the cloud word and the percent ("11pm · Mostly cloudy · 80%"). Words: under 20% Clear, under 40% Mostly clear, under 70% Partly cloudy, under 90% Mostly cloudy, otherwise Cloudy.
- **A credit line:** "Weather data by Open-Meteo.com", small and quiet. Open-Meteo's license requires it.

Sentence cases (from the satellite spec, unchanged):

| Situation | Sentence |
|---|---|
| Clear all of tonight's dark hours | "Clear skies here all night!" |
| Cloudy now, clears later | "Clouds should clear here around 1am." |
| Clear now, clouds later | "Clear here until about 11pm, then clouds move in." |
| Clear only part of the night | "Clear here from about 2am to 5am." |
| Cloudy all night, a clear dark place in range | "Cloudy here all night. Clear and dark at Hawn State Park, 55 miles south, from 11pm." + note + Get directions |
| Cloudy here and everywhere in range | "Cloudy here and within 150 miles all night. Maybe tomorrow?" ("Maybe tomorrow?" links to Tonight; inline, no extra line) |
| Never fully dark tonight | "It doesn't get fully dark tonight." |
| Forecast didn't load | "We couldn't get the cloud forecast just now." (the photos still work) |

- **Where home's answer comes from** (Claude's call, from the builder check):
  - Home uses Tonight's own single-point forecast (`weatherUrl`, `buildNight`, `nightWeather`) and Tonight's rules in `src/sky/best.js` (`clearWindows`, `windowEdges`). Tonight and the map then never disagree, and the times read like Tonight's ("9:42pm").
  - The hour-by-hour list comes from the same forecast.
  - The mockup took home from the grid; the build doesn't.
- **What counts as clear:** Tonight's rule, under 40% cloud during full darkness.
- **When the grid is fetched:** only when home is cloudy all night, to find a place to name. With Clouds on, most visits cost one Open-Meteo call, like Tonight, instead of 64; with Clouds off, none.
- **Choosing a place to name:**
  - It must be within 150 miles in a straight line, with a clear run of at least 2 hours.
  - Certified places rank first, then parks and forests, then the rest; ties go to the nearest.
  - Observatories are left out. Only places at step 4 or darker count.
  - Judged from the grid, using home's night (the difference across 150 miles is minutes).
- **Double-check before naming** (Claude's call): the top candidate's own point forecast (`placeWeather`, the same one its place view uses) is fetched before it's named. If that says it isn't clear for 2 hours, the next candidate is tried, up to 3 in all; then "Cloudy here and within 150 miles all night". The sentence and the place's own page can't disagree.
- **Grid shape far from the equator** (Claude's call): the grid's east–west span widens with latitude so it always reaches the 150-mile ring, keeping 64 points (coarser far north or south).
- **Directions:** a link to the destination only. The visitor's location never goes in a link.
- **Units:** miles in the US, UK, Liberia and Myanmar, kilometers elsewhere, as the map spec says.

### The map

- **Photos:** NOAA nowCOAST infrared satellite, which works day and night.
  - The gray is turned into Snow-colored cloud: thicker cloud is more solid, clear ground is see-through, at 90% opacity at most. The mockup's `cloudiness()` mapping is the starting point.
  - Where the sharp layer `goes_longwave_imagery` covers (every 5 minutes; latitude 10.9–50.6°, longitude −179.5 to −50.7°, roughly the lower 48 and Mexico), use it.
  - Everywhere else, use `global_longwave_imagery_mosaic` (hourly, latitude ±72.7°).
  - **Handover** (2026-12-05, after the user saw jagged edges): over the last 2° inside the sharp area's edges (its northern edge is about 50.4°), the sharp photo fades into the worldwide one, so there's no hard seam. Outside that band, each pixel uses the sharp photo where it has data, otherwise the worldwide one.
  - **The worldwide picture comes in big fixed blocks, not per tile** (2026-12-05, after the user saw mismatched rectangles):
    - NOAA's worldwide mosaic gives a different-looking picture for the same place depending on the area requested. Neighboring tiles fetched separately differed by about 38 gray levels at their shared edge. The sharp layer doesn't do this.
    - So the worldwide picture is fetched as fixed Web Mercator blocks: zoom-2 blocks for map tiles up to zoom 4, zoom-4 blocks deeper in. Each is 1024 px plus a 12.5% overlap on every side.
    - Neighboring blocks crossfade across the overlap, and tiles sample from the blocks.
    - Blocks are cached per hourly picture and stored as one byte per pixel.
  - **The worldwide picture's own edge** (latitude ±72.7°) fades out over the last 5° instead of stopping in a hard line.
  - **No hourly jumps** (2026-12-05, after the user saw the north "flicker through different versions"): with 15-minute frames, the hourly worldwide picture would stay still for four frames, then jump. So each frame blends the two worldwide pictures on either side of its time, by how far it is between them. The newest frames, after the latest hourly picture, hold that picture.
- **Tiles:**
  - A custom MapLibre protocol (like `registerLightTiles`) fetches NOAA's WMS picture for a tile, recolors it and returns it.
  - Tiles are 256 px, with source max zoom 8 (the photos aren't sharper than that).
  - The tile URL carries the frame, near-or-worldwide and the light mode, so changing any of them redraws.
- **Near you:**
  - Cloud is drawn only inside the 150-mile ring, fading out softly over the last 15 miles (the user asked for a gradient instead of a jagged cut).
  - Tiles wholly outside the ring aren't fetched at all.
  - The dotted ring shows while clouds are on.
- **Worldwide:** no clipping.
- **Layer order:** base map, light pollution, clouds, ring, then the base map's boundaries and labels. Markers are HTML on top.
- **Frames:**
  - With a home inside the sharp area: 13 photos, 15 minutes apart, ending at the newest.
  - Otherwise: the worldwide photos from the last 3 hours (about 4, hourly).
  - Each frame is its own raster layer. Only the newest is loaded at first. The others load when someone presses Play, steps or drags. The shown frame switches only once its tiles have loaded, so nothing goes blank.
- **Markers:**
  - While clouds are on, each dark-place marker under cloud in the shown photo (cloudiness 0.35 or more at its spot) fades to 35%.
  - The selected place never fades.
  - In Near you mode, markers outside the ring don't change.
  - Screen readers get the same fact in the marker's name ("…, cloudy in this photo" / "…, clear in this photo").
- **Credit:** "Clouds: NOAA nowCOAST" in the map's credit line.
- **Light mode:** the cloud color comes from the theme, so the red-light setting gives red clouds.

### The timeline

- **Where:** a solid bar along the bottom of the map (`.map-bottom-bar`), shown only while clouds are on. On phones it sits above the bottom sheet.
- **Top line:** "Latest satellite photo of clouds" on the left. "Taken at 4:58pm · 8 minutes ago" on the right, on the same line; it wraps under on narrow screens. Older frames drop "Latest". Ages over an hour read "2.9 hours ago".
- **Controls:**
  - Earlier photo, Play/Pause and Later photo buttons, each at least 44 px, rounded SVG icons with labels.
  - Then a native range slider with "3 hours ago" and "Now" under its ends.
- **Behavior:** starts paused on the newest photo. Play steps through the frames from the oldest, about 2 a second, and stops on the newest.
- **Slider:** its spoken value is "4:58pm, 8 minutes ago". The readout is announced politely when it changes.
- **Worldwide mode:** a short line notes that areas outside the US and Mexico update hourly (Claude's call: honest about the older pictures without cluttering Near you).

- **With Darkness steps also on** (Claude's call): the light pollution scale stacks above the timeline in the bottom bar on wide screens. Phones already hide the scale there.
- **Turning clouds on in Near you mode** (Claude's call): if the whole ring isn't in view, the map eases out to fit it, unless motion is off, in which case it jumps.

### The Layers menu

- **The switch:** the Clouds switch joins the list ("Clouds", note "Satellite photos, last 3 hours").
- **The choice under it:** when the switch is on, a two-half track appears under it: **Near you** / **Worldwide**. Its legend, "Show clouds near you (150 miles) or worldwide", is for screen readers only, matching the light pollution choice.
- **The link:** `/map?layers=clouds` already turns the layer on (`LINKABLE` in `src/map/layers.js`). Near you / Worldwide isn't in the link; it starts at Near you.

### No saved place

- No sentence, list or ring.
- Clouds show for whatever is in view (worldwide), and the Near you choice is hidden.
- Photo times (Claude's call): the 13 sharp 15-minute frames. Outside the sharp area, each frame uses the newest hourly worldwide picture before it, as the tiles already do.
- The panel keeps its usual "Set your location" prompt.



## Data and limits

| What | Source | Notes |
|---|---|---|
| Satellite photos | NOAA nowCOAST WMS (`goes_longwave_imagery`, `global_longwave_imagery_mosaic`), frame times from each layer's GetCapabilities | Public domain, no key, CORS open. Credit NOAA |
| Home's forecast | Tonight's single-point Open-Meteo forecast | Same call Tonight makes |
| Forecast grid | Open-Meteo `hourly=cloud_cover`, 64 points (±2.8° latitude around home; the longitude span reaches the 150-mile ring, ±3.5° at St. Louis), cached in sessionStorage for the hour, fetched only when home is cloudy all night | CC BY 4.0, "Weather data by Open-Meteo.com"; free tier is non-commercial and counts each point |
| Dark places | The map's own certified list and OSM cells | Already loaded by the map |

- **Phones:** the newest frame near home is a few tiles, about half a megabyte. Playing all 13 frames is roughly 5–10 MB in Worldwide mode, much less in Near you. The worldwide blocks are larger requests but far fewer, and each hourly block is fetched once and reused by every frame and tile that needs it.
- **Infrared misses some low cloud and fog at night**, because they're about as warm as the ground. The sentence comes from the forecast, which does include them. Claude's call: no note about this on screen, to keep the panel short.
- **If the site gets popular:** the grid is fetched only on cloudy-all-night visits, so the free tier stretches well past 150 visitors a day. If it ever runs short, the grid moves behind a caching Worker. NOAA is a public service; if it ever asks, the same Worker can cache tiles.



## Accessibility

- Every visual has words:
  - the sentence and hour-by-hour list;
  - the timeline readout;
  - marker names that say cloudy or clear.
- Nothing relies on color: the fade is backed by marker names, and the sentence carries the answer.
- Nothing moves on its own. Play is pressed, can be paused, and honors the site's pause-animations setting and reduced motion.
- Keyboard order: sentence and its link, then hour-by-hour, then the map, then the timeline buttons, then the slider. Arrow keys move one photo, Home and End jump to the ends.
- Touch targets: buttons 44 px; the two-half choice is 44 px tall in all.
- At 200% zoom and on phones, the timeline's time line wraps under its title.



## When and how it gets built

After this design is approved, a plan breaks it into tasks, built test-first like the earlier steps. The mockup's working code is a starting point, not something to copy whole.

- The recolor and protocol: `photoTimes`, `readTile`, `paintTile`.
- The marker lookup: `clearAt`.
- The sentence rules: `clearRuns`, `clearPlaces`, `answer`.

The Layers card polish already in the working tree goes in with the first commit of this step.



## Left to the builder

- **File split:** for example `src/map/cloudTiles.js` for the protocol, `src/map/cloudWords.js` for the sentence, and components for the timeline and the clouds part of `HomeSky`.
- **Night for other places:** use home's night for places within 150 miles, or each place's own; they differ by minutes.
- **Tile cache:** its size and when to drop old frames.
- **Remembering the choice:** whether Near you / Worldwide is remembered between visits.
- **Test cases:** the sentence rules and the tile math.



## Open questions

None. The builder check's one question for the user (show the sentence always, or only with Clouds on) was answered: only with Clouds on.
