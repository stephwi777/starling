# Solar system view design

Date: 2026-11-26. Status: approved by the user on 2026-11-26. Mockups next: `mockups/tool-solar-system.html`.

Tile: `solar-system`, "Solar system view", "See where the planets are around the Sun.", route `/tools/solar-system`, group "Find your way around the sky". The idea came from in-the-sky.org.



## Why

The user wants this tool to be about **wonder first** (2026-11-26). A visitor opens it and sees the real solar system as it is right now, in Starling's own look: a model they can turn, tilt, zoom and send forward or back in time. The practical side (which planets you can see tonight) belongs to Tonight; this tool links there and doesn't compete with it.

Who it's for: every Starling visitor, especially hobbyists and curious newcomers who have never pictured where the planets actually are. Advanced visitors get exact numbers through the existing Hobbyist/Advanced setting.



## Goals

- Show where every planet is around the Sun on any date, starting from today.
- Feel like a small, beautiful object you can pick up and turn, in Starling's flat, rounded Finch-like style.
- Make time visible: scrub through days, months and years and watch the planets glide.
- Teach a little: tap a planet for a few plain-language facts.
- Accessibility first: everything the picture shows is also said in words, and everything you can drag can also be done with buttons and keys.



## Non-goals

- No rise/set times, sky positions or ephemeris tables. That's Tonight and the Almanac.
- No moons, asteroids, comets or spacecraft (for now; see open questions).
- No realistic photo-textured globes in this version.



## Anti-goals

