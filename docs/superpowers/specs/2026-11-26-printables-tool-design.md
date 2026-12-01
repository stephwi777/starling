# Printable charts: design

Tile id `printables`, route `/tools/printables`, group "Plan your night out". Tile line: "Star wheels and finder charts to print and take outside."

Status: approved by the user 2026-11-26, with Tonight's sky sheet kept (open question 1 answered). Built into the site 2026-11-30 (the user skipped further mockups); still to come: the two-wheel version for the tropics, a real PDF download, telescope-depth stars, and finder-chart links from other pages. The user asked Claude to do the research and make the calls ("I don't know much about how the printable charts should be"), so most decisions below are **Claude's calls**, marked as such, for the user to check.



## Why

Paper still works where phones don't: in a classroom, on a camping trip with no signal, under a red flashlight without wrecking your night vision, or taped next to a telescope. Every good printable on the web today is either fixed (made for one latitude band, or one month) or made for experts. Starling knows the visitor's place, so it can make charts drawn **for their exact latitude and longitude**. That's the thing no free star wheel does well for beginners.

Who it's for (the user, 2026-11-26): beginners, teachers, and experienced observers.

- **A beginner** wants to learn the constellations. The star wheel teaches them better than any app because they turn it by hand.
- **A teacher** wants a cut-out-and-build activity for a class, and a sheet everyone can take home.
- **An experienced observer** wants a finder chart for one faint object, with the circles of their finder or Telrad on it, to keep beside the telescope.

Success: someone prints a wheel, builds it in about 15 minutes with scissors and a paper fastener, takes it outside, and finds a constellation with it the first night.



## Goals, non-goals, anti-goals

**Goals**
- Three kinds of chart, picked at the top of the page (see "What you can print").
- Drawn for the visitor's place, from Starling's own catalog and the Star dome's shared drawing.
- Dark ink on white paper. Prints well on any home printer, in black and white too.
- Letter and A4, picked automatically and changeable.
- Every sheet prints at exact size, with a check ruler, so a wheel's disk and cover always line up.
- Plain words for beginners, more numbers in Advanced mode, the same as the rest of Starling.

**Non-goals (for now)**
- A real "Download PDF" file built by Starling. The browser's own print window already has "Save as PDF" on every computer and phone, so v1 uses that (see Approaches).
- Telescope-depth finder charts (stars fainter than about magnitude 6.5). They need a bigger star file that isn't downloaded yet. See Open questions.
- Charts that follow planets and comets across weeks. Tonight and the Calendar already say where planets are.
- Printing on a dark background. It wastes ink and smears.

**Anti-goals (would make it a failure even if it works)**
- A busy sheet crammed with text, like the Evening Sky Map's second page. Every sheet keeps a clear main picture.
- Red or orange ink for anything important. Red ink disappears under a red flashlight, which is exactly how people read charts outside.
- Assembly that needs a print shop, a transparency sheet or a sewing needle.
- A wheel that's off by an hour because of the time zone. Starling bakes the visitor's longitude into the hour scale and says plainly what to do in daylight saving time.



## What you can print

### 1. Star wheel (planisphere)

A round star map (the **disk**) turns inside a **cover** with an oval window. The window's edge is your horizon; what shows through is the sky at that date and time. Line up the date on the disk with the time on the cover.

Made for the visitor's latitude. Printed sheets:

1. **The disk.** A circle as wide as the paper allows (7.5 in on Letter, 190 mm on A4). Stars to about magnitude 5 (around 1,600 stars), constellation lines and names, the Milky Way as a pale outline, the Sun's path (the ecliptic, labeled "Planets wander along this line"), and the 12 months with day ticks around the rim.
2. **The cover.** The horizon window, with N, E, S, W and "Overhead" marked (found while mocking up: the window contains the pole, so a thin strip of the cover is left across it to hold the fastener over Polaris); an hour ring from 6 pm to 6 am around the edge; a short "How to use" box on the cover itself.
3. **Building it.** Picture-led, numbered steps: print at actual size on card stock, cut out the disk and cover, cut out the window, push a paper fastener through both centers. A check ruler ("This line should be 10 cm / 4 in long") so people know their printer didn't shrink it.

Choices on the page:
- **What's on the disk** (Claude's call, borrowed from the Lawrence Hall of Science's Sky Challengers, which shipped one holder with several swappable disks): *Constellations* (default), *Binocular treasures* (adds the brightest clusters and galaxies with small symbols), and *Blank: draw your own* (stars only, no lines or names, for classes inventing their own constellations). Every disk fits the same cover, so a teacher prints one cover and several disks.
- **Starling's constellation drawings** (the Star dome's own silhouettes) as light gray outlines on the Constellations disk: on or off. Off by default to keep it calm; teachers and kids will want them on. The checkbox only appears once the Star dome's drawings exist.

