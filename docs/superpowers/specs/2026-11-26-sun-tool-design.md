# The Sun today tool: design

Date: 2026-11-26
Status: approved by the user on 2026-11-26 (builder check done the same day). Mockup approved 2026-11-30; built the same day (plan: docs/superpowers/plans/2026-11-30-sun-today.md).
Tile: `sun` in `src/components/tools/toolList.js` ("Today's sunspots and flares, straight from NASA!")
Route: `/tools/sun`
Mockup (after approval): `mockups/tool-sun.html`
Sibling: the Moon map tool (`2026-11-26-moon-map-tool-design.md`). The user wants The Sun today to be "a reflection of it, but for the Sun", so the two share a layout, card pattern, ruler and zoom.



## Why

The user picked this tool to fill the "Look closer" group. It's for **someone curious exploring the Sun for fun** (the user, 2026-11-26). NASA's Solar Dynamics Observatory (SDO) photographs the Sun all day, every day, and the pictures are free to use. Most sites that show them are either science dashboards (SpaceWeatherLive, NOAA) or a bare grid of colored suns (NASA's own SDO page). Starling's version explains what you're looking at in plain words, lets you watch the sunspots turn across the Sun over the past week, and shows how to see the spots yourself, safely.

The Sun also matters to Starling's night sky: big flares often come with a burst of solar material (a coronal mass ejection, or CME) that can reach Earth one to three days later and spark auroras. Strictly speaking, the flare itself doesn't cause the aurora; the CME that often comes with it does. The page says this accurately.



## Goals

- The newest real NASA picture of the Sun, big, with today's sunspot groups marked and listed.
- Four views of the Sun to choose from, each with one plain line saying what you're seeing.
- A card for each sunspot group: how big it is compared to Earth, how likely it is to flare, which way it's turning.
- A ruler of days to watch the spots roll across the Sun over the past week.
- This week's flares explained in plain words, with a link to the Aurora tool when a storm is on the way.
- A clear safety warning, and a short "See it yourself, safely" section.
- Accessibility first (see Accessibility).



## Non-goals (for now)

- CME and coronagraph pictures, solar wind numbers, magnetic field (Kp) numbers. Those belong to the Aurora tool.
- Movies. NASA's 48-hour movie is 34 MB, too heavy for phones.
- The solar cycle (sunspot numbers over the years). Could be a later "Bigger picture" section.
- Pictures from before the past week, and Flares or Glowing loops pictures for past days (see Data).
- Sunrise and sunset times (Almanac), eclipses (Calendar), notifications (need a back-end).
- Recoloring the pictures into Starling's palette. That needs a small server (approach 2), which can be added later.



## Anti-goals

- A dashboard wall of boxes, tables and charts (SpaceWeatherLive, NOAA's SWPC homepage).
- Science jargon on the surface: wavelengths in ångströms, "AIA 131", magnetic class codes like "βγδ", "active region". The plain words come first; a technical name may sit in small text in a card.
- Alarm: red warning colors, flashing, or "X-CLASS FLARE!" shouting. Starling has no alarming red UI. A big flare is exciting, not scary. The one serious message is the eye safety warning, and it's calm and firm, not loud.
- Glass panels, outlines, ALL CAPS labels, eyebrows (see the visual-direction memory).
- Information carried only by the picture or only by color.



## Constraints

- Starling's style: solid rounded cards separated by fill only, the softened palette, Nunito for text, Fraunces `'SOFT' 100` for headings, sentence case, warm short copy.
- No sky band (only Home and Tonight have one).
- No server and no new packages: everything runs in the visitor's browser, on GitHub Pages.
- The pictures are NASA's, in NASA's colors. They can't follow red light through theme tokens (see Red light).
- Code style: uppercase section headers, blank lines between sections, no other comments, only the classes that are needed.
- Motion stops for `prefers-reduced-motion: reduce` and `:root.still`.



## Approaches

How the page gets its pictures and data. The user picked **1** (2026-11-26).

1. **Straight from NASA and NOAA in the visitor's browser (picked).** Pictures load from NASA's addresses as plain images, trimmed to a circle around the Sun (which hides NASA's printed date stamp). NOAA's numbers load straight from NOAA, which allows it. Starling's own math places the group numbers on the picture. Red light puts a color filter on the picture. Nothing to build or keep running; the pictures keep NASA's colors.
2. **Through a small Starling helper.** The Cloudflare Worker already planned for 7Timer would fetch and store the pictures, so Starling could recolor them into its palette and read their exact times. One more moving part, and that Worker doesn't exist yet. Can be added later without redoing the page.
3. **Helioviewer.** A NASA/ESA-funded service that makes clean pictures for any moment. Slow (it makes each picture on request), and another service to depend on. Dropped.

Earlier choices, also the user's:
- **Purpose:** someone curious exploring the Sun for fun.
- **Mirror the Moon map:** same layout, card pattern, ruler and zoom.
- **Four views (option B):** Sunspots, Flares, Glowing loops, Magnetic field. Not two (hides the prettiest pictures), not all ten (too much).
- **Include a short "See it yourself, safely" section.**



## What's on the page

```
 The Sun today                                          (Fraunces title)
 3 sunspot groups today, the biggest about 4 Earths wide.
 One small flare overnight. A calm day on the Sun!

 ┌ Never look at the Sun without a proper solar filter. How to look safely ↓ ┐

 ┌──────────────────────────────────┬──────────────────────────────┐
 │ [Sunspots|Flares|Loops|Magnetic] │ Sunspots today               │
 │                                  │  ◎ Group 4579  2 Earths wide │
 │           .-"""""-.              │     Turning out of view      │
 │         .'   •4582  '.           │  ◎ Group 4581  smaller than  │
 │        |           •4579    [+]  │     Earth                    │
 │         '.       •4581.'    [−]  │                              │
 │           '-.....-'   · Earth    │ Chance of a flare today      │
 │ Bright patches are hotter spots… │  Small 10% · Medium 1% · Big 1%│
 ├──────────────────────────────────┴──────────────────────────────┤
 │  Today · Thu, Nov 26 · 4:45pm                                    │
 │  ◁ ──|──Mon──|──Tue──|──Wed──|──Thu──|──Fri──|──Sat──|──▲ ▷      │
 └──────────────────────────────────────────────────────────────────┘

 Flares this week          (list: day and time, size in words, the letter)
 Could this bring an aurora?   (only when NOAA expects a storm) → Aurora
 See it yourself, safely   (warning, eclipse glasses, pinhole, solar filter)

 Pictures courtesy of NASA/SDO and the AIA, EVE, and HMI science teams.
 Sunspot and flare data from NOAA's Space Weather Prediction Center.
```

- **Title and summary line** (my call): "The Sun today", then one or two plain sentences built from the data: how many sunspot groups, the biggest one's size, flares in the past day, and a mood word (calm / busy / very busy) from the biggest flare in 24 hours. Inspired by spaceweather.com's one-line explanation under its daily Sun.
- **Safety strip** (my call): one calm line under the summary, always visible, linking down to "See it yourself, safely". A solid card in a quiet surface color with an eye icon, not red.
- **The picture** fills the left two-thirds on wide screens; the list sits on the right. On phones the list goes under the picture. Same proportions as the Moon map.
- **View switch** above the picture: four buttons (Starling's existing `OptionSwitch`). Under the picture, one line saying what this view shows.
- **Earth to scale** (my call, from Helioviewer's "Earth scale" box): a tiny Earth dot beside the Sun, the correct size (the Sun is 109 Earths wide), labeled "Earth, to scale".
- **Sunspots today:** the groups with sunspots today, biggest first. Each row: group number, size in Earths, and one short note (turning into view / facing us / turning out of view). Tapping a row or a marker on the picture opens its card. Under the list, today's flare chances for the whole Sun.
- **Zoom:** + / − buttons, pinch, trackpad or scroll wheel, up to 2× (NASA's 2048 px picture). Drag to pan when zoomed. Same as the Moon map.
- **Ruler of days** under both, looking and working like the Moon map's ruler: the past 7 days plus today, a notch every hour (my call), day names under midnight, today's newest picture at the right end, nothing in the future, back-to-today arrow. My call: a separate `SunRuler` that reuses `useNotchWheel` unchanged, rather than changing `MoonRuler`, because `MoonRuler` is built around nights and changing it would touch Tonight's Moon panel. Keys match the Moon ruler's pattern: arrows move a day, Shift+arrow one notch, Home/End jump to the first day and to now.
- **Flares this week:** see Flares.
- **Could this bring an aurora?** see Aurora link.
- **See it yourself, safely:** see Safety.
- **Credit line** under everything (NASA's requested wording plus NOAA).



## The four views

| Button | NASA picture | What you're seeing (draft line, user edits copy) |
|---|---|---|
| Sunspots | HMI Intensitygram, colorized (`HMIIC`) | The Sun's surface in ordinary light, the way a solar filter shows it. Dark spots are cooler patches where magnetism holds back the heat. |
| Flares | AIA 131 Å (`0131`) | Very hot gas, over 10 million degrees. Flares show up here as sudden bright white flashes. |
| Glowing loops | AIA 171 Å (`0171`) | The Sun's outer air. Glowing loops trace magnetism arching up above the sunspots. |
| Magnetic field | HMI Magnetogram (`HMIB`) | Magnetism on the surface. White areas point one way and black areas the other. Sunspot groups with both packed close together are most likely to flare. |

- The view's name and line are always in words, so nothing depends on the picture's colors.
- Sunspot markers show on every view (they line up because all four are aligned with the Sun's north up).
- On past days of the ruler, only Sunspots and Magnetic field have pictures (see Data). The other two buttons stay enabled; choosing one shows the Sunspots picture with a short line: "NASA only keeps today's Flares picture handy. Here are the sunspots that day." (my call; see Open questions.)



## Sunspot markers and cards

**Markers** (my call): a small ring at each group's position with its number beside it, real HTML over the picture so it stays sharp and screen readers can reach it. 44 px tap area. Groups without spots (NOAA lists some plain bright patches with no area) are left out.

**Where they go:** NOAA gives each group's position as latitude and distance from the Sun's middle line (e.g. `S06W62`: 6° south, 62° west), measured at midnight UTC. Starling turns that into a spot on the disk using the Sun's tilt toward us that day (the B0 angle, within ±7.25°), and moves the spot along by the Sun's turning (about 13.2° a day) for the hours since midnight. NASA's pictures are always solar-north-up and centered, so only the Sun's radius in each picture is needed (measured once per picture size).

**The card** (copies the Moon map's pattern: on wide screens it replaces the right column with a back button, so it never covers the picture; on phones it's a bottom sheet; no page address of its own):

- **Name:** "Sunspot group 4579" (Fraunces). Small text: "NOAA active region 4579".
- **Size** (my call, after the builder check pointed out width and area differ by a square root): two plain facts.
  - **Width** for the headline, list rows and markers: "About 2 Earths wide", from NOAA's `extent` (how many degrees the group spreads east to west; one degree on the Sun is about 12,140 km, Earth is 12,742 km wide).
  - **Area** in the card only: "Its dark spots together cover about as much as 1 Earth", from NOAA's `area` (millionths of the Sun's visible half; Earth's disk is about 42 millionths). The builder double-checks both conversions against a reference.
  - Plus the number of spots ("1 spot").
- **Can you see it yourself?** "Big enough to spot through eclipse glasses!" only above the size threshold (see Safety and Open questions); otherwise "Too small to see without a telescope and solar filter."
- **Which way it's turning:** from its distance east or west of the middle. East side: "Just turned into view. It'll face Earth in about N days." Middle: "Facing Earth right now." West side: "Turning out of view in about N days." (N from 13.2° a day.)
- **How calm it is:** NOAA's magnetic class in words: simple (α) "calm and simple", β "a bit tangled", βγ / βγδ "very tangled, most likely to flare". The code sits in small text.
- **Flare chances today:** NOAA's per-group chances for small (C), medium (M) and big (X) flares, as percentages with words.
- **Flares it made:** counts of C, M and X flares from this group today, from NOAA.
- **On past days:** the card shows that day's numbers (NOAA keeps 30 days).



## Flares

- **Flares this week:** a list from NOAA's GOES X-ray flare feed (7 days). Each row: day and time in the visitor's time zone, the size in words, and the letter with number in small text ("Medium flare · M2.1"). Newest first. Only C class and above (B and A are too small to matter here; my call).
- **Sizes in plain words** (a short explainer above the list): "Flares are graded by letter, and each letter is 10 times stronger than the last. C is small, M is medium and can briefly disturb radio near the poles, X is big." Small, medium and big each get their own small icon (shape, not only color).
- **Which group made it:** the 7-day feed doesn't name the group, so the list doesn't either; each group's card shows its own flare counts (my call; see Left to the builder).
- **Quiet week:** "No flares bigger than tiny this week. The Sun's resting!" (copy for the user to edit).
- **Today's chances for the whole Sun:** NOAA's daily forecast of small, medium and big flare chances, shown under Sunspots today.



## Aurora link

Shown only when NOAA's space weather scales forecast a geomagnetic storm (G1 or higher) for today or the next two days, or when an M or X flare happened in the past 3 days (my call). Text example: "Could this bring an aurora? NOAA expects a minor storm tonight. Big flares often send a cloud of solar material toward Earth that can spark auroras a day or two later." A button: "Check the Aurora tool". Until the Aurora tool is ready (`ready: false` in `toolList.js`), the section shows without the button, so it never leads to a "Coming soon" dead end (my call). When nothing's expected, the section is hidden (not an empty box). The Aurora tool's plan isn't written yet; a note in the shared notes folder asks it to link back to this page.



## Safety: "See it yourself, safely"

The user asked for a clear warning. The wording below is a draft that the user and Claude check against the American Astronomical Society's solar viewing safety pages before the build.

- **The warning** (also in the strip near the top): "Never look at the Sun directly, or through binoculars, a telescope or a camera, without a proper solar filter. It can blind you in seconds, and it doesn't hurt while it happens."
- **Three safe ways**, each with a small illustrated icon in a soft well:
  - **Eclipse glasses** meeting the ISO 12312-2 standard. Sunglasses are not safe, even very dark ones. Today: "Group 4579 is big enough to spot through eclipse glasses!" or "Today's spots are too small to see this way."
  - **A pinhole or binocular projection** onto white card: never look through the binoculars, only at the card.
  - **A telescope with a solar filter** that covers the front of the telescope. Never use the small filters that screw into the eyepiece; they can crack.
- No product links or shops.



## Data sources, licenses and limits

All checked on 2026-11-26.

| What | Address | License / credit | Limits |
|---|---|---|---|
| Newest pictures | `https://sdo.gsfc.nasa.gov/assets/img/latest/latest_{512,1024,2048}_{HMIIC,0131,0171,HMIB}.jpg` | Not copyrighted; non-commercial and public education use "strongly encouraged". Requested credit: "Courtesy of NASA/SDO and the AIA, EVE, and HMI science teams." | Updated about every 15 min. About 45 KB (512), 200–400 KB (1024). No CORS header, so they work as `<img>` but can't be drawn into a canvas or recolored. Each has a printed date stamp in the corner (hidden by the circle trim). Exact time not readable from the browser. |
| Sunspots and Magnetic field at exact times | `https://sdo.gsfc.nasa.gov/assets/img/browse/YYYY/MM/DD/YYYYMMDD_HHMM00_{1024,2048}_{HMIIC,HMIB}.jpg` at :00, :15, :30, :45 | Same | Predictable every 15 min (tested 2026-11-19 to 26). Newest ones appear about 30–60 min after they're taken. This is how the ruler's past days and the exact time of the newest Sunspots picture work. Flares and Glowing loops archive names have changing seconds, so they can't be guessed. |
| Sunspot groups | `https://services.swpc.noaa.gov/json/solar_regions.json` | US government data, public domain. Credit NOAA SWPC. | CORS allowed. 117 KB, 30 days of daily entries. Updated once a day, just after midnight UTC. |
| Flares this week | `https://services.swpc.noaa.gov/json/goes/primary/xray-flares-7-day.json` | Same | CORS allowed. 13 KB. Updated every minute. No group named. |
| Flare chances (whole Sun) | `https://services.swpc.noaa.gov/json/solar_probabilities.json` | Same | CORS allowed. Daily. |
| Storm forecast | `https://services.swpc.noaa.gov/products/noaa-scales.json` | Same | CORS allowed. G scale for today and the next two days. |

- **Which picture sits at the right end of the ruler, and its time** (my call, after the builder check):
  - **Sunspots and Magnetic field** use the newest exact-time archive picture (usually 30–60 minutes old). That time drives the time line, the screen-reader label, the marker positions and the "late picture" check.
  - **Flares and Glowing loops** use NASA's `latest_` picture, which is usually newer but has no readable time. The line under it says "NASA's newest picture, taken within about the last hour". The markers stay where they are for the Sunspots time, which is close enough at this size (the Sun turns about 0.5° an hour).
- The page refreshes the newest picture and NOAA data every 15 minutes while it's open (my call), adding the 15-minute slot to the address so the browser doesn't show an old copy.
- **When NASA's picture is late:** SDO has daily gaps during its eclipse seasons (Feb–Mar and Sep–Oct) and occasional outages. If the newest exact-time Sunspots picture is more than 2 hours old, the line under the picture says so ("NASA's newest picture is from 9:15am").
- **When something fails to load:** the picture area shows a calm drawn Sun (the tile scene) with "NASA's picture didn't load. Try again in a few minutes." The NOAA sections each say what's missing instead of disappearing.
- **Credits page:** add NASA SDO and NOAA SWPC lines during the build, not now.



## Red light

The pictures are NASA's colors, not Starling's tokens. In red light mode the picture gets a CSS filter that turns it into dim red tones (grayscale, then a red tint, lowered brightness), the same idea the Moon map uses for a natural photo. Markers, Earth dot and all text use theme tokens and follow red light normally.



## Accessibility

Checked against the accessibility-first list:
- **Text for every visual:** the picture has `role="img"` and a label in words ("NASA picture of the Sun's surface, 4:45pm today, with 3 sunspot groups marked"). The summary line, the Sunspots today list and the cards carry everything the picture shows.
- **Not color alone:** each view is named in words; the magnetic view's white and black are explained in words; flare sizes have words, letters and icon shapes.
- **Touch targets:** markers, rows, view buttons, zoom buttons and ruler arrows are at least 44 px.
- **Keyboard:** every marker, row, view button and zoom button is a real button. The ruler keeps the Moon map's keys. Escape closes a card and returns focus to what opened it.
- **Screen readers:** markers announce "Sunspot group 4579, about 2 Earths across". When the ruler moves, the time line is a polite live region.
- **200% zoom and phones:** the layout stacks; the picture scales to the column width.
- **Motion:** zoom glides briefly; instant with reduced motion and `:root.still`. The ruler's glide follows the Moon map's.
- **Safety warning** is plain text near the top, not inside an image or behind a click.



## References

Captured 2026-11-26 with headless Chrome (screenshots in this session's scratchpad, not in the repo):
- **spaceweather.com:** its sidebar "Daily Sun" with group numbers and one plain sentence underneath. Take: the plain sentence. Avoid: tiny unlabeled numbers on the picture, the crowded page.
- **SpaceWeatherLive solar activity page:** group labels over NASA's picture and a table of groups. Proves the markers work. Avoid: the wall of boxes, ads, codes like "HSX" and "α" with no explanation.
- **NASA SDO "The Sun Now":** all channels in a grid named by wavelength. Take: the pictures. Avoid: wavelength names and ten identical boxes.
- **Helioviewer:** a tiny "Earth scale" box. Take: Earth to scale. Avoid: a science tool's toolbar.
- **NOAA SWPC homepage:** the data source; a dashboard, not for the curious.
- **Moon map tool** (Starling, same day): layout, card, ruler, zoom.



## Left to the builder

- Exact sizes, spacing, and the breakpoint where the list moves under the picture.
- The Sun's radius in pixels in each NASA picture size (measure once), and the circle trim's size so the Flares and Glowing loops glow just past the edge still shows.
- The B0 tilt formula (Meeus, chapter 29, a few lines) and the rotation math for markers.
- How to find the newest exact-time Sunspots picture (try the latest 15-minute slots going back until one loads).
- Preloading neighbor pictures while scrubbing the ruler, and showing the previous picture until the next one has loaded.
- Matching a flare to its group if a light source turns up (the full NOAA events list names groups but is 540 KB).
- **Build order with the Moon map:** the two tools share a card, bottom sheet and zoom/pan. Whichever is built first makes those parts shared (for example in `src/components/explore/`), and the second reuses them. The build order is decided when the build plan is written, after the mockups.
- File names (suggested: `src/sky/sun.js` for the math and data, `src/components/sun/` for the parts, `src/pages/SunTool.jsx`).
- The tile's flat scene (designed with the mockups).



## Open questions

1. **Eclipse glasses size threshold.** A common rule of thumb is that sunspot groups bigger than about 1,000 millionths of the Sun's visible half can be seen through eclipse glasses by good eyes. Check against a reliable source before trusting it.
2. **Flares and Glowing loops on past days.** Show the Sunspots picture with a short note (my call), or gray out those two buttons for past days?
3. **Notch spacing.** Hourly notches let you watch spots glide smoothly but mean many picture loads; every 3 hours is lighter. Decide from the mockup.
4. **Warning wording.** Check the safety copy against the AAS solar viewing pages.
