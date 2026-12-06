# Star dome tool design

Date: 2026-11-26. Status: approved by the user on 2026-11-26.

Tile today: id `chart`, name "Star chart", line "Find your way around tonight's sky.", route `/tools/chart`. The user renamed the tool **Star dome** (see "Name and route").



## Why

The user calls it one of Starling's most useful tools, alongside the sky map. It works like stellarium-web.org, a favorite they use on their phone: a sky dome you open when you're outside around nightfall to find something quickly, pick out constellations, and scroll through the night to see when things come up.



## Who it's for

- **Hobbyists outside with a phone**, often in one cold hand, who want to know "what's that bright one?" or "where's Orion?". This is the main case, so the phone layout comes first.
- **Planners inside** scrolling through tonight or another night to see when something rises.
- **Advanced users** who want numbers (magnitude, RA/Dec, Az/Alt), through Starling's existing Hobbyist/Advanced switch.



## Goals

- A full-screen, 360° sky dome in Starling's style: drag any direction (around the horizon, up past the zenith, down to the ground), pinch or scroll to zoom. Zoomed in, it feels like facing one way outside; zoomed out, it becomes a fisheye of the whole sky.
- Opens on right now at the visitor's place, facing south (north in the southern hemisphere).
- Finding things fast: search, and a card that says in plain words where to look.
- Scrolling through the night with a time ruler.
- One drawing shared with Printable charts and Phone sky view.
- Accessible first (see "Accessibility").



## Non-goals

- Designing the phone-following mode here. It belongs to the Phone sky view design (see "Following mode" below); the dome only makes room for it.
- Clouds, haze and light pollution on the dome. Tonight covers conditions; this is a chart of what's up there.
- Telescope-depth catalogs (NGC/IC, stars fainter than magnitude 6). Possible later from the same build script.
- Satellites and the space station. That is the passes tool.
- Constellation drawings for all 88 at launch (see "Constellation drawings").



## Anti-goals

