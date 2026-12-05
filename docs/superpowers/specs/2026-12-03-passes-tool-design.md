# Space station passes design

Date: 2026-12-03. Status: approved by the user on 2026-12-03 (including satellite.js); mockups next. Builds on the prep notes in `2026-11-23-space-station-passes-notes.md`.

Tile: id `passes`, "Space station passes", "See when the station flies over you!", route `/tools/passes`, group "Catch something special".



## Why

Seeing a space station glide over is one of the easiest "wow" moments in the sky: no gear, a few minutes, right from home. The user built this for "the nerds who are curious", people who want to step outside and watch it go over. The page answers one question first: **when do I go outside, and where do I look?**



## Goals

- The next visible pass is the first thing on the page, in plain words: when, which way to face, how high, how bright, how long.
- Every visible pass for the next 7 days, for the ISS, Tiangong and Hubble.
- Honest about the weather (clouds from Tonight's forecast) and about passes that are low or faint.
- Accessible first: readable at a glance outside on a phone, every drawing said in words, works with keyboard, screen reader, 200% zoom and red light.



## Non-goals

- Reminders or notifications (need a server).
- Starlink trains, other satellites, rocket launches.
- A live world map of where the station is right now (N2YO and NASA already do this; it doesn't help someone in their backyard).
- Daytime passes. Only passes you can actually see are listed.



## Anti-goals

- A wall of degrees and numbers by default (Heavens-Above's table). Numbers belong to Advanced mode.
- Red/green weather coding, ads-and-tables clutter (N2YO).
- Overpromising: a prediction that's off by minutes, or a "bright" pass that turns out faint, breaks trust.



## Decided with the user

- **Where:** its own tool under Sky tools, not on the Calendar (passes are short-term). Tonight's "Up tonight" mentions a bright pass and links here.
- **Objects:** the ISS, Tiangong and Hubble (2026-11-26). Hubble is included as a bonus even though it's faint and only visible below about 43° latitude.
- **Layout A, "next pass first"** (2026-11-26): a big card for the next pass with one drawing of its path and plain-word steps, then the rest of the week below. Tapping a row shows that pass in the big card.
- **Process:** plan → the user's approval → mockups → build.
- **The draft of 2026-11-26** (Hubble as a bonus catch, brightness in everyday comparisons, low-pass notes, 7 days, cloud notes, "fades out" wording, empty states that explain why, the Up tonight line, the tile scene, no reminders or Starlink). The user had no corrections and asked to develop the tool (2026-12-03).



## Approaches

1. **CelesTrak orbit data + the satellite.js library, all in the browser (picked by Claude).** CelesTrak gives each station's latest orbit for free and lets browsers fetch it directly (checked 2026-11-26). satellite.js (MIT license) runs the standard SGP4 orbit model, the same one Heavens-Above and NASA use. Starling works out the passes itself, so nothing about the visitor's location leaves their device. Adds one small library.
2. **A pass-prediction service like N2YO.** Less math for us, but it needs a secret key (so a server), has rate limits and terms, and sends the visitor's location to a third party.
3. **Writing SGP4 ourselves.** No new library, but it's hundreds of lines of delicate orbit math that satellite.js has already tested.

Approach 1 needs the user's OK to add satellite.js.



## The page

From top to bottom, inside the usual 1120px column, with the shared teal back arrow:

**Title and line.** "Space station passes", "See when the station flies over you!" and the place and date line Tonight uses.

**Next pass card** (the hero, Finch-style solid rounded card):

- "Next pass", the station's name, the day and time ("Tonight at 6:42pm") and how long until then ("in 2 hours", kept current).
- **The path drawing** (see below).
- A facts row: brightness word, how high (fists), how long it's visible, clouds.
- Three timed steps in compass words and fists:
  - "6:42pm Appears low in the west-northwest"
  - "6:45pm Highest: about 4 fists up, in the southwest"
  - "6:48pm Fades out in the southeast" (or "Sets in the southeast" when it reaches the horizon still lit)
- When another pass is picked from the list, the heading becomes that pass ("Thursday's ISS pass") with a "Back to next pass" link.

**The week** (one card, grouped by night: "Tonight", "Tomorrow night", "Saturday, Dec 6"):

- Each row: time, station, brightness word, height in fists, and short notes ("Low", "Clouds likely", "Harder to spot" for Hubble).
- A row is a button; the picked row is highlighted with more than color (a teal bar plus bold text).

**How to spot it** (a small card): it looks like a steady bright star moving smoothly, with no blinking (planes blink); it crosses in a few minutes; it often fades out partway across as it moves into Earth's shadow; no binoculars needed.

**Meet the stations** (a small card): one or two warm lines each. ISS: people live aboard, about 420 km up, goes around Earth 16 times a day. Tiangong: China's space station. Hubble: the famous telescope, no crew, smaller and fainter.

**Credit line:** orbit data from CelesTrak, positions worked out by Starling with satellite.js, clouds from Open-Meteo.



## The path drawing

Two versions go in the mockups for the user to pick:

1. **Horizon view (Claude's pick).** A wide strip of sky over Starling's hills, as if you're facing that way: compass letters along the bottom, fist marks up the side, and the path drawn as an arc with dots for appear, highest and fade out. Easiest for beginners ("look this way, this high") and it fits Starling's sky-meets-ground look. Overhead passes, which cross half the sky, need care: the strip shows the whole half of the sky the pass crosses.
2. **Looking up.** A round sky like a star chart: the edge is the horizon, the middle is straight overhead, with the path across it. Handles every pass the same way and matches Heavens-Above and the ISS Detector app, but east and west look flipped to beginners.

Either way: flat shapes, theme colors only (so red light works), no labels inside the sky except compass letters, and the three steps are the text version for screen readers. With motion allowed, a small dot can glide along the path once when the card opens; it stays still with reduced motion or Pause animations.



## Advanced mode

Adds the numbers: height and direction in degrees, brightness as a magnitude, distance in km, and times to the second. Hobbyist mode never shows degrees.



## Empty and error states

- **No visible passes this week, though the station comes over:** "The ISS only passes over in daylight this week. Visible passes usually come back within a week or two."
- **A station that never gets high enough here:** "Tiangong and Hubble never rise high enough to see from Oslo." Shown once, quietly, under the week.
- **No location yet:** the sample place with Starling's usual "(sample)" tag and the Set location pill.
- **Orbit data can't be fetched and there's no saved copy:** "Couldn't reach the orbit data right now." with a Try again button.
- **Saved orbit data older than 3 days:** passes still show, with "Times may be a few minutes off until we can get fresh orbit data."



## Up tonight on Tonight

When a pass worth seeing happens tonight (brightness at least "As bright as the brightest stars" and at least 2 fists high), Up tonight adds one line, for example "The ISS flies over at 6:42pm. Very bright!", linking to `/tools/passes`. Otherwise nothing changes on Tonight.



## Tools tile scene

A small flat scene: Starling's hills and a few stars, with the station as a bright dot gliding across on a soft dashed arc. Two or three versions go in the mockups. It moves only when motion is allowed.



## Data and math

- **Orbit data:** CelesTrak GP JSON, one request per station: `CATNR=25544` (ISS), `48274` (Tiangong's Tianhe module), `20580` (Hubble). Saved in localStorage for 12 hours, reusing the comet store's pattern (fetch, cache, fall back to the old copy when a fetch fails, inject fetcher and storage in tests). Follow CelesTrak's usage policy: never fetch the same object more than once in 2 hours.
- **Finding passes:** step through the next 7 days (about every 30 seconds, then refine the edges to the second) and find when each station climbs above 10°.
- **Visible part of a pass:** the stretch where the station is above 10°, the visitor's sky is dark (Sun below −6°), and the station is still in sunlight (not in Earth's shadow, worked out from the Sun's position via astronomy-engine). A pass is listed only if it has a visible stretch.
- **Steps:** appear = start of the visible stretch, highest = its highest point, end = its last point, worded "fades out" when it ends in Earth's shadow and "sets" when it ends at the horizon.
- **Brightness:** an estimate from each station's standard brightness, its distance and the Sun–station–you angle. The standard values get checked against Heavens-Above before trusting them. Words: brighter than about −2 "Brighter than any star", up to 0 "As bright as the brightest stars", up to 2 "Like a Big Dipper star", fainter "Faint, easy to miss". Passes fainter than about magnitude 3.5 are dropped, since nobody could see them (Claude's call).
- **Low passes:** a pass that peaks under 2 fists (about 20°) gets "Low: find an open view to the [direction]."
- **Clouds:** Tonight's existing Open-Meteo forecast (8 days, hourly). "Clouds likely" when cloud cover at that hour is 60% or more; nothing said otherwise.
- **Time zones:** times in the place's own time zone, like the other tools.
- **Speed:** about 60,000 orbit calculations for 3 stations over 7 days takes well under a second in the browser; recompute when the place changes or the data refreshes.



## Checking it

Compare a week of computed passes for Kansas City with Heavens-Above: start, highest and end times within a minute, highest point within 2°, brightness within half a magnitude. Tests cover the pass search, the shadow test, the wording (fists, compass words, "fades out" vs "sets"), the brightness words and every empty state, with fixed orbit data so nothing hits the network.



## Accessibility

- The path drawing is decorative for screen readers; the three steps say the same thing in words.
- Rows are real buttons with full sentences for screen readers ("Tonight, 6:42pm, ISS, brighter than any star, 4 fists high, 6 minutes").
- Nothing relies on color alone; the picked row has a bar and bold text.
- Touch targets at least 44px; works with keyboard (Tab to rows, Enter to pick), 200% zoom and red light.
- The "in 2 hours" countdown updates quietly and is not announced over and over.
- Motion only when allowed.



## References

- **NASA Spot the Station:** a plain list (date, time, visible minutes, max height, appears/disappears with degrees and compass letters). Clear and trusted, but dry and all degrees. Its headless capture came back blank.
- **Heavens-Above:** the accurate standard, with a table and a round sky chart for each pass. Dense and degree-heavy; its page was covered by an ad in the capture.
- **N2YO:** a 10-day table and live tracking map. Busy and dated.
- **ISS Detector (phone app):** a countdown to the next pass and a round radar-style path. The friendliest of the four; the countdown idea is borrowed.
- Screenshots from the user of any of these, especially ISS Detector, would help the mockups.



## Files (builder's call, following the other tools)

`src/pages/Passes.jsx`, `src/components/passes/` (next pass card, path drawing, week list), `src/sky/passes/` (orbit store, pass search, words), `src/components/tools/PassesScene.jsx`, a route in `App.jsx`, `ready: true` in `toolList.js`, credits for CelesTrak and satellite.js.



## Left to the builder

The exact step size and refinement, the brightness constants (after checking Heavens-Above), the shadow model's details, file names, and small wording.

Settled while building (2026-12-04): standard brightness (at 1000 km, half lit) ISS −2.3 and Tiangong −0.5, tuned so the 6 passes Heavens-Above listed for Kansas City (Dec 3–12) are within 0.5 magnitude. Hubble keeps 2.0, unchecked, because Heavens-Above listed no Hubble passes for Kansas City that week. Every start, highest and end time came out within a minute, and every highest point within 2°.
