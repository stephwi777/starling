# Phone sky view design

Date: 2026-11-26. Status: approved by the user on 2026-11-26.

Tile: id `phone`, name "Phone sky view", line "Hold up your phone and see what you're looking at.", route `/tools/phone`, group "Find your way around the sky".



## Why

The user wants the **wow moment**: "like realizing that bright dot is Jupiter." Someone in their backyard notices a bright dot, lifts their phone toward it, and Starling tells them what it is. This isn't a study tool or a planner. It's the quick, delightful answer to "what's that?"



## Who it's for

- **Curious people outside with a phone**, often new to the sky, who spot something bright and want its name now. This is the only case the screen is designed around.
- **Hobbyists** who want to check a constellation or find a planet they've read about ("Where's Saturn?").
- **Desktop visitors and phones without motion sensors**, who get a draggable version and a nudge to open the page on their phone.



## Goals

- Point the phone anywhere in the sky and see a Starling-drawn sky that matches what's above you, moving as the phone moves.
- **Lead with the best thing in view.** The Moon, a planet or a bright named star gets a clear label and one friendly line. Fainter things stay quiet until tapped.
- A calm screen with room for the wow: sky, horizon, compass letters, and very little else.
- Help finding one thing: pick "Jupiter" and an arrow plus plain words guide you there.
- Honest and calm about compass trouble, with a simple fix.
- Private: everything happens on the phone. Nothing is uploaded.
- Accessible first (see "Accessibility").



## Non-goals

- **The camera behind the stars (AR).** The user picked a drawn sky (2026-11-26). See "Approaches".
- Planning or scrolling through the night. It always shows right now. The Star dome has the night ruler.
- Naming things in a photo. That's Photo star finder, which stays separate (see "Photo star finder").
- Satellites and the space station. That's the passes tool.
- Layers menus, gear circles and search with Favorites. Those live in the Star dome.



## Anti-goals

- A busy screen: Sky Lens's neon rings, ALL CAPS labels and glassy boxes, or every star labeled.
- A bright screen that ruins night vision.
- Alarming warnings or a scary permission screen. Asking for motion access should feel friendly and short.
- Pretending to be exact when the compass is off.



## Approaches

How the sky is shown (decided with the user):

1. **A drawn sky (picked; the user took Claude's pick, 2026-11-26).** A dim, Starling-styled sky that matches the real one above you. You glance from the phone to the real dot. It needs one permission (motion), keeps your eyes dark-adapted, and small compass errors matter less because nothing visibly misses a real dot.
2. **The phone's camera behind the stars.** Very direct, but it needs a second permission, the bright screen spoils night vision, phone cameras only show the Moon and the brightest planets at night, and with a compass 15° off the label visibly misses the dot.

How it's built (one sensible way, agreed 2026-11-26):

1. **The Star dome's canvas drawing, aimed by the phone (picked).** The dome spec already splits its drawing into sky positions, a view, a projection, a draw list and a canvas painter. Phone sky view uses all of these. Only the **view** changes: it comes from the phone's compass and tilt instead of dragging.
2. **A 3D library (three.js).** A big new package, a different look from the dome, and a 3D way of thinking for dots and lines. Ruled out.
3. **SVG.** Hundreds of moving stars redrawn 60 times a second stutter on phones. Ruled out.

Where it lives (**open, decided after the mockups**; the user couldn't decide yet and wants to see both):

- **A) Its own page** at `/tools/phone`, phone-first, with its own Start step and compass help. Simple to find and explain; repeats some of the Star dome's screen.
- **B) A "Follow my phone" button inside the Star dome**, like Stellarium. One sky to learn, with search, cards and gear coming along. The tile opens the dome with the button already on. The dome gets one more control, hidden on desktops.

The Star dome spec already plans a "Use my phone's direction" button that links here, so either way the two tools meet. The rest of this document is written so it works for both A and B. Where they differ, it says so.



## The screen

Full screen like the Star dome: Starling's header and footer are hidden, and a round "← Starling" pill returns to the page you came from. Everything floats over the sky in small solid rounded shapes on the softened palette (no glass, no outlines), sized for thumbs.

