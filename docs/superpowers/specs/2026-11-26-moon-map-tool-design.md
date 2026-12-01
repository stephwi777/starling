# Moon map tool — Design

Date: 2026-11-26
Status: Approved by the user on 2026-11-26 (builder check done); mockups next

**Order of work:** this design is approved first, then mockups settle the open questions (toned or natural photo, the feature set), and only then is a build plan written. The ~60 feature entries and card texts are written after the feature set is final.
Tile: `moon-map` in `src/components/tools/toolList.js` ("Seas and craters you can spot with binoculars.")
Route: `/tools/moon-map`
Mockup (after approval): `mockups/tool-moon-map.html`



## Why

The idea came from in-the-sky.org. Tonight already shows the Moon's phase (tile and Moon panel), but nothing on Starling lets you look *at* the Moon: its seas, craters and mountains. The user wants it for **a person curious about the Moon and its features who wants to explore it for fun, in a useful, dynamic and informative way** (the user's words, 2026-11-26).

Tonight's light is what makes it dynamic: the line between day and night on the Moon (the terminator) moves every night, and features near it stand out with long shadows. So the tool shows the real Moon lit the way it is on the chosen night, names what you can see, and points out what's easiest to spot tonight.



## Goals

- A big, real Moon (NASA photo), lit for the chosen night, tilted the way it looks from the visitor's place.
- About 50–60 hand-picked features you can spot with binoculars or a small telescope, each with a short friendly card.
- An "Easiest to see tonight" list that changes with the night.
- Move through nights with the same ruler as Tonight's Moon panel.
- Explore freely: zoom in, and light the whole Moon to see parts in shadow.
- Accessible first (see Accessibility): every feature reachable without the picture.



## Non-goals (for now)

- The far side or a spinnable 3D globe (the user picked "as seen from your place", 2026-11-26).
- All ~9,000 official names. Possible later as an extra layer when zoomed in.
- A "flip like a telescope" view. Possible later.
- A link from Tonight's Moon panel to this tool. Later, because it touches Tonight.
- Eclipses, Moon names, earthshine.



## Anti-goals

- A science tool: layers, coordinates, settings panels, pop-up tutorials (LROC QuickMap and Moon Trek, see References).
- A wall of labels covering the Moon (Google Moon at full zoom).
- Information carried by the picture alone, or by color alone.
- Glass panels, outlines, ALL CAPS labels, eyebrows (see the visual-direction memory).



## Constraints

- Starling's style: solid rounded shapes separated by fill only, the softened palette, Nunito for text, Fraunces `'SOFT' 100` for headings, sentence case, warm short copy.
- No sky band (only Home and Tonight have one).
- Code style: uppercase section headers, blank lines between sections, no other comments, only needed classes.
- Red light works through theme tokens.
- Motion stops for `prefers-reduced-motion: reduce` and `:root.still`.
- No new packages. No server: everything runs in the browser from files Starling hosts.
- Tonight's Moon panel spec lists "photo-real Moon, craters, libration" as non-goals *for the panel*; this tool is where those live.



## Approaches

How the Moon picture is made. The user picked **1** (2026-11-26).

1. **Starling draws the Moon from NASA's flat map (picked).** Load NASA's flat (equirectangular) Moon map once. For the chosen moment, wrap it into a disk on a `<canvas>`: for each pixel of the disk, find the Moon latitude/longitude under it, read that spot from the map, and shade it by the Sun's height there. Real soft terminator with craters popping out, libration for free, "light the whole Moon" = skip shading, and labels line up because the same math places them. Cost: about 40 lines of new math, the hardest code in the tool.
2. **One fixed full-Moon photo with a shadow shape on top**, reusing `MoonShape`. Simple, but the shadow is a smooth curve on top of the photo rather than real low sunlight, and there's no libration. The fallback if 1 proves too much.
3. **NASA Dial-A-Moon pictures per hour.** Dropped: depends on NASA's server every visit, has no fully lit version, and this year's frames failed to load when tested on 2026-11-26.

Earlier choices, also the user's:
- **Real NASA photo, not a Finch-style drawing** ("A, the real NASA photo, for now"). The tile picture stays a flat Starling scene; the photo appears only inside the tool.
- **Near side as seen from your place**, with zoom and a "Light the whole Moon" switch, not a spinnable globe.
- **A hand-picked set of ~50–60 features with friendly cards**, not every official name.



## What's on the page

