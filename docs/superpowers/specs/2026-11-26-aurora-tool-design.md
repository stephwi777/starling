# Aurora tool design

Date: 2026-11-26 (brainstormed 2026-11-26 to 2026-11-30). Status: approved by the user on 2026-11-30. After approval comes the full-page mockup (`mockups/tool-aurora.html`), which settles layout, copy, the tile picture and red-light colors; the build plan is written after the mockup is picked, like the Moon map's.

Tile id `aurora`, line "Could you catch an aurora tonight?", route `/tools/aurora`, group "Catch something special".



## Why

Auroras are one of the most exciting things a stargazer can catch, and they can only be forecast a few days ahead. That's why the user put this under Tools instead of the Calendar. For most Starling visitors (mid-latitudes like most of the US and Europe), the honest answer is "not tonight" on most nights, so the page has to be worth opening even then.

The user's words (2026-11-26): visitors "see where auroras actually are via a globe visual", from NOAA's live data, like the NOAA OVATION globe picture the user shared. Seeing the real glowing ring over Alaska, Iceland or Norway "might make someone want to visit sometime just to see the auroras." And it can tell them when the faint red aurora that phone cameras catch reaches their area, even when eyes would see nothing.



## Who it's for

- Hobbyists at mid-latitudes who want a clear yes or no for their place, for their eyes and for a phone camera.
- Curious people anywhere who just want to see where the aurora is right now, and maybe plan a trip.
- Advanced users who want the numbers behind it (Kp, storm level, solar wind).



## Goals