Hemispheres and the tropics: in the south the disk centers on the south celestial pole and the months run the other way. Between about 20°S and 20°N a single wheel squashes half the sky badly, so the tool makes **two small wheels** instead, one for looking north (centered on the north pole) and one for looking south (centered on the south pole), each with its own disk and cover, all printed on one side of the paper. No double-sided printing, since home printers line the two sides up poorly (Claude's call).

### 2. Finder chart

One page for one object, to find it with eyes, binoculars or a small telescope. Search for an object (Messier, Caldwell, named stars, constellations). The page reads `?object=M13`, so other pages can link straight to a chart later; adding "Print a finder chart" links to Tonight, the Calendar or Star dome cards is not part of v1 (Claude's call: those pages were already reviewed and each gets its own small change).

The page has three parts:
1. **Where to look** (top, large): about 50° of sky around the object, with the constellation, its neighbors and their names. North up. A small arrow and the words "Look east, about two fists up at 9 pm" for the visitor's place and the chosen night.
2. **Close up** (below left): about 12° around the object with stars to magnitude 6 (the deepest the data on hand goes), so it shows roughly what binoculars and finders show. Circles for the gear the visitor picked: binocular view (7°), finder scope (5°), or Telrad rings (0.5°, 2°, 4°). A scale bar.
3. **How to get there** (below right): a numbered star-hop in plain words ("Start at Vega, the brightest star overhead. Move down to the small triangle...") written from the chart, plus what it looks like ("a faint smudge, like a cotton ball") and the best time tonight and this month.

Choices: the object, the date (default tonight), gear (Eyes, Binoculars, Finder scope, Telrad), and in Advanced mode **mirror image** (for telescopes with a star diagonal, which flip the view), RA/Dec grid, and magnitudes next to a few stars for judging how faint you can see.

A teacher can print several finder charts at once from a short list ("Print 5 objects for tonight": the best of Up tonight). Claude's call; it's cheap once single charts work.

### 3. Tonight's sky sheet (Claude's addition)

The whole sky for one date and time, as a round chart with the horizon at the edge, like the Evening Sky Map that thousands of teachers hand out each month. On the back: the 8 to 10 best things to see that night from Up tonight, grouped Eyes / Binoculars / Telescope, with one plain line each.

Why add it: it's the most-printed astronomy sheet on the web, it's what a teacher hands out for homework, and it is almost free because it's the Star dome's "whole sky" view on paper. If the user would rather keep the tool to wheels and finder charts, it drops out cleanly.



## Layout of the page (on screen)

An information page in the current style (no sky band; solid rounded cards on the softened palette; one yellow button). Wide screens:

```
Printable charts
Star wheels and finder charts to print and take outside.

[ (wheel picture) Star wheel ] [ (finder picture) Finder chart ] [ (sheet picture) Tonight's sky ]
     Turn it to any night.          Find one object, step by step.     Tonight's whole sky on one page.

┌ Settings ────────────────┐  ┌ Preview ─────────────────────────────────┐
│ Made for  St. Louis 38.6°N│  │  ┌──────┐ ┌──────┐ ┌──────┐               │
│           Change          │  │  │ disk │ │cover │ │build │  (white pages │
│ Paper     (•) Letter ( )A4│  │  └──────┘ └──────┘ └──────┘   on the dark │
│ On the disk               │  │                                page)      │
│  (•) Constellations       │  │  3 pages · card stock works best          │
│  ( ) Binocular treasures  │  │                                           │
│  ( ) Blank                │  │  [  Print  ]   How to save as a PDF       │
│ [ ] Show constellation    │  │                                           │
│     drawings              │  └───────────────────────────────────────────┘
└───────────────────────────┘
```

Phones: chart choice as three rows, then settings, then the preview pages in a sideways-scrolling row, then Print. Tapping a page shows it large.

- **Chart choice:** three cards, each with a small flat drawing of the paper (a wheel, a page with a circled object, a round sky). The chosen one is filled; the others are quieter. Real radio buttons underneath, so keyboards and screen readers just work.
- **Settings:** ordinary labeled radio buttons, checkboxes and one search box. Place comes from the header's location (usePlace) with a Change link that opens the existing location window.
- **Preview:** the real sheets, drawn as SVG at reduced size on white "paper" cards. What you see is what prints.
- **Print button:** the page's one yellow PressButton. It opens the browser's print window. Next to it, a small "How to save as a PDF" link that opens a few plain lines (on a Mac: Print, then PDF; on Windows: pick "Microsoft Print to PDF"; on a phone: Print, then Share).
- **Paper size:** Letter for the US, Canada, Mexico and the Philippines, A4 everywhere else, guessed from the browser's language and changeable.



## The printed sheets

- **Ink:** near-black indigo (`--ink` #1a1645) for stars and labels, mid gray for constellation lines, pale gray for the Milky Way outline and grid. It reads as dark gray on black-and-white printers. No fills larger than a star dot, so it uses little ink.
- **Stars:** round dots sized by brightness, each with a thin white ring so close stars stay separate (the way printed atlases do it). Six or seven sizes, shown in a small magnitude key in Advanced mode.
- **Object symbols** (standard atlas shapes, so nothing relies on color): open cluster = dotted circle, globular cluster = circle with a cross, galaxy = oval, nebula = square, planetary nebula = circle with four ticks. A small key on every sheet that uses them.
- **Type:** Nunito for labels (constellation names 10 pt bold, star names 8 pt, nothing under 7 pt), Fraunces for each sheet's title. A **Large print** setting raises everything by about a third and drops the faintest stars; it's good for kids and people with low vision.
- **Every sheet's footer:** what it is, the place, the date made, "Made for 38.6°N, 90.2°W", and the Starling wordmark with the site address. Small and quiet.
- **Print CSS:** `@page { size: letter | A4; margin: 0.4in }`, everything except the sheets hidden, each sheet on its own page (`break-after: page`), and SVG sized in real inches/millimeters so it prints at true size. The page warns to print at "Actual size" / 100%, not "Fit to page".
- **Card stock:** recommended for the wheel (it says "plain paper works too; glue it to a cereal box").



## How it's built (approaches)

1. **SVG sheets drawn in the browser, printed with print CSS; "Save as PDF" through the browser (Claude's pick).** The Star dome's shared drawing already plans an SVG painter "for print". No new packages, crisp at any printer resolution, and the preview is the same SVG. Downside: no one-click PDF file, and the print window looks a little different in each browser.
2. **Same SVG plus a PDF library** (jsPDF with svg2pdf.js) for a real "Download PDF" button. Nicer for teachers emailing a file, but adds two packages (about 300 KB) and font-embedding fiddliness. Can be added later on top of approach 1 without redoing anything.
3. **Pre-made PDFs for latitude bands** (how in-the-sky.org and the Lawrence Hall of Science do it). Simplest, but loses the whole point: charts for your exact place and night. Ruled out.

The user handed the how to Claude, so approach 1 is the plan.

Drawing parts, shared with the Star dome (see its spec, "Shared drawing for other tools"):
- **Sky positions:** `src/sky/fastSky.js` and astronomy-engine.
- **Projections:** the wheel uses an **equidistant polar** projection (distance from the center grows evenly with distance from the pole, so the disk's rings are even and the oval window is easy to compute). Finder charts use the dome's **stereographic** projection centered on the object (shapes stay true). The sky sheet uses stereographic centered overhead, the dome's "whole sky" view.
- **Draw list → SVG painter:** a print painter that takes the same draw list as the dome's canvas painter and writes SVG with the print styles above.
- **New for this tool:** the window shape for a latitude, the date ring, the hour ring with the longitude correction, the star-hop writer, and the page/sheet layout.
- **Build order:** neither the shared drawing nor the Star dome exists in `src/` yet. Whichever of the two tools is built first builds the shared parts (projection, draw list, painters) so the other adopts them (Claude's call, matching the Star dome spec).

The star-hop writer (finder charts) picks a bright, named starting star near the object (from `src/sky/catalog/stars.js`), then hops through stars brighter than about magnitude 4.5 that are closer than about 8° apart, and describes each hop in words ("down and a little left, about one fist"). If no good path exists, it says "Aim between X and Y" instead. Builder's detail; it gets its own tests.



## Data sources, licenses and limits

All local; the tool works offline once the page has loaded.

| Data | File | License | Use |
|---|---|---|---|
| Stars to magnitude 6 (~5,040) | `data/raw/stars.6.json` (d3-celestial, from Hipparcos) | BSD | Wheel (to mag 5), finder charts and sky sheet (to mag 6) |
| Star names | `starnames.json` | BSD | Labels |
| Constellation lines, names | `constellations.lines.json`, `constellations.json` | BSD | Lines and labels |
| Constellation borders | `constellations.bounds.json` | BSD | Advanced finder charts |
| Milky Way outline | `mw.json` | BSD | Pale outline |
| Messier and Caldwell | `messier.json`, `dsos.14.json`, our catalog | BSD | Objects and symbols |
| Sun's path, Moon, planets | astronomy-engine | MIT | Ecliptic, sky sheet planets |
| Starling's constellation drawings | Star dome (in progress) | ours | Optional outlines on the wheel |

All of these are already in `data/raw/` (git-ignored), so no new downloads are needed. The catalog script (`scripts/build-catalog.mjs`) gains a step that writes a compact print star file (position, magnitude, HIP number), loaded only on this page (roughly 100 KB).

Limits:
- Stars stop at magnitude 6 (the Sherwood and AAVSO charts go to 6.5 to 7), which is fine for eyes, binoculars and finder scopes, but not enough for hunting faint galaxies in a telescope eyepiece (see Open questions).
- A star wheel is accurate to a few minutes and a degree or two, which is plenty for finding constellations.
- Wheels are made for the current epoch; they stay good for decades.



## Accessibility

Checked against Starling's accessibility-first rules:

- **Page:** every control is a native labeled input; the chart choice is a real radio group; keyboard order follows the layout; touch targets at least 44 px; works at 200% zoom (columns stack).
- **Preview:** each sheet has a text description ("Star wheel disk for 38.6°N: 1,612 stars, 88 constellations, months around the edge"). The finder chart's star-hop steps are real text on the page too, so a screen reader user (or a teacher reading aloud) gets the directions without the picture.
- **Printed sheets:** nothing relies on color (shapes for object types, words for directions); no red ink; labels 7 pt or larger, with a Large print option; dark ink on white for the best contrast.
- **Assembly:** numbered steps with a picture for each, and the same steps as text on the page.
- **Plain words:** Hobbyist mode says "two fists up", "look east"; Advanced adds degrees, RA/Dec and magnitudes.
- **Reduced motion:** the page has no animation beyond the existing card press.



## References

Captured with headless Chrome on 2026-11-26 unless noted.

- **The Evening Sky Map (skymaps.com).** Free monthly two-page PDF for teachers and beginners: an all-sky chart, then a dense page of objects grouped by eye, binoculars and telescope. Borrowed: the grouping and the "hand it to a class" use. Avoided: the cramped wall of text.
- **Uncle Al's Star Wheels and Sky Challengers (Lawrence Hall of Science).** Grade 3 and up. A labeled picture explains the wheel ("the edge of the oval is the horizon", "the center is overhead"); several swappable disks share one holder. Borrowed: both ideas.
- **In-the-sky.org planispheres.** Kits for fixed latitudes, good to about 5° from their latitude. Starling makes one for the exact place instead. (in-the-sky.org blocks automated visits; not captured.)
- **Jan Tošovský's planisphere maker.** Fully customizable in the browser, color or black-and-white; busy, and uses orange and red markings that vanish under a red flashlight.
- **Precise planisphere (johanley.github.io).** Made for experts; needs a transparency and a rivet. Borrowed: the "verify the centering" check. Avoided: the hard assembly.
- **NASA Space Place "Make a Star Finder".** A folded paper fortune-teller with constellations for the month: playful for kids. An idea for a later fun extra, not v1.
- **Heavens-Above sky chart.** Simple form with a "black on white" choice; the white version is the right print look.
- **Sherwood Observatory Messier finder charts.** One fixed PDF per Messier object with Telrad rings, stars to magnitude 6.5 to 7. Borrowed: the rings and the depth.
- **AAVSO Variable Star Plotter.** The classic black-on-white finder chart; it blocked the automated visit, so it wasn't captured.



## Before building

Mockups come first, as for every tool: the page (chart choice, settings, preview) and each printed sheet (disk, cover, building steps, finder chart, sky sheet), as `mockups/tool-printables.html`, reviewed by the user. Nothing goes into `src/` until the user asks.



## Open questions

1. **Tonight's sky sheet:** keep it as the third chart, or keep the tool to wheels and finder charts only?
2. **Telescope-depth finder charts:** later, they need d3-celestial's `stars.8.json` (stars to magnitude 8, a few MB, BSD). Download it when finder charts are built, or leave finder charts at magnitude 6.5 for now?
3. **A real PDF download** (approach 2) for teachers who email files: worth adding after v1?
4. **Tile and wording:** the tile says "Star wheels and finder charts to print and take outside." If the sky sheet stays, maybe "Star wheels, finder charts and sky maps to print and take outside."