```
 Moon map                                          (Fraunces title)
 Waning gibbous, 91% lit. The shadow line is crossing Mare Crisium tonight.

 ┌──────────────────────────────────┬─────────────────────────┐
 │                                  │ Easiest to see tonight  │
 │           .-""""""-.             │  ◎ Mare Crisium         │
 │        .'▓▓▓▓ ░ ░  '.            │  ◎ Langrenus            │
 │       /▓▓▓▓▓ • Plato  \          │  ◎ Proclus              │
 │      |▓▓▓▓▓ ░  ░ ░  ░  |    [+]  │  ◎ Posidonius           │
 │       \▓▓▓▓ • Tycho   /     [−]  │                         │
 │        '.▓▓▓ ░  ░   .'           │ [ Light the whole Moon ]│
 │           '-......-'             │ [ Show all names ]      │
 ├──────────────────────────────────┴─────────────────────────┤
 │  Tonight · Thu, Nov 26 · 10pm                               │
 │  ◁ ──|────|────|────▲────|────|────|── ▷                    │
 └─────────────────────────────────────────────────────────────┘

 Every feature on the map
 Seas · Craters · Mountains & valleys · Landing sites   (grouped lists)
```

- **Title and line** (my call): "Moon map", then one plain sentence for the chosen night: phase, percent lit, and which feature the shadow line is crossing. The phase/percent words come from `moonFacts.js` so they match Tonight.
- **The Moon** fills the left two-thirds on wide screens; the list sits on the right. On phones the list goes under the Moon.
- **Easiest to see tonight**: 4–6 features, best first (see How "easiest tonight" works). Tapping one opens its card and marks it on the Moon.
- **Switches** (my call): "Light the whole Moon" and "Show all names". Plain toggle buttons with `aria-pressed`.
- **Zoom**: pinch, trackpad, scroll wheel, or + / − buttons (my call: up to 2× with the 2k map; see Open questions). Drag to pan when zoomed.
- **Ruler of nights** under both, borrowed from Tonight's Moon panel (`MoonRuler`, `useNotchWheel`, `moonNights.js`): same notches, keys, wheel behavior, teal "tonight", and back-to-tonight arrows. The night line shows the chosen night and time.
- **Every feature on the map** (my call): below the main area, every feature grouped by type as lists of buttons. This is how screen reader and keyboard users reach any feature without the picture, and it doubles as a browsable index.



## The Moon picture