- A live globe of where the aurora is right now, from NOAA's real data, in Starling's flat style.
- A plain answer for the visitor's place, separately for eyes and for a phone camera, now and for the next 3 nights.
- Trip inspiration: the best aurora towns tonight.
- Honest about what is real (NOAA's ring now) and what is Starling's estimate (future rings, the eyes and camera lines).
- Accessible first: every picture has words, nothing relies on color alone, works by keyboard, screen reader, 200% zoom and on a phone outside.



## Non-goals

- Alerts or notifications (need a back-end; Phase 7).
- Sighting reports from visitors (also need a back-end). Aurorasaurus does this; Starling could link to it later.
- Pictures of the Sun, flares and CMEs. Those belong to The Sun today tool.
- A flat world map. The Sky map tool has its own aurora layer.
- Long-range (27-day) outlooks. Too unreliable to show as a forecast.



## Anti-goals

- A busy dashboard like SpaceWeatherLive (tables, ads, sidebars, every number at once).
- Fake precision: percentages Starling made up, or estimates that look like official NOAA data.
- Alarming red and harsh rainbow colors like NOAA's own globe images.
- Glass cards, outlines, template looks.



## Approaches

Two building choices, decided by the user on 2026-11-30 ("A and A").

**Drawing the globe**
1. **SVG with d3-geo (picked).** Each strength step is a real shape filled from Starling's theme tokens, so red light works with no extra code. Screen readers can be given a description, and dragging is smooth. Needs three small packages (`d3-geo`, `d3-contour`, `topojson-client`) plus a coastline file (Natural Earth 110m land via `world-atlas`, about 55 KB). The user approves installing them when the build starts.
2. Canvas, like the Star dome and Moon map. Faster at very high detail, but colors and red light are passed in by hand and the drawing is invisible to screen readers. A globe this simple doesn't need the speed.
3. NOAA's own globe images. Ruled out: they can't be restyled, and the "tonight" images cover North America only.

**Making the estimated future rings**
1. **Shift today's real ring (picked).** Take NOAA's latest ring and move it toward the equator (and brighten it) by a set amount for each Kp step the forecast rises above now. It keeps the real shape, is easy to follow in code, and is labeled "estimate".
   Added after the builder check (my call, same approach): the ring is also turned with the clock around the geomagnetic pole, because the real ring stays lined up with the Sun. Details under "Estimated future rings".
2. A published oval model (for example Zhang and Paxton, 2008). More scientific, but much more math to write and test for a result people see as a soft estimate anyway. Can replace approach 1 later if it proves too rough.



## Decided with the user

- **The globe is the heart of the page** (2026-11-26).
- **Time: a globe with a time slider** (option B). "Now" is NOAA's real ring. Tonight and the next 2 nights show Starling's estimated ring, drawn softer and labeled "estimate".
- **Best bets row: yes.** One short row of 3 to 5 famous aurora towns, ranked by aurora strength and clear skies there.
- **Globe look: F "Aurora steps"** (picked 2026-11-30 from `mockups/tool-aurora-globes.html`, rounds 1 to 5):
  - five crisp flat steps in green-teal, faint to brightest: `#2f6f73` at 70% opacity, `#3f8f8a` at 90%, `#55bcab` (Starling teal), `#8adbc6`, `#c2f5ea`;
  - the globe starts turned toward the visitor's place and tilted so the whole ring fits (sketch: rotation `[-longitude, -56]`), so someone far from the aurora still sees all of it; drag to turn;
  - a strength bar under the globe, "Faint" to "Brightest";
  - ocean `#1b1d48`, land `#382f7e`, the night side darkened with zenith at 50%, a `raised` halo ring;
  - rejected: violet faint steps (D, blend into the violet land), a soft glow (A and E, pretty but no clear edges to name), three steps (B, "don't tell me much"), a pink camera-edge step (H), gentler steps (I, the core got hard to spot).
- **The answer is in words, not percentages** (2026-11-30): two rows, eyes and phone camera, each Unlikely, Possible or Likely. NOAA's own percentage appears only for places under the ring, where it's real.
- **Two lines on the globe:** a solid white "eyes" line and a dotted pink "camera" line, both labeled as Starling's estimate.



## The page

```
Aurora
Could you catch an aurora tonight?

┌ Tonight from St. Louis ─────────────────────────────┐
│ With your eyes       Unlikely                       │
│ With a phone camera  Possible: low in the north,    │
│                      10pm–2am, if skies stay clear  │
└─────────────────────────────────────────────────────┘
┌ Globe ─ drag to turn, tap a spot to read it ─────────┐
│        ring · white eyes line · pink camera line     │
│  Faint ▬▬▬▬▬ Brightest      Updated 9:17pm from NOAA │
├ Time strip ──────────────────────────────────────────┤
│ Now │ Tonight 9p 12a 3a │ Fri night … │ Sat night …  │
└──────────────────────────────────────────────────────┘
┌ Tonight at your place ┐ ┌ Best bets tonight ────────┐
│ Clouds · dark from    │ │ Tromsø · Fairbanks ·       │
│ 5:12pm · Moon sets 1a │ │ Reykjavík · Yellowknife    │
└───────────────────────┘ └────────────────────────────┘
┌ What's driving it ─────┐ ┌ How to look ──────────────┐
│ storm watch in words,  │ │ face north, after dark,   │
│ link to The Sun today  │ │ phone night mode 3–5 s    │
└────────────────────────┘ └────────────────────────────┘
```

Proposed by Claude unless marked above. Exact layout, sizes and order are settled in the mockups.

**Title and line.** Fraunces "Aurora" and the tile's line. No sky band (the sky band is only on Home and Tonight).

**Answer card.** Follows whichever time block is picked in the strip (starts on "Now" after dark, otherwise on the darkest block tonight). Two rows:
- *With your eyes* and *With a phone camera*, each **Unlikely**, **Possible** or **Likely**, plus a short "where and when" when it's not Unlikely ("low in the north, 10pm–2am").
- The rule, per row (my call, tune during the build): **Likely** when the place is more than 300 km poleward of that row's line; **Possible** within 300 km either side; **Unlikely** when more than 300 km equatorward. Then clouds and darkness can only lower it: daylight or twilight brighter than nautical (Sun above −12°) makes it Unlikely ("it's still light here"); cloud cover over 75% makes it Unlikely ("clouds in the way"); 40–75% lowers Likely to Possible ("through gaps in the clouds").
- Under the ring itself, an extra line with NOAA's number: "NOAA: 40% chance overhead." (OVATION values are documented by SWPC as convertible to a viewing probability.)
- No place picked yet: like Tonight, Home and the Calendar, the page answers for Starling's sample place (Kansas City, `isSample` in `src/place/`), labeled "(sample)", with the usual location pill to change it. No separate no-place version.

**Globe (look F).** As decided above, plus:
- the yellow "You" dot;
- a few aurora towns as small white dots with names (the best bets list);
- **tap or click a spot** to read it in words, for example "Over northern Norway: strong (32 out of 100)". The five steps get names: Faint, Fair, Bright, Strong, Very strong (my call). This brings back the exact numbers the steps round off;
- southern visitors (latitude below 0) see the South Pole side, with "south" in every sentence;
- estimated rings (any block other than "Now") are drawn the same way but at about 60% opacity with a small "Estimate" label on the globe and in the answer card;
- "Updated 9:17pm from NOAA" under the globe, using the forecast time in the file;
- a "Turn back to me" button appears once the globe has been turned.

**Time strip.** One row of 3-hour blocks: "Now" first, then the rest of tonight and the next 2 nights (NOAA's Kp forecast covers 3 days in 3-hour steps). Dark hours at the visitor's place are marked, like Tonight's hourly row. Each block shows a bar whose height follows Kp and a word: Quiet (Kp 0–2), Active (3–4), Minor storm (5), Moderate storm (6), Strong storm (7), Severe storm (8), Extreme storm (9) (NOAA's G scale names). Advanced mode adds the Kp number. Picking a block updates the globe, lines and answer card. Keyboard: arrow keys move between blocks.

**Tonight at your place.** Clouds, when it's dark enough, and the Moon (a bright Moon washes out faint aurora), using Starling's existing Open-Meteo forecast and astronomy-engine code (`src/sky/weather.js`, `src/sky/darkness.js`, `src/sky/moon.js`).

**Best bets tonight.** 3 to 5 towns from a fixed list where it's dark during the picked block, ranked by aurora strength over the town times clear sky there. Each shows name, country, strength word and cloud word. Northern list (my call): Fairbanks, Yellowknife, Churchill, Reykjavík, Tromsø, Abisko, Rovaniemi. Southern list: Hobart, Queenstown (NZ), Ushuaia. Clouds come from one Open-Meteo request with all towns' coordinates.

**What's driving it.** NOAA's latest geomagnetic storm watch in plain words ("NOAA expects a minor storm Thursday night"), from the alerts feed, or "The Sun's been calm, no storms expected" when there's none. The wording matches The Sun today: a big flare often comes with a cloud of solar material (a CME) that can reach Earth 1–3 days later and spark auroras; the flare itself isn't the cause. Link "See what's happening on the Sun" to `/tools/sun` only once that tool is ready (no "Coming soon" dead ends). Advanced mode adds solar wind speed, Bz and hemispheric power.

**How to look.** Short tips: get away from city lights, face the pole (north or south), look low on the horizon, best around midnight, give your eyes 20 minutes, and for the red glow use a phone's night mode or a 3–5 second exposure on a steady surface.

**Hobbyist and Advanced.** Uses Starling's existing mode setting (`src/settings/`). Hobbyist: words only. Advanced: Kp numbers on the strip, G scale, solar wind numbers, NOAA's 0–100 value in readouts.



## Behavior details

**Aurora grid.** `ovation_aurora_latest.json` lists 65,160 points `[longitude 0–359, latitude −90–90, value 0–100]` on a 1° grid. Turn it into a grid with longitudes −180 to 180 (duplicate the 0° column at 180° so the ring closes), blur it slightly (`d3.blur2`, radius 1), and draw contours at the five thresholds **3, 8, 15, 25, 40**. When turning contours into globe shapes, flip any ring whose area comes out larger than half the sphere (contours come back in the wrong winding for d3-geo otherwise). All of this works in `mockups/tool-aurora-globes.html`.

**Eyes and camera lines** (Starling's estimate; NOAA retired its view line in May 2026). Sketch method, to tune during the build:
1. For each longitude, find the most equatorward latitude (between 40° and 80°) where the value is at least 8.
2. Where no cell reaches 8, fill in by straight interpolation between neighboring longitudes that do.
3. Smooth with a running average over ±20° of longitude.
4. Eyes line = that edge minus 8° of latitude (SWPC says bright aurora can be seen from as far as about 1000 km away). Camera line = the edge minus 13°.
Mirror everything for the southern hemisphere.

**Checking the lines** (my call; not a ship-blocker, since the lines are labeled as estimates). No public archive of old OVATION files in the live format is known, so: (a) on a few active nights, compare the lines with NOAA's remaining "tonight" view images; (b) run the future-ring method with large Kp jumps (to Kp 7, 8, 9) and check the lines land near where people reported auroras in the May 2024 and October 2024 storms (eyes deep into the US and Europe at Kp 9; phone cameras much farther south). Adjust the offsets, show the user the results, and move on.

**Estimated future rings** (approach 1). Kp now is the Kp forecast's 3-hour row that contains the current time (its `estimated` value). The 1-minute feed (`planetary_k_index_1m.json`) jumps around too much for this (0.0 one minute, while the 3-hour value was 1.67, on 2026-11-30), so it's only shown as a number in Advanced mode. For a future block with forecast Kp, difference ΔKp = forecast − now. Starting from NOAA's latest grid:
1. **Turn it with the clock.** The ring stays lined up with the Sun while Earth turns under it, so its bright night side moves about 15° of longitude west every hour, around the geomagnetic pole (about 80.8°N, 72.7°W), not the geographic pole. Rotate the grid into geomagnetic coordinates (one `d3.geoRotation`), shift longitudes by −15° × the hours between now and the block's middle, and rotate back. Without this, a 3pm visit would put tonight's ring with its dim day side over the visitor.
2. **Grow or shrink it.** Move every value equatorward by 2.5° × ΔKp of geomagnetic latitude (poleward when negative).
3. **Brighten or dim it.** Multiply by 1.35 to the power ΔKp (so a falling Kp dims the ring but never erases it), clamped to 0–100.
The numbers are a starting point, tuned with the line check above. The lines and the answer card are worked out from the estimated grid the same way.

**Refreshing.** OVATION every 5 minutes while the page is visible (the file is regenerated about every 5 minutes); the 1-minute Kp (Advanced only) every 5 minutes; the Kp forecast and alerts every 30 minutes. Pause while the tab is hidden.

**When NOAA is down or slow.** Keep the last good data in memory and show its time ("NOAA's forecast from 8:52pm"). If nothing has loaded, the globe shows land and the place with a plain message ("Couldn't reach NOAA right now. Try again in a few minutes.") and the answer card says nothing rather than guess.



## Data sources

All checked 2026-11-26: every NOAA SWPC feed below sends `Access-Control-Allow-Origin: *`, so browsers fetch them directly and **no Cloudflare Worker is needed**. They send `Cache-Control: max-age=60`.

| What | URL | Size | Updates | Notes |
|---|---|---|---|---|
| Aurora ring now (OVATION) | `services.swpc.noaa.gov/json/ovation_aurora_latest.json` | ~900 KB raw, ~150 KB gzipped | about every 5 min; 30–90 min ahead | Has "Observation Time" and "Forecast Time" |
| Kp forecast, 3 days | `services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json` | ~7 KB | several times a day | `observed`, `estimated`, `predicted` rows, with `noaa_scale` (G1…) |
| Kp this minute (Advanced) | `services.swpc.noaa.gov/json/planetary_k_index_1m.json` | ~28 KB | every minute | `estimated_kp` of the last row; too jumpy to drive the estimates |
| Storm watches | `services.swpc.noaa.gov/products/alerts.json` | ~38 KB | when issued | text messages; parse "WATCH: Geomagnetic Storm Category G1 Predicted" |
| Storm scales | `services.swpc.noaa.gov/products/noaa-scales.json` | ~1 KB | minutes | G levels today and next days (The Sun today uses this too) |
| Solar wind (Advanced) | `services.swpc.noaa.gov/products/summary/solar-wind-mag-field.json` and `.../summary/solar-wind-speed.json` | tiny | minutes | Bt, Bz, speed |
| Coastlines | `world-atlas` package, `land-110m.json` (Natural Earth) | ~55 KB | never | Natural Earth is public domain |
| Clouds | Open-Meteo, already used by Starling | small | hourly | free for non-commercial use with credit (already credited) |

**Licenses.** NOAA data is a US Government work in the public domain. Credit "Aurora forecast: NOAA SWPC" near the globe and on the Credits page; don't use NOAA's logo or suggest endorsement; always show the forecast time; never present Starling's estimates (future rings, lines, answer words) as NOAA's. Natural Earth is public domain. d3 is ISC-licensed, topojson-client is ISC.

**Limits.** OVATION only looks 30–90 minutes ahead; everything later is the Kp-based estimate. Kp is one number for the whole planet, so it can't say which side of the ring will be strongest later.



## Accessibility

Checked against Starling's accessibility-first rules:
- **Every picture has words.** The answer card says the result in words. The globe has an accessible name and a one-sentence description that updates ("The aurora is strongest over northern Canada and Norway. It's about 1,150 km north of you."). Tap readouts are announced in a polite live region.
- **Never color alone.** Strength steps have names (in readouts and the bar), the time strip has words and bar heights, the eyes and camera lines differ by solid vs dotted as well as color, the "You" dot has a label.
- **Keyboard.** The globe is focusable: arrow keys turn it, Enter reads the spot at the center, a "Turn back to me" button resets. The time strip is a row of buttons with arrow keys.
- **Touch targets** at least 44px (time blocks, buttons). Dragging is never the only way: the time strip and buttons do everything.
- **200% zoom and phones.** The globe scales to the column width; cards stack in one column on phones.
- **Contrast.** Text at least 4.5:1 on its card. The strength steps are decoration with words beside them, but adjacent steps should still be told apart on a phone outside (check in the mockup).
- **Reduced motion.** No automatic spinning; the globe only moves when the visitor drags or presses keys; any fade between time blocks is instant.
- **Red light.** All globe colors become theme tokens (`--aurora-1` to `--aurora-5`, `--globe-ocean`, `--globe-land`) with hand-tuned red values, like the sky tokens.



## Connections to other parts of Starling

- **Tools page.** When built: `ready: true` and a `Scene` in `toolList.js` (a small globe with the teal ring, designed with the mockup), plus the route in `App.jsx`.
- **The Sun today.** Links here when NOAA expects a storm (its spec, and `sun-to-aurora.md` in the shared notes). This page links back once The Sun today is ready, and matches its CME wording.
- **Sky map.** Its planned aurora layer should reuse this tool's grid and contour code (`src/aurora/`) and link here for details. Note for that session: `aurora-to-sky-map.md` in the shared notes folder.
- **Tonight's living sky.** Later, Tonight's sky band shows the approved aurora ribbons (`src/components/Aurora.jsx`) when this tool's eyes answer is Possible or Likely for the shown moment. Separate work.



## References

Captured with headless Chrome on 2026-11-26.
- **University of Alaska Fairbanks Geophysical Institute aurora forecast:** the closest model for the time strip (colored 3-hour Kp blocks that update a map) and its plain sentence ("visible overhead from … low on the horizon from …"). Cramped, dated map.
- **Icelandic Met Office aurora forecast:** pairs the aurora number with clouds, darkness and the Moon. Basis for "Tonight at your place".
- **NOAA SWPC aurora dashboard:** live globes and "tonight / tomorrow night" images. Harsh red and green; source of the user's inspiration picture.
- **SpaceWeatherLive:** every number but busy (ads, sidebars, tables). An example of what to avoid.
- **Aurorasaurus:** citizen sightings on a map. A possible future link or data source, not v1.
- Phone apps (My Aurora Forecast, Hello Aurora, Glendale) couldn't be captured; screenshots from the user welcome.



## Open questions

- **Line offsets and answer thresholds** (8° and 13°, 300 km) are first guesses; they get tuned with the line check during the build.
- **Future-ring factors** (2.5° and ×1.35 per Kp) likewise.
- **Red-light values** for the globe tokens: settled in the mockup.
- **Best bets list:** which towns, and whether to show 3 or 5.



## Left to the builder

File and component names (proposal: math in `src/aurora/` with tests, globe and parts in `src/components/aurora/`, page in `src/pages/Aurora.jsx` and `.css`), exact sizes and spacing (settled in the mockup), the step names' wording (user edits copy), and how the data hooks are split.

Mockup round 1 (`mockups/tool-aurora.html` and `.jsx`, live page, storm sample, Advanced mode, phone view, two tile pictures) was shown on 2026-11-30 and the user said it "looks good". Tile picture picked by the user on 2026-11-30: option 1, the approved ribbons over the hills on the raised block (`SceneRibbons` in the mockup). Next: the build plan.