```
Phone, pointing at Jupiter
┌───────────────────────────┐
│ (← Starling)       (List) │
│   ·      ·          ·     │
│        ·   Taurus         │
│   ·             ·         │
│        ╭─────╮            │
│        │  ●  │ Jupiter    │
│        ╰─────╯            │
│   The biggest planet!     │
│   Binoculars show its     │
│   four moons.        ·    │
│ ▁▂▃▂▁▁ hills ▁▂▁ E ▁▂▁▁▁▁ │
│ (Find)    ( ✓ Compass )   │
└───────────────────────────┘
```

- **The sky:** the Star dome's look. Flat sky bands, soft teal constellation lines, round star dots sized by brightness, planets and the Moon as Starling's icons (the Moon in its real phase), and constellation names in mist. Stars to about magnitude 5.5, so it looks like a dark backyard rather than a star atlas.
- **The ground:** the dome's hills and snowfield, so pointing down shows the ground with "Below the horizon" objects faded (the dome's see-through style), and pointing at the horizon shows N, E, S, W in beak yellow.
- **The aiming ring:** a soft ring in the middle of the screen. Whatever is inside it gets named under it.
- **The hero label:** what you're pointing at gets the biggest label and one friendly line from the catalog hints. The hero is chosen from the objects **in or near the aiming ring** (within about a fifth of the screen from the center), so the Moon at the edge never steals the label from the Jupiter you're aiming at. Among those, the ranking is: Moon, then planets (brightest first), then named stars brighter than magnitude 1.5, then the constellation nearest the center. Only one hero at a time, and the ring, the hero label, Enter on desktop and the screen reader announcement all name the same object. Other planets and bright stars anywhere on screen get small plain labels; everything else is unlabeled until tapped.
- **Tap anything** to open the Star dome's card (Hobbyist words, Advanced numbers). The card is shared, not redrawn.
- **Bottom left: Find.** A short list of what's up now (planets, Moon, bright stars, constellations), plus typing to filter. Choosing one shows a gentle arrow at the screen's edge and plain words: "Turn left a little and tilt up about two fists." When it's inside the ring, the ring glows softly and the guide says "There it is!"
- **Bottom right: the compass badge.** A small calm pill: "✓ Compass" when readings are steady, "Compass shaky" when they jump. Tapping it opens the compass help (below).
- **Top right: List.** The "In view now" text list (see "Accessibility"), using the same grouped-list pattern as Photo star finder's "In your photo": Planets, Constellations, Named stars, Sky treasures, each row an icon well, a name and a short hint. Tapping a row starts Find for it.
- **Field of view:** about 60° across the long side, roughly what a phone camera sees, so the drawing feels like a window onto the sky. Pinch to zoom in on a planet or cluster. (Exact value tuned in the mockups.)
- **Portrait and landscape** both work. The drawing stays level with the real horizon as you tilt the phone sideways.
- **The screen stays on** while the view is open (Wake Lock, where the browser supports it).



## Starting: the motion permission

iPhones only share motion data after a tap and a yes in a system prompt. Android shares it without asking. The page handles both with one friendly step.

```
┌───────────────────────────┐
│ (← Starling)              │
│                           │
│        (phone icon        │
│         raised to         │
│         the sky)          │
│                           │
│  Hold up your phone and   │
│  see what you're looking  │
│  at!                      │
│                           │
│  Starling uses your       │
│  phone's motion to know   │
│  where it's pointing.     │
│  It all stays on your     │
│  phone.                   │
│                           │
│     [   Start   ]         │
│                           │
│   Look around by dragging │
└───────────────────────────┘
```

- **One yellow Start button** (the only yellow button on the screen). On iPhone, tapping it calls `DeviceOrientationEvent.requestPermission()` directly inside the tap, so the system prompt appears. Safari remembers the answer for the site.
- **"Look around by dragging"** is a quiet text link for anyone who'd rather not share motion. It opens the same sky in drag mode.
- **If the visitor says no,** the sky opens in drag mode with a short note: "No problem! You can drag to look around. To use your phone's motion later, see how." "See how" opens steps for turning motion access back on in iPhone Settings. The exact steps are checked on a real iPhone during the build.
- **Location:** the view needs to know where you are. It uses Starling's saved place (`src/place/`). If none is set, the start screen shows Starling's usual location pill above the Start button. Nothing new is asked if a place is already saved.
- **On Android and phones that never ask,** Start just begins.
- **No motion sensor at all** (most computers, some tablets): the start screen becomes the desktop screen (below).