- **Source:** NASA SVS CGI Moon Kit color map, 2048×1024 JPG (~450 KB), plus the 1024×512 JPG height map (`ldem_3_8bit.jpg`, ~110 KB) for relief near the shadow line, served from Starling's `public/` folder (canvas needs a same-origin image to read pixels). NASA's file server refused direct downloads (403, even in the user's browser) in late November 2026; the user saved both by hand into `mockups/moon-map/` on 2026-11-30, and the build copies them from there.
- **Drawing:** for the chosen moment, compute (with astronomy-engine, already installed):
  - the sub-Earth point (libration: which Moon latitude/longitude faces us),
  - the sub-solar point (where the Sun is overhead on the Moon),
  - the Moon's tilt in the visitor's sky (the position angle of the Moon's north pole plus the parallactic angle at the visitor's place and time),
  from `Libration`, `RotationAxis`, `GeoVector`/`Equator` and `Horizon`. Then for each disk pixel: un-tilt, find the point on the sphere (orthographic projection around the sub-Earth point), read the map color, and shade by the Sun's altitude there with a soft edge a few degrees wide.
- **Tone: natural gray (the user's pick, 2026-11-30: "Natural looks a lot friendlier").** NASA's colors as they are, a little brightened in the light (`× 1.15`), with the night side blending into `--moon-dark`. A toned version (photo brightness mapped onto `--moon-dark` → `--moon-shadow` → `--crater` → `--moon`) was tried in the mockup and not picked. Red light applies a tint to the canvas (CSS filter) instead of coming from tokens.
- **Night side** (my call): not pure black. A faint `--moon-dark` disk so the Moon's full circle is visible, like the Moon panel's drawing.
- **Which moment:** the ruler's chosen time. If the Moon is below the horizon then, the tilt uses the moment it's highest that night, and the line says so (my call; see Open questions).
- **Opening moment** (my call): the page opens on tonight at the ruler notch nearest the Moon's highest point during tonight's dark hours, or right now if it's night and the Moon is up. If the Moon isn't up at all during tonight's dark hours (near New Moon), it opens at tonight's midnight with the same tilt rule as above, and the line says when the Moon is next visible. The opening sentence and "Easiest to see tonight" describe the shown moment.
- **Zoom structure** (my call): start with the 2k map and up to 2× zoom, but draw only the part of the disk inside the visible box, so moving to a 4k map later is mostly a file swap.
- **Southern hemisphere:** handled by the tilt math (the Moon appears upside down compared to the north). No separate flip.
- **Speed:** a ~600 px disk is ~360k pixels per draw; redraw on each ruler notch. If it's slow on phones, draw at lower resolution while dragging and sharpen after. Left to the builder.



## Features and cards

**The set (draft, ~60, to be trimmed with the user):**

- **Seas and plains (use the English name first, Latin second, my call):** Sea of Tranquility (Mare Tranquillitatis), Sea of Serenity, Sea of Rains (Imbrium), Sea of Crises, Sea of Fertility, Sea of Nectar, Sea of Clouds, Sea of Moisture, Sea of Cold, Sea of Vapors, Sea That Has Become Known (Cognitum), Sea of Islands, Ocean of Storms, Bay of Rainbows (Sinus Iridum), Central Bay (Sinus Medii), Marsh of Decay, Lake of Dreams, Smyth's Sea, Border Sea, Eastern Sea (Orientale, only near the edge on good libration nights).
- **Craters:** Tycho, Copernicus, Kepler, Aristarchus, Plato, Clavius, Ptolemaeus, Alphonsus, Arzachel, Theophilus, Cyrillus, Catharina, Posidonius, Langrenus, Petavius, Gassendi, Grimaldi, Schickard, Archimedes, Eratosthenes, Aristoteles, Eudoxus, Maginus, Proclus, Hipparchus, Albategnius, Janssen, Endymion, Atlas, Hercules.
- **Mountains, valleys and oddities:** Apennine Mountains, Caucasus Mountains, Alps, Alpine Valley, Straight Wall (Rupes Recta), Jura Mountains, Mons Pico, Mons Piton, Hyginus Rille, Schröter's Valley, Reiner Gamma, Lunar X.
- **Landing sites:** Apollo 11, 12, 14, 15, 16, 17.

**Data per feature** (a hand-written `moonFeatures.js`, like the catalog's hand files): id, name, Latin name (seas), type, latitude, longitude, diameter in km (from the IAU/USGS Gazetteer page for each name), gear (eyes / binoculars / small telescope), best light (low Sun / high Sun / any), and the card text.

**The card** (opens from a dot, a list row, or the full list). My call: a new card for this page, not Tonight's `Popover.jsx` (which is tied to Tonight's routes and tiles). On wide screens it takes the place of the "Easiest to see tonight" list in the right column, with a back button to the list, so it never covers the Moon. On phones it's a bottom sheet in the same style as Tonight's panels. It has no page address of its own for now.
- Name (Fraunces) and type with size: "Crater · 53 miles across" (miles for US visitors, km elsewhere, following `distanceWords`). My call: no state or country comparisons, since they only make sense to some visitors; where a comparison helps, it uses the Moon itself ("one of the biggest craters you can see").
- What to look for: one or two sentences ("Bright rays splash out across half the Moon. They shine brightest near full.").
- Gear: eye, binoculars or telescope glyph from `sky-icons/GearGlyph.jsx`, with words.
- Tonight: "On the shadow line tonight, great time to look!" / "Lit, but flat in high sunlight" / "In shadow tonight".
- Best nights: the next night it's at its best, computed ("Next best: Wed, Dec 2").
- Named after: one line ("Tycho Brahe, a Danish astronomer of the 1500s").

Card text is drafted by Claude and edited by the user for warmth, like other Starling copy.



## How "easiest tonight" works

For each feature, compute the Sun's altitude above it at the chosen moment (from the sub-solar point).
- **Low-Sun features** (craters, mountains, valleys, the Straight Wall, Lunar X): best when the Sun is between about 2° and 20° above them, near the terminator.
- **High-Sun features** (ray craters like Tycho and Copernicus, Aristarchus, Reiner Gamma): best when the Sun is high, near full Moon.
- **Seas**: easy whenever lit; they rank low unless little else is.
Rank by how well tonight matches each feature's best light, prefer eyes/binoculars features over telescope ones, and show the top 4–6. "Next best" searches forward night by night (at the ruler's notch times) for the next match. Exact thresholds are left to the builder and checked against a few known nights (Lunar X appears about 6 days after New Moon, for example).



## Labels on the Moon

- A small teal dot for each feature on the lit side. Dots in shadow are hidden until "Light the whole Moon" is on (changed in the mockup because 60 dots looked busy), except the chosen feature.
- Names show for "Easiest to see tonight" picks and the chosen feature. "Show all names" shows the rest, thinning names that would overlap.
- Labels are real HTML positioned over the canvas, not drawn into it, so they stay sharp and readable.
- Features past the edge of the visible face (libration) are hidden on that night and say so in their card ("Just around the edge tonight").



## Accessibility

Checked against the accessibility-first list:
- **Text for every visual:** the canvas has `role="img"` and a label in words ("Moon, waning gibbous, 91% lit, lit on the left"). The "Easiest to see tonight" list and "Every feature on the map" give the same information as the picture.
- **Not color alone:** "On the shadow line tonight" is said in words in the list and card, not only by a dot's color.
- **Touch targets:** dots have a 44 px invisible hit area; the + / − buttons mean you never need to pinch.
- **Keyboard:** every dot, list row, switch and button is a real button. Arrow keys pan and +/− zoom when the Moon has focus. The ruler keeps its keys. Escape closes a card and returns focus.
- **Screen readers:** dots announce name and tonight's state; the night line is a live region when the ruler moves (polite, not chatty).
- **200% zoom and phones:** the layout stacks; the Moon scales to the column width.
- **Motion:** zoom and shading changes glide briefly; instant for reduced motion and `:root.still`.
- **Red light:** the toned Moon follows the tokens. If the user picks the natural gray photo, red light applies a tint (filter) to the canvas instead.



## Data sources and licenses

| What | Source | License / credit | Limits |
|---|---|---|---|
| Moon color map | NASA SVS CGI Moon Kit (svs.gsfc.nasa.gov/4720), LRO LROC WAC mosaic | Public domain. Credit: "NASA's Scientific Visualization Studio" | "Optimized for aesthetics, not science"; above 70° latitude filled from a lower-resolution map (the poles are at the edge anyway) |
| Feature names, positions, sizes | IAU Working Group for Planetary System Nomenclature, Gazetteer of Planetary Nomenclature hosted by USGS Astrogeology (planetarynames.wr.usgs.gov) | No license stated (US government site; names are IAU). Credit both on the Credits page | Positions in the LOLA 2011 frame, east longitude; copied by hand for ~60 features |
| Libration, Sun position, tilt | astronomy-engine (already installed, MIT) | Already credited | — |

Credits page: add the NASA SVS and IAU/USGS lines inside the existing Moon planet (Credits page edit happens during the build, not now).



## References

Captured 2026-11-26 with headless Chrome (screenshots in this session's scratchpad, not in the repo):
- **Google Moon** (google.com/maps/space/moon): closest to the idea. Real photo, names appear as you zoom. But a flat strip, no phase, no tonight, nothing explains what you're seeing. Take: names on a real photo. Avoid: a wall of labels.
- **LROC QuickMap** and **NASA Moon Trek**: gorgeous imagery, but science tools with layers, coordinates and tutorials. Avoid.
- **NASA Dial-A-Moon**: real lighting and libration for any hour, with plain label/value facts. Take: real light, plain facts. No feature names.
- **MoonGiant, timeanddate**: phase only; the Moon is a picture you can't explore.
- **RASC "Explore the Moon"** and **NASA's Observe the Moon Night maps** (PDFs): curated binocular feature lists, explained by days after quarter phases. Take: a curated set and "when it's best".
- **Apple Weather's Moon panel** (already Starling's Moon panel pattern): the ruler and plain rows.
- **in-the-sky.org** blocks automated visits; the user may share screenshots.



## Left to the builder

- Exact sizes, spacing, and the breakpoint where the list moves under the Moon.
- Shading edge width, night-side brightness, and the "easiest tonight" thresholds (within the rules above).
- Label thinning rule for "Show all names".
- Performance tactics for redraws.
- File names inside `src/components/moon-map/` and `src/sky/` (suggested: `moonMap.js` for the math, `moonFeatures.js` for the data).
- The tile's flat scene (designed with the mockups).



## Open questions

1. ~~Toned or natural photo?~~ Settled 2026-11-30: natural gray. The user said everything else in mockup round 1 "is looking good" (layout, card in the right column, switches, ruler, phone sheet).
2. **Zoom depth, later.** The 2k map gives ~1000 px across the face, so about 2× zoom stays sharp. A 4k JPG made once from NASA's 4k TIFF (~1.5–2 MB) would allow 4×. Starts at 2×; revisit after the build.
3. **Moon below the horizon at the chosen time.** Show its tilt at its highest point that night (my call), or always use north-up when it's not up?
4. **English or Latin names first for seas?** My call is English first ("Sea of Tranquility"), Latin second.
5. **The feature set.** Trim or add from the draft list after seeing it on the mockup.