- Looking like a copy of Stellarium: photo landscapes, coral compass letters, spaced ALL CAPS names, engraved constellation art.
- A busy chart: d3-celestial's demo with every label on, or Heavens-Above's red lines and mustard names.
- Form-field time controls (Heavens-Above's year/month/day/hour/minute boxes).
- Glass panels, outlines, loud floating controls, or alarming red UI.



## Approaches

1. **Our own projection drawn on one `<canvas>` (picked by the user).** A small module turns sky positions into screen positions with a stereographic projection (the same one Stellarium uses: shapes stay true, and zooming out becomes the fisheye), and paints stars, lines, labels and ground onto a canvas. Smooth with ~5,000 stars on a phone, no new packages, plain testable JavaScript like `fastSky.js`. Buttons, the card and the text list are ordinary HTML around the canvas.
2. **SVG, like the old Tonight dome sketch.** Easiest to style and prints perfectly, but 5,000 moving elements get choppy while dragging on phones. Kept as the print output of approach 1.
3. **An existing engine.** Stellarium's web engine is AGPL-licensed, which would require Starling's whole site to be published under that license, and it is hard to restyle. three.js is a large new package and a 3D way of thinking for drawing dots and lines.



## Name and route

- The tool is **Star dome** (the user, 2026-11-26: "that's more fitting").
- Proposed: route `/tools/dome`, tile id `dome`, line kept as "Find your way around tonight's sky." The Tools page and `toolList.js` belong to the Tools page work, so the rename is made there when the dome is built, not by this session.



## The screen

Full screen: Starling's header and footer are hidden on this route. Everything floats over the sky in small solid rounded shapes on the softened palette (no glass, no outlines), sized for thumbs.

```
Phone                                   Computer
┌───────────────────────────┐           ┌──────────────────────────────────────────────┐
│ (← Starling)      (Search)│           │ (← Starling)     [ Search…        ]          │
│                           │           │                                  ┌─────────┐ │
│    ·  ✦ Capella    ·      │           │      ·   ✦          ·            │ card    │ │
│  ·   Perseus   ·          │           │   ·    Cassiopeia      ·         │ (when   │ │
│        ·    ·      ✦      │           │            ·      ✦              │ tapped) │ │
│ ▁▂▃▂▁ hills ▁▂▁ NE ▁▂▁▁▁▁ │           │ ▁▂▃▂▁▁ hills ▁▂▁▁ N ▁▂▂▁▁▁▁▁▁▁   └─────────┘ │
│ (Layers) (NE ⌖) ( 9:40pm )│           │ (Layers) (What's up)   (N ⌖)     ( 9:40pm ) │
└───────────────────────────┘           └──────────────────────────────────────────────┘
```

- **Top left: back arrow and title.** The shared teal circle back arrow that every tool page has beside its title (the user, 2026-12-01: "a little back arrow … to the left behind the title that returns to tools"), followed by "Star dome", in one solid pill over the sky. The arrow returns to Sky tools. Same corner as Stellarium's menu, so it's where people already look.
- **Top right (phone) / top center (computer): Search.** Opens a panel with Favorites, Recents and Browse (Planets, Bright stars, Constellations, Deep sky), like Stellarium's app. Typing filters by name, common name and designation ("Saturn", "Orion", "M31", "Andromeda Galaxy"). Choosing a result glides the view to it and opens its card.
- **Bottom left: Layers.** Opens a sheet of icon tiles in Starling's rounded icon wells: Constellations, Deep sky, Planets, Milky Way, Grids and lines, Ground, Labels, My gear, Red light. Tiles with more than one setting open a second page of toggles, e.g. Constellations: Lines, Names, Drawings, Borders.
- **Bottom center: compass.** Shows which way the view faces (a small dial plus "NE"); tapping it cycles to the next main direction. On a computer, a "What's up" button sits beside it.
- **Bottom right: the time.** Shows the time on the dome ("9:40pm"). A small second line appears only when the dome isn't showing right now ("Tonight", or the date for another night). There is no "Now" line: the user called it redundant (2026-11-30, from the Phone sky view session). Tapping opens the night ruler.



## Following mode (Phone sky view, folded in)

On 2026-11-30 the user tentatively decided ("for now perhaps") that Phone sky view lives inside the Star dome as a calm **Following** mode. Its design is in docs/superpowers/specs/2026-11-26-phone-tool-design.md ("Decided with the user"), with the mockup in mockups/tool-phone.html section 9. What the dome needs to make room for:

- **Getting in:** the Phone sky view tile opens the dome with Following on, after a friendly Start step that asks for motion permission on iPhone.
- **While following:** the view comes from the phone's compass and tilt instead of dragging, and the dome hides its extra buttons. Only these show: Find (bottom left), the "In view now" list (top right), a compass badge (bottom right) and a teal "Following" pill (top right, next to the list button). A ring in the center names what you're aiming at, with one label under it.
- **Getting out:** tapping the pill turns following off. The full dome comes back at the same spot (Layers, list, Find, time), and the pill reads "Follow" (screen readers hear "Follow my phone"). Tapping it again turns following back on.
- **Phones only:** computers never see the pill.
- **For the build:** the dome's view must be settable from outside (the shared "View" part already allows this), and the floating controls need a following layout and a normal layout.



## Time

- **Opens on right now.** In daylight it opens at the start of full darkness tonight. The time pill's "Tonight" says so; there is no visible daytime notice, because the user found a floating notice in the way and extra pill lines cluttered (2026-12-06). Screen readers hear the full sentence once when the dome opens ("It's daytime, so the dome shows tonight at …", or the Sun-never-sets version).
- **Night ruler:** a horizontal tick ruler from sunset to sunrise, like Apple Weather's Moon scrubber. Sunset, end of twilight, moonrise or moonset, start of dawn and sunrise are marked with small icons. Dragging it moves the sky smoothly.
- **Date button** opens a date picker to jump to any night. **▶** plays the night forward (about 1 hour per second). **Now** returns to the present.
- The time shown always appears in words for screen readers ("Sky at 9:40pm tonight").



## How the sky looks

- **Sky color follows the time**, in flat bands from zenith to horizon using the softened palette and the sky looks Tonight already has: dusk and dawn glow, full-dark zenith blue, never a photo. In full daylight (only reachable by scrubbing) the deep daytime blue from the living-sky work, with stars hidden.
- **Moonlight:** a bright Moon washes out faint stars (fewer stars drawn), as it really does, like the approved "bright Moon" sky look.
- **Ground:** Starling's flat hills and pines wrapping all the way around the horizon, with Home's lavender snowfield in front (the user picked the snowfield over dark hills in mockup round 1, 2026-11-26). The Ground layer can be turned off to see through it (below-horizon objects are then drawn faded).
- **Compass letters** N, E, S, W on the horizon in beak yellow (Stellarium uses coral red), with NE, SE, SW, NW smaller.
- **Stars:** round dots sized by brightness, gently tinted by color (from B–V), the brightest with a small soft halo. Twinkle is off on the dome (it fights with dragging) and always off with reduced motion.
- **Constellation lines:** soft teal, thin, rounded ends. **Names** in Nunito, sentence case, mist color, never spaced capitals.
- **Planets, the Moon and the Sun:** Starling's existing icons at small sizes; the Moon in its real phase. Zooming far into a planet shows Starling's flat illustrated planet with its major moons as labeled dots (Jupiter's four, Saturn's brightest few), like the user's Stellarium Saturn screenshots.
- **Deep sky:** Messier and Caldwell objects as Starling's small sky icons, appearing as you zoom in (brightest first).
- **Milky Way:** a soft flat band in a few steps of slightly lighter sky color (the source has five brightness outlines), with no texture. One of the "one or two special gradients" allowed, or flat steps if that looks better in the mockup.
- **Labels thin out** so they never overlap: planets, then the brightest stars, then constellations, then deep sky.
- **Selected object:** a soft ring around it and its card open.
- **Red light:** every color comes from theme tokens, so Starling's red-light switch (in the Layers sheet here, since the footer is hidden) turns the whole dome red.



## Constellation drawings

The user picked Starling's own drawings (2026-11-26), starting with the best-known ones.

- **Style:** flat, simple, soft silhouettes in the Finch-like style, a few shades lighter than the sky, sitting faintly behind the lines. No outlines or engraving detail.
- **Shown only for the constellation nearest the center of the screen** (like Stellarium's "Centered only"), fading in and out, so the dome never fills with figures. A toggle can show all of them.
- **First 20 (proposed):** Orion, Ursa Major, Ursa Minor, Cassiopeia, Cygnus, Lyra, Aquila, Scorpius, Sagittarius (as the Teapot), Leo, Taurus, Gemini, Canis Major, Boötes, Pegasus, Andromeda, Perseus, Auriga, Crux and Centaurus. They cover both hemispheres and every season. The rest come in later rounds.
- **Who draws them:** Claude (the user, 2026-11-26), "as accurately as possible, not by eye".
- **How accuracy is kept:**
  - Each figure is built on the real stars. It is drawn in the constellation's own flat coordinates, computed from the catalog positions the same way `constellations.js` already stores each stick figure. It is never placed by eye on a screenshot.
  - Each figure lists anchor stars by Hipparcos number and the body part each one marks: Betelgeuse at Orion's right shoulder, Rigel at his left foot, the belt stars on the belt. A test checks that every anchor star falls inside the silhouette, on its named part, within a small distance.
  - Poses and proportions come from public-domain star atlases (Hevelius 1690, Bode 1801, Urania's Mirror 1824). Each atlas figure is lined up with at least three real stars, then simplified into the flat Finch-like shape, so the size and pose are measured, not guessed.
  - Each figure's sky-coordinate outline is projected like everything else, so it bends correctly on the dome and on printed charts.
- Drawings get their own mockup and review rounds before they are built.



## Tapping an object: the card

A card slides up from the bottom on phones (about half the screen; swipe down or ✕ to close) and sits at the right side on computers, like Stellarium's info card but in Starling's style.

```
┌──────────────────────────────────────┐
│ (icon)  Jupiter                   ✕  │
│         Planet                       │
│ The biggest planet. Look for a       │
│ steady, cream-colored light.         │
│                                      │
│ Where        East, about 3 fists up  │
│ Tonight      Rises 6:12pm            │
│              Highest 12:40am         │
│              Sets 7:05am             │
│ Brightness   Very easy to see        │
│ See it with  Eyes. Binoculars show   │
│              its four moons.         │
│                                      │
│ [ Center it ] [ ♡ Save ] [ More → ]  │
└──────────────────────────────────────┘
```

- **Top:** the object's Starling icon in a soft rounded well, the name, and its kind.
- **A short description:** Starling's existing hint, plus one or two friendly sentences for the best-known objects. No Wikipedia excerpts.
- **Label and value rows.** Hobbyist mode uses plain words: compass direction and fists up, rise/highest/set times, "Easy to see", the gear needed. Advanced mode adds magnitude, distance (planets and Moon), RA/Dec and Az/Alt.
- **Below the horizon:** "Below the horizon now. Rises at 4:10am in the east."
- **Buttons:** Center it; ♡ Save (into Favorites); More on Tonight (opens that object on Tonight, when Tonight has it).
- Constellations get the same card with their stars' names and their drawing as the icon.



## My gear circle (removed 2026-12-06)

The user removed My gear on 2026-12-06 ("the gear tool feels useless because all it really does is add a circle onto your screen"). Everything below is kept as history only; none of it is in the dome.


On 2026-11-26 the user folded the planned Eyepiece view tool into the Star dome: "the purpose of the eyepiece tool is already to be fulfilled by the star dome tool, because when you zoom in you can see the space objects better." Zooming alone can't answer "will it fit in MY eyepiece, and how big will it look there?", so the user picked an optional gear circle (like Stellarium's Oculars plugin and SkySafari's field-of-view rings).

- **My gear** in the Layers sheet opens a short picker:
  - Binoculars presets: 7×35, 10×50, 15×70 (true field from the usual specs, e.g. 10×50 ≈ 6.5°).
  - Telescope: focal length (mm) plus an eyepiece (focal length in mm and apparent field in degrees, default 52°). Starling shows the result in plain words: "48× · shows about 1.1° of sky, two Moon-widths."
  - Saved in the browser like Starling's other settings; several setups can be kept and switched.
- **On the dome:** a soft circle at the center of the screen at the true size of that field, with the sky outside it dimmed a little and a small pill naming the gear ("Binoculars 10×50"). Dragging moves the sky under the circle. Tapping the pill switches setups or turns the circle off.
- **True size when zoomed:** deep-sky objects are drawn at their real size (catalog `size` in arcminutes) once they are bigger than their icon; double stars split at their real separation (`apart` in arcseconds); planets and the Moon use their apparent size from astronomy-engine. So an object that overflows the circle really won't fit in that eyepiece.
- **The card** gains one row when a gear circle is on: "Fits in your 10×50: yes, with room around it" or "Too big: you'll see part of it at a time."
- **Not included:** camera sensors, Barlow lenses, and eyepiece image flipping (upside-down or mirrored views). These are possible later additions if the user asks.
- **Tools page:** the user chose to **remove the Eyepiece view tile** (2026-11-26), leaving Look closer with Moon map, The Sun today and Jupiter's moons. The edit goes in `src/components/tools/toolList.js` and the Tools page spec. It's made by whoever next works on the Tools page, not by this session.



## The "What's up" list

Text version of the dome for screen readers and for anyone who'd rather read: every visible planet, the Moon, bright stars and constellations at the time shown, with plain directions ("Jupiter: east, about 3 fists up"), sorted by brightness. It updates with the night ruler. On phones it opens from the Layers sheet and from a "List" item in search; on computers it has its own button. Each row opens the object's card and centers it.



## Shared drawing for other tools

Printable charts and Phone sky view reuse the dome's drawing, so it is split into parts that don't know about React or the screen:

- **Sky positions:** from `fastSky.js` (precession + horizon math) for fixed objects and astronomy-engine for the Sun, Moon and planets, for a place and a time.
- **View:** which direction the center faces (azimuth, altitude), the field of view, and the size in pixels. The dome gets it from dragging, Phone sky view from the phone's compass and tilt, and Printable charts from a fixed whole-sky or finder-chart view.
- **Projection:** stereographic, from sky position to view position, plus the reverse (for taps and dragging). Pure functions with tests.
- **Draw list:** what to draw and where (dots, lines, labels, icons, ground, bands), with label thinning, built from positions + view + layers.
- **Painters:** a canvas painter for the dome and Phone sky view; an SVG painter for Printable charts (crisp printing, light colors for paper).

Proposed home: `src/sky/dome/` for the math and draw list, `src/components/dome/` for the page pieces. Final names are the builder's call.



## Data sources

| Data | Source | License | Status and limits |
|---|---|---|---|
| ~5,040 stars to magnitude 6 with colors | d3-celestial `stars.6.json` (Hipparcos) | BSD | Already downloaded in `data/raw/`; the build script would add a compact dome star list (~100 KB) |
| Star names | d3-celestial `starnames.json` | BSD | Already downloaded |
| Constellation lines and name spots | d3-celestial, already in `constellations.js` | BSD | In the catalog |
| Messier and Caldwell objects | already in `deepSky.js` | BSD + hand lists | In the catalog |
| Sun, Moon, planets, Moon phase, Jupiter's and Saturn's moons | astronomy-engine (`JupiterMoons`; Saturn's moons need a small calculation or a simplified orbit table) | MIT | Already installed; Saturn's moons are an open question |
| Milky Way outline, in 5 brightness steps | d3-celestial `mw.json` | BSD | Downloaded 2026-11-26 with the user's OK (534 KB raw, git-ignored); the build script simplifies it to a small file |
| Constellation borders (89 outlines; Serpens is split) | d3-celestial `constellations.bounds.json` | BSD | Downloaded 2026-11-26 with the user's OK (41 KB raw, git-ignored) |
| Rise, set and twilight times | astronomy-engine, as Tonight uses | MIT | Already installed |
| Constellation drawings | drawn for Starling by Claude, poses checked against public-domain atlases (Hevelius 1690, Bode 1801, Urania's Mirror 1824) | Starling's own | To be made (see "Constellation drawings") |

The Credits page already lists d3-celestial; nothing new to credit unless a new source is added.



## Accessibility

Checked against Starling's accessibility-first list:

- **Text equivalent for every visual:** the "What's up" list, the card, and the time in words. The canvas has a short label ("Sky dome facing northeast at 9:40pm. Use the What's up list to read what's visible.").
- **Not by color alone:** planets have names and icons, compass letters are letters, selected objects get a ring.
- **Touch targets** 44px or larger; buttons stay near the bottom edge on phones for thumbs.
- **Keyboard:** arrow keys turn and tilt, + and − zoom, Enter opens the card for the centered object, Escape closes panels, Tab moves through buttons and the list. Focus is always visible.
- **Screen reader:** the canvas is one labeled image; all controls are real buttons; the card and panels are dialogs that return focus when closed; time changes are announced politely, not on every tick.
- **200% zoom:** the controls and card reflow; the canvas fills the space that's left.
- **Reduced motion:** gliding to an object becomes a jump, ▶ plays in steps, no twinkle, panels appear without sliding.
- **Hobbyist words:** fists and compass words, not degrees, unless Advanced is on.
- **Red light** works through theme tokens.



## References

- **stellarium-web.org and the Stellarium phone app (the user's favorite; the user's screenshots, 2026-11-26):** full-screen sky, 360° dragging, zoom from horizon view to fisheye, ground silhouette with compass letters, constellation lines and drawings ("Centered only"), layers menu with icon tiles and toggle pages, search with Favorites/Recents/Browse, info card with label/value rows, deep zoom into Saturn with labeled moons. Its headless capture only shows the loading screen.
- **Virtual Sky (LCO), captured:** calm and readable, sentence-case names, horizon slightly lighter. Closest in feel, but no ground and few controls.
- **Heavens-Above interactive sky chart, captured:** whole-sky circle with a degree ring. Red lines and mustard names are hard to read; time is set through five form fields. What to avoid.
- **d3-celestial demo, captured:** Starling's data source; shows how busy a chart gets with every label on.
- **theskylive.com planetarium:** blocks automated visits; not captured.
- **Apple Weather's Moon scrubber** (reference-sites memory): the tick-ruler model for the night ruler.



## Revision of 2026-12-06 (the user's review)

After comparing the dome with stellarium-web.org side by side, the user said it "pales in comparison" and chose option B: trim to a dependable core, then polish, with the tool scrapped if it still doesn't look good. The user's list and what changed:

- **Super pixelated ground** → the hills, snowfield and pines are now drawn as smooth vector shapes (`src/sky/dome/groundShapes.js`), with the horizon edge worked out exactly. The pines use the same outline as Home's pines, and their tips are never cut off.
- **Layered sky looks bad** → the flat bands are replaced by a smooth gradient from the zenith to the horizon, still from the softened palette tokens, with a soft twilight glow toward the Sun. This reverses the November flat-bands decision, at the user's request.
- **Galaxy looks bad** → the Milky Way is now ESA's Gaia EDR3 all-sky colour map (equirectangular, galactic coordinates; ESA/Gaia/DPAC, CC BY-SA 3.0 IGO; credited on the Credits page). It's served as `public/dome/milky-way.jpg` (1600×800, ~0.4 MB) and blended over the sky only above its own background glow, fading in twilight and under a bright Moon, and tinted red with red light. The raw 4K PNG is kept in the git-ignored `data/raw/gaia/`.
- **Zooming in doesn't make what you're looking at bigger** → stars swell gently with zoom (up to 2.4×), planets grow, and nebulae, galaxies and clusters grow to their real size with a soft glow.
- **The gear tool feels useless** → removed.
- **Labels doesn't get rid of every label** → Labels off now hides every label, constellation names included. The compass letters stay as directions.
- **The screen should move more swiftly and smoothly** → after a fling the sky keeps gliding and eases to a stop (not with reduced motion).
- **Zooming in should become easier the more you zoom in** → the scroll wheel and pinch now zoom toward the pointer or your fingers, so what you're aiming at stays put.
- **Selection circles look ugly** → the yellow circle is replaced by four soft corner brackets sized to the object.



## Decided with the user

- Name: **Star dome**.
- Purpose: find things quickly outside around nightfall, find constellations, scroll through the night.
- 360° viewing like Stellarium: drag anywhere, zoom between horizon view and fisheye.
- **Full screen**, in Starling's style, with an easy way back.
- **Tapping makes a card.**
- **Constellation drawings: Starling's own**, starting with the best-known.
- The rest of the behavior above ("Good", 2026-11-26).
- **Approach 1:** our own projection on a canvas.
- **Snowfield ground** over dark hills (mockup round 1).
- **Eyepiece view folded in** as the optional My gear circle; its Tools tile is removed.
- **Phone sky view folded in** as the Following mode (tentative, 2026-11-30), and no "Now" line in the time pill.



## Proposed by Claude (the user can change these)

- Route `/tools/dome`; compass letters in beak yellow; the first 20 drawings listed above.
- Opens facing south (north in the southern hemisphere), zoomed to about a 90° wide view on phones and 120° on computers.
- No clouds on the dome; twilight colors and moonlight dimming yes.
- Hobbyist/Advanced decides which card rows show.
- Favorites and Recents saved in the browser (localStorage), like Starling's other settings.
- ~~Phone compass mode lives in Phone sky view; the dome gets a "Use my phone's direction" button.~~ Replaced on 2026-11-30 by the Following mode (see below).



## Settled after the builder check (Claude's calls, the user can change these)

- **Releases:** the first release ships without constellation drawings; the Drawings toggle and "centered only" fade arrive with the first batch of drawings in a second release, after their own mockup rounds. Constellation cards use the stick figure as their icon until then.
- **"More on Tonight"** is hidden until Tonight has a view for a single object (Up tonight rows don't open details yet). The card's other buttons stay.
- **Saturn's moons:** none at first; deep zoom on Saturn shows the planet and rings only. Jupiter's four moons come from astronomy-engine's `JupiterMoons`. Titan can be added later from a simple orbit table.
- **Faint stars without names** (most of the ~5,040) open a short card with their designation, constellation and brightness.
- **Projection is swappable.** Planispheres usually use a different projection (equidistant around the celestial pole) than the dome's stereographic one, so the projection is one small function chosen per view, and the draw list doesn't care which. That way the dome or Printable charts can be built first.
- **Mockup rounds before the build** for each visual area: the dome at night and at dusk on phone and computer, the ground wrapping the horizon, the controls and Layers sheet, the card, the night ruler, and red light. Then the drawings get their own rounds.



## Answered by the user after the builder check (2026-11-26)

- **Downloads:** yes. `mw.json` and `constellations.bounds.json` are now in `data/raw/`.
- **Constellation drawings:** Claude draws them, as accurately as possible, built on the real star positions and not by eye (see "Constellation drawings").



## Open questions

None for now. Mockups come next, once this design is approved.



## Left to the builder

Exact sizes and spacing, the label-thinning rules, the zoom limits, gesture details (inertia, double-tap to zoom), the ruler's tick spacing, the build script changes for the dome star list, file names, and the canvas drawing order.