## Compass accuracy

Phone compasses are often 10–20° off, and worse near cars, railings, speakers or anything metal. The page is honest about it and offers two simple fixes.

- **Spotting trouble:** the page watches how much the heading jumps while the phone is fairly still. iPhones also report an accuracy number (`webkitCompassAccuracy`; to be checked on a real device). When readings are shaky, the badge changes to "Compass shaky." It never shows a red warning.
- **Compass help sheet:** tapping the badge opens a short sheet.
  - "Step away from cars, railings and metal."
  - "Wave your phone in a slow figure 8 a few times."
  - **Line it up:** "Can you see something bright in the real sky? Tap it on the screen, then point your phone right at the real one." The page compares where the compass says you're pointing with where that object really is and shifts the whole sky by the difference. A small "Lined up ✓" note shows, with "Undo" next to it. The correction is kept until the page closes, since it depends on where you're standing.
- **Magnetic north vs. true north:** phone compasses point to magnetic north, which can be up to ~20° from true north depending on where you live. Starling corrects for this with the World Magnetic Model for the visitor's place (see "Data sources"). Whether each browser already corrects for it is checked on real iPhones and Androids during the build; the correction is only applied where it's needed.
- **Smoothing:** readings are smoothed so the sky glides instead of shaking, but stays quick enough to feel attached to the phone. The amount is tuned on a real phone.



## Daytime

- The view works any time. In daylight the sky is drawn in the deep daytime blue from the living-sky work, with only the Sun, the Moon and Venus shown brightly, and faint stars drawn very faintly so people can still explore.
- A short line at the top says: "It's daytime. Here's where everything is behind the sunlight."
- **The Sun** gets a clear, calm label when it's in view or near the ring: "The Sun. Never look at it directly." The Find list doesn't offer the Sun.



## Desktop and phones without sensors

- **The same sky, draggable** with the mouse or finger, arrow keys to turn and tilt, and + and − to zoom. Starting view: facing south (north in the southern hemisphere) at the brightest planet's height, or 30° up if no planet is up.
- **A calm note at the top:** "This one's made for your phone. Open this page there to point it at the sky." Below it, a small QR code for the page (a fixed address, so it can be made once as an SVG file; no new package in the site).
- In option B, the dome simply hides the "Follow my phone" button on desktops, and the tile opens the plain dome with the same note.



## Photo star finder

The user asked whether to merge the two tools (2026-11-26). The Photo star finder session recommended keeping them separate, and this design does.