- A dense control panel of checkboxes and number fields (fourmilab, meteorshowers.org's settings box).
- Glass panels, glowing sci-fi borders and ALL CAPS labels (Solar System Scope's look).
- A model that only works with a mouse, or a picture with no words behind it.
- Motion that starts by itself and can't be stopped.



## Approaches

How the picture is drawn. The user picked 1 (2026-11-26).

1. **SVG with Starling's own 3D math (picked).** astronomy-engine gives each planet's position around the Sun; a small function turns and tilts those points and flattens them onto the screen. Orbits, planets and labels are real SVG elements, drawn with the existing planet art. Screen readers, focus and red light work like the rest of the site, and the code reads like Tonight's. A few hundred orbit points animate smoothly in SVG.
2. **Canvas.** Same math, painted onto one bitmap. A little faster, but the planet art would have to be redrawn in canvas code, red light colors read from CSS by hand, and nothing inside is reachable by keyboard or screen reader.
3. **three.js.** A real 3D engine and a large new package. Right for realistic globes, overkill for flat art. Kept as the route back if the user later wants "real 3D" (see open questions).

Earlier choices the user made, each from three options:

- **Kind of 3D:** a turnable model with Starling's own flat planets on thin orbit rings, like meteorshowers.org but in Starling's style (picked "most likely", to be judged from the mockups). Rejected for now: realistic globes like NASA Eyes; a still diorama.
- **Distances:** squeezed to fit, with a **Real distances** switch that slides the orbits out to true scale (picked "for now"). Rejected: true scale only; squeezed only.
- **Time:** a day ruler you scrub, with Play and Today buttons and the date in words (picked). Rejected: play and speed only; today only.
- **Planet details:** a small facts card for the chosen planet, reachable by tapping the model or from a list below it (picked). Rejected: names only; a full data table.



## What the page shows

From top to bottom (exact arrangement is for the mockups):

1. **Title and one line.** The shared `<ToolTitle>Solar system view</ToolTitle>` (`src/components/tools/ToolTitle.jsx`: a teal circled back arrow linking to /tools, named "Back to Sky tools", then the real `h1`; the user asked for it on every tool, 2026-12-01) and one warm sentence, for example "Here's where the planets are around the Sun today. Give it a spin!"
2. **The model.** A large rounded panel in the darkest surface color holding the solar system:
   - The **Sun** at the center with a soft round glow (the page's one special effect, like the Home Moon's glow).
   - **Orbit rings**: thin, quiet lines (mist at low opacity), drawn from each planet's real orbit, so Mercury's and Mars's look slightly off-center.
   - **Planets**: the existing `PlanetIcon` drawings (`src/components/sky-icons/planets.jsx`) and the existing Earth drawing (`src/components/ui/icons.jsx`), all drawn much bigger than real so they can be seen and tapped. Short name labels next to each planet that never cross another label or planet.
   - **Earth** gets a quiet "You are here" under its name.
   - Planets behind the Sun are drawn behind it, so the depth reads right.
   - A small note in a corner: "Planets drawn much bigger than real. Distances squeezed to fit." (The second sentence changes when Real distances is on.)
3. **View controls**, near the model: Turn left/right, Tilt up/down, Zoom in/out, Reset view, and the **Real distances** switch.
4. **Time controls** under the model:
   - The date in words, large: "Thursday, November 26, 2026".
   - A **day ruler**: a horizontal tick ruler (like Apple Weather's Moon tool) that you drag to slide the date. A small Days / Months / Years choice sets how far one tick moves.
   - **Play/Pause** (runs time forward at a gentle speed set by the Days/Months/Years choice), **Today**, and step back / step forward buttons.
5. **Planet list**: every planet in order from the Sun, each a row with its icon in a soft rounded well, its name, and one plain line for the chosen date ("About 5 times as far from the Sun as we are"). Choosing a row selects that planet.
6. **Facts card** for the selected planet (opens beside the model on wide screens, below it on phones; the mockups decide):
   - Distance from the Sun and from Earth on the chosen date, in plain words first ("about 5 times as far from the Sun as Earth", "about 600 million km from us"), with the exact numbers on a quieter second line ("5.2 AU · 778 million km"). It doesn't depend on the Hobbyist/Advanced setting: that setting is saved but no page shows a switch for it yet, so this tool doesn't wait for one.
   - How long its year is ("A year here lasts 29 Earth years").
   - One curious, hand-written fact.
   - A "Look for it tonight" link to Tonight's Up tonight panel (`/tonight/up`), plain, always shown (not for Earth). Opening it with the planet already picked, or hiding it when the planet is too near the Sun, is later work on Tonight.
   - For Earth, a friendly line instead ("Home! We're about 150 million km from the Sun today.").

Pluto appears, labeled "Pluto (dwarf planet)", only when Real distances is on (Claude's call).



- **One screen (the user, 2026-12-01, for every tool):** the model, its view buttons and the whole time area fit on one screen together, so turning or scrubbing never means scrolling to see the result. The model's height follows the screen: `clamp(260px, calc(100svh - 310px), 540px)` on wide screens and `clamp(220px, calc(100svh - 430px), 380px)` on phones (round 2, after the phone view buttons moved to two rows). Measured in the mockup: 774 px at 1280×800 and 772 px at 375×812.



## How it behaves

- **Opens on today**, the current moment, with one gentle 20° turn to hint that the model can be dragged (the user's pick, 2026-12-01; see open question 2). After that nothing moves until the visitor turns, drags the ruler or presses Play.
- **Turning:** with a mouse, drag sideways to turn the model around the Sun and up and down to tilt it between top-down and edge-on (tilt is clamped, so it never flips upside down); the scroll wheel zooms only while the model has focus or the pointer is held, so the page still scrolls. On touch screens, one finger dragging sideways turns; one finger up and down **scrolls the page as usual** (`touch-action: pan-y`), so the model never traps scrolling; two fingers tilt (drag) and zoom (pinch). Turn, Tilt and Zoom buttons do all of this in fixed steps. A starting view is tilted about 30° from top-down (mockups decide).
- **Real distances:** the switch smoothly slides the orbits from squeezed to true scale over about 1.5 s and zooms out to fit, so the inner planets visibly shrink into a tiny knot and Neptune drifts far away. Turning it off slides them back.
- **The knot:** planets keep a minimum drawn size, so when they crowd together (Real distances, zoomed out), the crowded ones are replaced by one group label, "Inner planets", with one 44 px tap area. Tapping it zooms in until they separate. Rule: whenever two planets' tap circles would overlap, the planet farther from the Sun keeps its own label and tap area and the closer ones join the group. Zooming in splits the group again.
- **Squeezed distances (suggested starting point):** each planet keeps its real direction from the Sun, but its distance becomes `distance ^ 0.4` (in AU). That keeps the order and the orbit shapes, spaces the inner planets apart and pulls the outer ones in. The exponent is tuned in the mockups. Real distances animates the exponent from 0.4 to 1.
- **Time:** dragging the ruler moves the date continuously; the planets glide with it. Play advances time; Pause stops it. Today returns to now. Dates run from 1900 to 2100 (the user, 2026-12-02).
- **Selecting a planet:** tap it in the model, or choose its row in the list. The planet gets a soft ring around it in the model, its row is marked, and the facts card shows it. Tapping empty space doesn't clear it (less fiddly on phones).
- **Pause animations and reduced motion** (`html.still` and `prefers-reduced-motion`): Play is hidden, the Real distances change and all gliding happen instantly, and nothing drifts. Visitors can still turn the model and step through dates by hand.
- **Red light:** all colors come from theme tokens, so it works with no extra code.



## Data and math

- **Positions:** astronomy-engine `Astronomy.HelioVector(body, date)` for Mercury through Neptune, Pluto and Earth. It returns J2000 equatorial coordinates; rotate them to the ecliptic with `Astronomy.Rotation_EQJ_ECL()` and `Astronomy.RotateVector` so the planets lie on a flat plane. Already a dependency (`astronomy-engine ^2.1.19`, MIT license), runs in the browser with no network calls, accurate far beyond what the picture needs across 1900 to 2100.
- **Orbit rings:** sample each planet's position over one of its years (about 180 points per orbit, once per page load, cached) and draw a closed path through the projected points. Pluto's orbit (248 years) can be sampled at wider steps.
- **Projection:** a pure function `project(point, turn, tilt, zoom)` that rotates around the vertical axis (turn), then around the horizontal axis (tilt), then drops depth to get screen x/y, keeping depth for drawing order. Simple orthographic projection (no perspective) to start; the mockups can try a gentle perspective.
- **Distances in words:** from the same vectors. Distance from Earth = length of (planet − Earth).
- **Facts:** year lengths and one curious fact per planet, written by us from NASA's Planetary Fact Sheet (US government work, public domain). Stored in a small hand-written list next to the existing `src/sky/catalog/planets.js`.
- **No external services**, no downloads, works offline.



## Accessibility

Checked against the accessibility-first list:

- **Words for every picture:** the planet list is the text version of the model and updates with the date. The model's SVG has a short label ("Model of the solar system on November 26, 2026") and its individual planets are hidden from screen readers so they don't hear everything twice.
- **Keyboard:** the list rows and every control are real buttons. The model itself can take focus, and then arrow keys turn and tilt, + and − zoom. Planets inside the model are not separate tab stops (the list covers them), so keyboard users don't tab through nine planets twice.
- **Dragging has button alternatives** (WCAG 2.5.7): Turn, Tilt, Zoom, Reset view, and step buttons beside the day ruler. The ruler is a real slider (`input type="range"` styled, or `role="slider"` with arrow, Page Up/Down and Home/End keys) with `aria-valuetext` set to the date in words.
- **Announcements:** the date is announced politely when changed by buttons or keys, not continuously while playing or dragging.
- **Touch targets at least 44 px:** every planet has an invisible 44 px tap circle; buttons are 44 px tall.
- **Not color alone:** every planet has a name label; the selected planet gets a ring and a marked row, not just a color change.
- **Text contrast** at least 4.5:1 on the dark panel; orbit rings are decorative and can be quieter.
- **200% zoom and phones:** controls wrap under the model; the model keeps its square-ish shape and shrinks.
- **Motion:** never starts by itself; stops entirely with Pause animations or reduced motion (see above).
- **Plain words:** Hobbyist mode never shows AU or degrees.



## References

- **meteorshowers.org** (the user: "just really cool"; captured headless 2026-11-26): thin colored orbit lines on a tilted plane, drag to turn, date and speed controls. We borrow the turnable tilted plane and calm orbit lines. Its controls box (checkboxes, number fields) and photo Milky Way are what we avoid.
- **in-the-sky.org** (where the idea came from; blocks automated visits): a top-down orrery split into inner and outer planet views. Our squeezed distances solve the same problem in one view.
- **Solar System Live, fourmilab.ch** (captured): top-down orrery with a Real / Logarithmic / Equal orbits choice and an ephemeris table. Confirms that squeezed distances are a known, honest approach. Its form-heavy controls and table are what we avoid.
- **"If the Moon were only 1 pixel", joshworth.com** (captured): a true-scale solar system you scroll through. The wonder of how empty space is inspired the Real distances moment.
- **Apple Weather's Moon tool** (the user's screenshots, 2026-11-18): the tick ruler you scrub through days. Our day ruler copies the idea, not the look.
- **NASA's Eyes on the Solar System** and **Solar System Scope**: realistic 3D models. Only their loading screens rendered headless; the user can share screenshots if we revisit realistic globes.



## Decided by Claude (the user can change these)

- Planets drawn much bigger than real, with a short note saying so.
- Earth gets "You are here". The Moon isn't drawn (it would sit on top of Earth).
- Pluto shows only with Real distances on, labeled as a dwarf planet.
- Opens on today, still, until the visitor acts.
- Planets in the model aren't tab stops; the list is the keyboard path.
- Facts show plain words first and exact numbers on a quieter line, without the Hobbyist/Advanced setting (it has no switch on the site yet).
- On touch screens one-finger up and down scrolls the page; two fingers tilt and zoom.
- Crowded planets merge into one "Inner planets" label you tap to zoom in.
- "Look for it tonight" is a plain link to `/tonight/up`.
- Facts come from NASA's public-domain fact sheet, written in Starling's warm, plain voice (the user edits copy).



- Mockup round 2 (2026-12-01, after the user said "Looks good, refine"): labels are placed right, left, below or above each planet, whichever is free, with the picked planet and Earth placed first; a name that can't fit anywhere is left off (the planet stays tappable and is in the list). On phones the view buttons sit in two rows (six turn/tilt/zoom buttons, then Reset view and Real distances), and the model keeps a margin at its sides so outer planets have room for their names.



## Open questions

1. **Realistic 3D later?** The user said they might go back to "the 3D idea". If so, three.js (approach 3) is the route, and the facts card, list and day ruler stay the same.
2. ~~Opening moment~~ **Decided 2026-12-01:** yes, one gentle turn. About 0.9 s after load the model eases through 20° over about 2.4 s, once, then stops. It stops early the moment the visitor drags, uses a key or presses a view button, and never runs with Pause animations or reduced motion.
3. ~~Date range~~ **Decided 2026-12-02:** 1900 to 2100 (the user). Dragging, stepping or playing past either end stops at the edge.
4. **Play speed:** how fast should a year pass? Decided by feel in the mockups.
5. ~~Tile scene~~ **Decided 2026-12-01:** the user picked **A, the tilted dish** (`SceneTilted` in `mockups/tool-solar-system.jsx`): three orbit ellipses on a tilted plane around a glowing Sun, with Earth, Mars and Saturn.
6. **Later additions:** the Moon around Earth when zoomed in, the asteroid belt as a faint dotted ring, notable comets (the Calendar already computes comet orbits in `src/sky/calendar/cometOrbit.js`).



## Left to the builder

- Keep the drawing separate from the data and controls: `solarSystem.js` and the list, facts card and day ruler know nothing about SVG, so the picture could be swapped for three.js later without touching them. That split comes naturally and costs nothing extra.
- File layout. Suggested: `src/sky/solarSystem.js` (positions, orbit sampling, squeeze, projection, distance words; pure and tested with Vitest), `src/components/solar-system/` (model, day ruler, view controls, planet list, facts card), `src/pages/SolarSystem.jsx` + `.css`, the route in `App.jsx`, and `ready: true` + `Scene` for the tile in `src/components/tools/toolList.js`.
- Exact sizes, label placement rules, the ruler's tick design, and the facts card's position, all from the approved mockups.
- How Earth's drawing is shared between `ui/icons.jsx` and the model (export it, or a small shared part).
- Exact wording of the facts and lines (the user edits copy).