- **Different moments:** Phone sky view is "what am I looking at right now, outside", and private: once the page has loaded, nothing is sent anywhere. Photo star finder is "what did I catch earlier": it uploads to astrometry.net, takes 1–3 minutes, and ends in a picture to save.
- **Different machinery:** compass and tilt (10–20° off) vs. a pixel-exact photo solve. The user already said real-time pointing belongs here, and the approved Photo star finder spec lists it as a non-goal.
- **Shared:** the look of lines and labels (soft teal lines with gaps at the stars, Nunito names with a dark glow, labels placed so they don't collide), the grouped list pattern ("In your photo" there, "In view now" here), and the Star dome's card.
- **Possible later:** cross-links like "See it live with Phone sky view" on the photo result page. Not part of this tool's first version.



## Data sources

| Data | Source | License | Status and limits |
|---|---|---|---|
| Stars, constellation lines and names, deep sky | the Star dome's star list and Starling's catalog (`src/sky/catalog/`), from d3-celestial (Hipparcos, SEDS) | BSD | Shared with the dome; this view draws to about magnitude 5.5 |
| Positions in the sky (height and direction) | `fastSky.js` (`ofDate`, `horizonAt`) for fixed objects; astronomy-engine for the Sun, Moon and planets | MIT (astronomy-engine) | Already installed; fast enough to recompute every frame for visible objects, or once a minute for everything |
| Phone direction and tilt | the browser's `deviceorientation` event: `webkitCompassHeading` on iPhone, `deviceorientationabsolute` on Android Chrome | Web standard | HTTPS only (GitHub Pages is fine). iPhone needs the Start tap. Firefox for Android support to be checked |
| Magnetic declination (magnetic vs. true north) | NOAA World Magnetic Model 2025 (WMM2025) coefficients | US government work, public domain | Valid 2025–2030; a small coefficient file and a short function, tested against NOAA's published test values. Only used where the browser reports magnetic north |
| Screen staying on | Screen Wake Lock API | Web standard | iPhone Safari 16.4+ and Chrome; quietly skipped where missing |
| Hints for the hero label and card | `src/sky/catalog/hints.js` and generated lines in `sky.js` | Starling's own | Already written |
| Location | Starling's saved place (`src/place/`) | Starling's own | Already built |

The Credits page gets a line for NOAA's World Magnetic Model. Nothing is sent to any server by this tool.



## Accessibility

Checked against Starling's accessibility-first list. The core of this tool is a motion gesture, so the alternatives matter most here.

- **Motion is never required.** Everything works by dragging, by keyboard, and through the "In view now" list (WCAG 2.5.4, Motion Actuation). Drag mode can be turned on any time with a "Stop following my phone" button in the compass sheet, so the sky doesn't swing when someone just wants to read.
- **Text equivalent for every visual:**
  - the "In view now" list, with plain directions ("Jupiter: east, about 3 fists up")
  - the hero label and card in real text
  - the canvas labeled as one image ("Sky view pointing east, about 2 fists up")
- **Screen readers:** when the object in the ring changes and stays there for about a second, it's announced politely ("Jupiter, the biggest planet"). It's never announced on every movement. Find's guide words ("Turn left a little") are announced the same way, at most every couple of seconds.
- **Not by color alone:** the compass badge uses words and a ✓; the ring and hero label use shape and text; planets have names and icons.
- **Touch targets** 44px or larger, with controls near the bottom edge for thumbs. One hand can hold the phone and tap.
- **Keyboard** on desktop: arrow keys turn and tilt, + and − zoom, Enter opens the card for what's in the ring, Escape closes sheets, and Tab moves through buttons and the list. Focus is always visible.
- **200% zoom and large text:** labels and sheets grow, and the canvas fills the space left.
- **Reduced motion:** the sky still follows the phone, since that's the visitor's own movement. The Find arrow doesn't pulse, the ring's "There it is!" glow appears without animating, sheets appear without sliding, and stars don't twinkle.
- **Hobbyist words:** fists and compass words, not degrees, unless Advanced is on.
- **Dark-adapted eyes:** the screen is dim by design, and Starling's red light switch sits in the compass sheet (the footer is hidden), turning the whole view red through theme tokens.



## References

- **Sky Lens by Orbital Radar (orbitalradar.com/skylens), captured 2026-11-26:** the closest match, running in a phone browser with no app. Worth borrowing:
  - a guide card that says "turn left 38°, tilt up 12°" until the thing is centered
  - a sensor-quality badge
  - it still works without camera or sensors
  - it says plainly that location stays on the device

  What to avoid: neon rings, ALL CAPS, glassy boxes and too many features on one screen.
- **Sky Guide, Star Walk 2 and Night Sky (App Store pages), captured 2026-11-26:** all lead with the hold-it-up moment, big soft constellation art and very little on screen. Star Walk 2's latest update added "calibration guidance to help you line things up", so the leading apps had to work on compass trouble too. Their in-app screens can't be captured. The user may send phone screenshots of the permission screen, pointing at a planet, and any compass-trouble message.
- **Stellarium (the user's favorite):** its phone app has a sensor button that turns the dome into a follow-my-phone view. That's the model for option B.
- **Star dome spec (`2026-11-26-chart-tool-design.md`):** the drawing, card, colors and ground this tool reuses.
- **Photo star finder spec and mockup (`2026-11-26-photo-tool-design.md`, `mockups/tool-photo.html`):** shared line and label look, and the grouped list pattern.



## Decided with the user

- **Purpose:** the wow moment of realizing that bright dot is Jupiter (2026-11-26).
- **Drawn sky, no camera** (the user took Claude's pick, 2026-11-26).
- **The calls Claude proposed, approved with "Yes" (2026-11-26):**
  - a friendly Start step before the iPhone prompt
  - drag mode when motion is refused
  - the compass badge, help and "Line it up"
  - a draggable sky plus a "made for your phone" note on desktops
- **Built on the Star dome's canvas drawing**, with only the view coming from the phone (2026-11-26).
- **Its own page or a button in the Star dome:** after mockup round 1 (which the user liked), the user picked **the mix "for now perhaps"** (2026-11-30): Phone sky view lives in the Star dome, and the tile opens the dome with **Following** on. While following, the dome hides its extra buttons and shows only Find, the "In view now" list and the compass badge, plus a teal "Following" pill at the top right. Tapping the pill turns following off: the full dome returns at the same spot, and the pill reads "Follow" (screen readers hear "Follow my phone"). Confirmed on 2026-12-03 ("Keep the mix and write the build plan"). Mockup: `mockups/tool-phone.html` section 9.
- **No "Now" under the time** in the dome's time pill (the user, 2026-11-30: redundant).



## Proposed by Claude (the user can change these)

- Kept separate from Photo star finder, sharing parts (the Photo star finder session's recommendation).
- Hero ranking: Moon, planets, stars brighter than 1.5, then the centered constellation. One hero at a time.
- About a 60° field of view, with pinch zoom.
- Stars to about magnitude 5.5.
- Find shows an arrow plus plain words, and "There it is!" when centered.
- Daytime works, with a calm Sun label.
- A QR code on desktops, made once as an SVG.
- The World Magnetic Model for magnetic north, only where the browser needs it.
- Screen Wake Lock while open.
- The red light switch in the compass sheet.



## Mockups (after approval)

Standalone HTML in `mockups/tool-phone.html`, in Starling's palette and fonts, phone-sized frames side by side, with a working draggable sky built from the real catalog where it helps. Frames:

1. Start screen (location set, and location not set)
2. Pointing at Jupiter: the hero label
3. Pointing at a constellation with no planet in view
4. Find: the arrow and guide words, then "There it is!"
5. Compass shaky: the badge and the help sheet with "Line it up"
6. "In view now" list
7. The card (the Star dome's card)
8. Motion refused: drag mode with the note
9. Desktop: the draggable sky with the "made for your phone" note and QR code
10. Daytime
11. Red light
12. **Option A vs. option B** side by side: the phone page vs. the Star dome with "Follow my phone" on



## Open questions

- **A or B:** its own page or a button in the Star dome. Decided from the mockups.
- **Screenshots from the user's phone** of a sky app's permission screen, pointing mode and compass message, if they have one installed.
- **Real-device checks during the build:** whether iPhone's and Android's compass readings already correct for magnetic north, the exact iPhone Settings steps for turning motion access back on, `webkitCompassAccuracy`, and Firefox for Android.
- **Test phones (the user, 2026-11-26):** a Samsung Galaxy, "potentially others". So Android is tested first, in both Chrome and Samsung Internet (Samsung's own browser). The iPhone path (the Start tap and system prompt, `webkitCompassHeading`, the Settings steps) can't be tested on the Galaxy. It's built from Apple's documented behavior and needs one evening on a borrowed iPhone before the tool is marked ready. The iOS Simulator has no compass, so it can't stand in.
- **How a test build reaches the phone:** a hidden page on the live site, or a dev-only HTTPS package for testing over Wi-Fi. Decided in the build plan.



## Settled after the builder check (Claude's calls, the user can change these)

- **Build order:** this tool is built after the Star dome's shared core (positions, view, projection, draw list, canvas painter, ground, card). This tool's build adds only the phone layer: the start step, sensors, phone angles to view, smoothing, compass badge and help, Line it up, Find, the hero label, the desktop note and the "In view now" list (or, in option B, whichever of these the dome doesn't already have). This session only plans and makes mockups; nothing goes into `src/`.
- **Mockups follow the dome's current mockup look** (snowfield ground picked; the rest still in review). If the dome's look changes, the phone mockups follow it.
- **The hero comes from the ring**, not the whole screen (see "The screen").
- **"Offline" means nothing is sent after loading.** The page needs a signal to open, like the rest of Starling. Making Starling open with no signal at all (a service worker) would be site-wide work for later, not part of this tool.



## Left to the builder

The orientation math (turning the phone's three angles into a view direction and roll for portrait and landscape), the smoothing filter, the shake detection threshold, how often positions are recomputed, the exact field of view, and file names, following the Star dome's split into `src/sky/dome/` and `src/components/dome/`.
