# Sky colors tool design

Date: 2026-11-26. Status: approved by the user on 2026-11-26.

Started as the **Sunset forecast** tile (the user's wildcard idea). On 2026-11-26 the user merged the **Moonbow chances** tile into it and added sun dogs, then moon halos, so one tool now covers five kinds of light show. The user named it **Sky colors**.



## Why

A light, fun tool, in the user's words "just something fun to go see". Stargazers are usually outside around dusk and love a good sunset, and photographers chase colorful skies. The page answers "is anything pretty coming up in the sky?" and explains how each light show forms, so it is both a nudge to step outside and a small lesson.



## Who it's for

- Stargazers and casual sky lovers who would step outside for something pretty.
- Photographers who want to know when sunrise or sunset might be worth the trip.
- Curious visitors who want to learn why sunsets turn red or how rainbows form.



## Goals

- **Five shows, one place:**
  - sunrise and sunset color
  - rainbows
  - moonbows
  - sun dogs and halos
  - moon halos
- **The next 3 days** for the visitor's saved place.
- **For each show:** a rough, honest chance in plain words, the time to look, which way to face, and a short reason.
- **A "why it happens" section** that explains every show, always visible.
- **Accessible first:** readable at a glance on a phone outside.



## Non-goals

- No percentage or 0–100 score.
- No map of the whole country.
- No alerts or notifications, because those need a back-end.
- No sky band. That stays on Home and Tonight only.
- Not more than 3 days ahead.
- No forecasts for waterfall moonbows. Famous waterfalls appear only as general info.



## Anti-goals

These would make the tool a failure even if it technically works.

- **Overpromising.** Words like "will be" or "expected". Cloud forecasts are rough; the best-known sunset forecasters are right roughly half the time in the one independent test found.
- **An empty, gloomy page.** Rows of "not likely" for rare shows.
- **A dense data grid** like Clear Outside's, or a hard-to-read weather-model map like SunsetWx's.
- **Generic glass cards or a template look.**



## Approaches

1. **Only the visitor's spot.** Reuses the forecast Tonight already downloads. Simplest, but it can't tell whether low cloud blocks the Sun at the horizon or whether showers sit on the opposite side, so answers would be noticeably rougher.
2. **The visitor's spot plus a few spots out along the right directions (picked by the user).** One extra Open-Meteo request checks spots toward where the Sun rises and sets (to find the clear gap) and a ring of nearby spots (to find showers opposite the Sun or Moon). This is the same idea Sunsethue and Skyfire use, and it still runs in the browser, so it fits GitHub Pages.
3. **A Cloudflare Worker that works out forecasts ahead of time.** Only worth it for a country-wide map, so it was not chosen.



## Decided with the user

- **Merged tool:** sunrise and sunset color, rainbows, moonbows, sun dogs and halos, and moon halos (added by the user after the builder check), plus general info on what causes them.
- **Sunrise included**, not only sunset.
- **Organized by time:** one list, day by day, in the order things happen. It is not organized by show.
- **Name:** Sky colors.
- **Approach 2:** check extra spots toward the Sun and around the visitor.



## Proposed by Claude (the user can change these)

### Page content, top to bottom

1. **Title and one friendly line.**
   - Fraunces "Sky colors", then the place name and the next 3 days, like Tonight's date-and-place line.
   - Intro line, for example: "Colorful sunsets, rainbows, moonbows and halos: here's when to look!"
2. **Highlight card.** The single best thing coming up in the next 3 days, with its time, which way to face and a one-line reason.
   - Example: "Tonight's sunset could be lovely! 4:48pm · look west-southwest · High wispy clouds and a clear gap to the west."
   - When nothing stands out: "Nothing special in the next 3 days. The sunset is at 4:48pm, and every one is a little different!" A gentle, warm line, never a gloomy one.
   - This card is the page's one touch of flair: a small flat scene (hills, the Sun low, a few clouds) in Starling's palette. The scene is decorative and its words say everything.
3. **Day by day list:** Today, Tomorrow, then the weekday name. Each day is one rounded card, and each show inside it is one row:
   - an illustrated icon in a soft rounded well. Every show has its own shape (half Sun on the horizon, rainbow arc, crescent with a pale arc, Sun with two side dots, Moon inside a ring), so nothing relies on color.
   - the show's name and time window
   - the chance, in words
   - which way to face, in compass words ("face east")
   - a short reason ("Showers nearby and the Sun low behind you")
4. **Honesty line** under the list:
   - "These are rough guesses from weather forecasts. Clouds are hard to predict, so treat this as a nudge, not a promise."
   - Plus the time the forecast was downloaded.
5. **Why it happens:** four always-visible cards (moon halos share the halos card), never an accordion or dropdown, because the user's info-page rule is that everything stays visible. Each card has a small flat diagram and 2–4 short sentences:
   - **Sunrise and sunset colors:** the low Sun lights mid and high clouds from underneath through a clear gap at the horizon. Long sunlight paths scatter away blue light, and too much haze or humidity mutes the reds.
   - **Rainbows:** stand with the Sun behind you and rain in front. The bow is a circle about 42° around the point opposite the Sun, so it only shows when the Sun is lower than 42°: mornings and late afternoons.
   - **Moonbows:** the same as a rainbow, but by the light of a bright, nearly full Moon on a dark night. They usually look white to the eye; long-exposure photos show the colors.
   - **Sun dogs and halos:** thin, high ice-crystal clouds bend sunlight into bright spots about 22° on each side of the Sun (sun dogs) or a full ring (a halo). Sun dogs are best when the Sun is low. The same ring forms around a bright Moon: a moon halo, often seen on winter nights.
6. **Famous moonbow waterfalls.** A small box, as a rare treat or travel idea, with no forecasts:
   - **Cumberland Falls, Kentucky:** the nights around each full Moon, all year.
   - **Yosemite Falls, California:** spring snowmelt, about April to June.
   - **Victoria Falls, Zambia/Zimbabwe:** the nights around full Moon, best about March to July.
   - Each links to an official or well-known page.
   - No dates are hard-coded, because seasons and dates change.
7. **Credit:** "Weather data by Open-Meteo.com" as a link, required by its license.

### Which shows appear

- **Sunrise and sunset:** always shown, every day, because they happen every day. Only the color level changes.
- **Rainbows, moonbows, sun dogs and moon halos:** listed only when the chance is at least "Maybe". Rare shows never fill the page with "not likely" rows.

### Chance levels (words, never numbers)

| Show | Levels |
|------|--------|
| Sunrise and sunset color | Not much color · Some color · Could be lovely |
| Rainbows, sun dogs and halos, moon halos | Maybe · Good chance |
| Moonbows | Maybe (rare). Capped at "Maybe" because they are so faint and rarely forecast; Claude's call |

Each level also gets a small shape marker (for example one, two or three small dots), so the level is never shown by color alone.

### Rules for each show (starting rules; the builder tunes them)

These come from how Sunsethue, Skyfire and SunsetWx describe their methods and from basic optics. They are deliberately simple and easy to explain in the row's reason.

**Sunrise and sunset color**, using the forecast hour closest to sunrise or sunset:
- *Canvas overhead:* the larger of mid and high cloud cover at the visitor's spot. Mid and high clouds are what light up.
- *Blocking overhead:* low cloud at the visitor's spot.
- *Gap at the horizon:* low cloud at the spots toward the Sun (see Data).
- **Could be lovely:**
  - canvas between about 25% and 75%
  - blocking overhead under 40%
  - gap clear: low cloud toward the Sun averages under 30%
  - no rain at that hour
- **Not much color**, if any of these hold:
  - canvas under 15% ("Clear skies: a soft glow, but few clouds to catch the color")
  - blocking overhead over 70%
  - the gap is blocked: low cloud toward the Sun averages over 60%
  - rain is likely at that hour
- **Some color:** everything else.
- *Haze:* very high humidity (over 90%) or heavy haze (aerosol optical depth over about 0.5) lowers the level by one. The reason then says so ("Hazy: the Sun may glow orange-red, but cloud colors will be muted").
- *Color window:* sunset from about 10 minutes before to 20 minutes after; sunrise from about 20 minutes before to 10 minutes after.

**Rainbows**, checked each daytime hour:
- The Sun is above the horizon and below 42°.
- The Sun reaches the visitor:
  - total cloud at the visitor's spot under about 80%
  - low cloud toward the Sun not overcast
  - where available, direct sunlight above zero (see Data)
- Showers on the opposite side, at a ring spot within about 45° of the point opposite the Sun:
  - shower rain above zero, or a rain chance of 40% or more
  - not snow (temperature above freezing)
- **Maybe:** all three are met.
- **Good chance:** also showers at two or more opposite-side spots, or showers at the visitor's spot with at least 30% of the sky clear.
- The row shows the hour window and "face" plus the compass direction opposite the Sun.

**Moonbows**, checked each dark hour:
- The Moon is at least 85% lit (roughly within 2–3 nights of full).
- The Moon is above the horizon and below 42°.
- The Sun is more than 12° below the horizon.
- The Moon's side is clear and showers are on the opposite side, using the same tests as rainbows.
- **Maybe:** all met. The row adds "Usually looks white to the eye".

**Sun dogs and halos**, checked each daytime hour:
- The Sun is above the horizon and below about 40°.
- High cloud at the visitor's spot between 20% and 85%.
- Low and mid cloud each under 50%, so the high cloud can be seen.
- **Maybe:** all met.
- **Good chance:**
  - high cloud between 35% and 75%
  - low plus mid cloud under 30%
  - the Sun between 5° and 30°
- The row says "Look beside the Sun, about two hand-spans to each side" (22° is about two outstretched hands). Starling uses fists and hand-spans instead of degrees.
- *Caveat:* weather models don't say whether high cloud is thin cirrus (good) or thick (bad), so this is especially rough. The "Why it happens" card says so.

**Moon halos**, checked each dark hour:
- The Moon is above the horizon and at least about 40% lit (a fainter Moon rarely makes a visible ring).
- The Sun is more than 12° below the horizon.
- High cloud, low and mid cloud: the same tests as sun dogs and halos.
- **Maybe:** all met. **Good chance:** the same stricter cloud tests as sun dogs, and the Moon at least 70% lit.
- No Moon-height limit, because the 22° ring forms at any height.
- The row says "Look for a big ring around the Moon, about two hand-spans out".
- The same caveat about thin and thick high cloud applies.

**Highlight pick:**
1. The earliest "Could be lovely" or "Good chance" in the next 3 days.
2. Otherwise the earliest "Maybe" moonbow, then the earliest "Maybe" of any other show.
3. Otherwise the nothing-special line.

### Data

**Sun and Moon positions:** astronomy-engine, already used by Starling. It gives sunrise and sunset times and directions (azimuth), the Sun's and Moon's height each hour, the Moon's percent lit, and twilight. MIT license, computed in the browser.

**The visitor's spot:** reuse Tonight's Open-Meteo forecast (`src/sky/weather.js` via `useForecast.js`, 8 days hourly, cached per place). It already has cloud cover total, low, mid and high, humidity, visibility, temperature and rain chance. It needs these added:
- `showers`: rain from passing shower clouds, the best rainbow signal
- `weather_code`
- possibly `direct_radiation`

Adding them to the shared request is a small change to Tonight's file. Doing that, or making a separate request for the visitor's spot, is left to the builder.

**The extra spots:** one new Open-Meteo request. Open-Meteo accepts comma-separated lists of latitudes and longitudes and returns one result per spot.
- A ring of 8 spots about 30 km away (N, NE, E, SE, S, SW, W, NW), for showers opposite the Sun or Moon at any hour.
- 2 spots toward today's sunset direction, about 120 and 250 km away.
- 2 spots toward today's sunrise direction, about 120 and 250 km away. Sunrise and sunset directions shift less than a degree a day, so today's directions serve all 3 days.
- Each spot's fields: cloud cover low, mid, high and total, `showers`, rain chance and temperature. The nearest ring spot also helps the gap check.
- 3 days, the place's time zone, cached per place like `useForecast`.

**Haze:** reuse `useAir` (`aerosol_optical_depth`, Open-Meteo air-quality API) at the visitor's spot.

**Licenses and limits:**
- Open-Meteo data is CC BY 4.0. A visible "Weather data by Open-Meteo.com" link is required on the page.
- The free tier is for non-commercial use (Starling has no ads or subscriptions). The limits are under 10,000 calls a day, 5,000 an hour and 600 a minute per IP address.
- A request with many spots or more than 10 fields counts as several calls. With 12 spots one visit may count as about 12–24 calls, still far under the limit for one visitor, because calls come from each visitor's own browser.
- The air-quality forecast is about 45 km and 3-hourly globally, finer in Europe.

**Loading and failure:**
- While loading, sunrise and sunset times show right away, because they are local math, with "Checking the clouds…".
- If the weather fails, times still show, with "Couldn't load the weather, so no color guesses right now" and a Try again button, the one yellow button.
- If only the extra spots fail, the tool falls back to approach 1 for that visit. The reasons then leave out the horizon gap and opposite-side showers, and the honesty line says "using your spot only".

**Edge cases:**
- No place set: the same location prompt as Tonight.
- Polar day or night with no sunrise or sunset: say so plainly ("The Sun doesn't set here today").
- Times are in the place's time zone, 12-hour in the US like the rest of Starling.

### Look

- **Starling's softened palette and fonts:** Nunito body, soft Fraunces headings.
- **Solid rounded Finch-style cards:** about 26–30px radius, separated by fill only, with no borders, shadows or glass.
- **Day cards** follow Tonight's contained, boxed style. Rows sit inside one rounded container, like Finch's grouped lists.
- **Colors for the shows:**
  - sunset warmth in Starling's bronze and beak yellow
  - rainbows hinted with Starling's own hues, not a bright full-spectrum stripe
  - moonbows in moon cream
- **No sky band**, as with every page except Home and Tonight. The highlight card's small scene is the only illustration besides the icons and the "why" diagrams.
- **The Tools tile scene:** a low Sun over the hills with a few lit clouds and a faint arc. It is designed with the build.
- Layout and look get worked out in mockups after this plan is approved: `mockups/tool-sunset.html`. References are below.

### Advanced mode

In Advanced mode (Tonight's existing setting), each row adds a small line of the numbers behind the guess. For example: "High 45% · Mid 20% · Low overhead 10% · Low toward the Sun 15%". Hobbyist mode shows only words. Claude's call: the rules return their inputs alongside the level and reason, so this costs little.

### Days and times (Claude's calls)

- "Next 3 days" means today plus the next two calendar days, in the place's time zone.
- Shows that have already ended today are dropped (this morning's sunrise disappears once its color window is over), so the list always starts with what's next.
- Dark-hour shows after midnight (a 2am moonbow) belong to the night they start in, like Tonight's nights: listed under Thursday as "Thursday night, 2am".
- When consecutive hours qualify, a show's hours merge into one row with a time window ("2–4pm"); the row's level is the best hour's.
- The extra-spots request asks for 4 days so the third night's after-midnight hours are covered.

### Accessibility

Checked against Starling's accessibility-first rules:
- **Text for every visual:**
  - every level is real text
  - level markers and icons are decorative extras, never the only signal
  - diagrams and the highlight scene are `aria-hidden` with the meaning in the text next to them
- **Structure:**
  - days are headings
  - each day's shows are a list
  - each row reads as one sentence to screen readers, for example "Sunset, 4:48pm, could be lovely, face west-southwest. High wispy clouds and a clear gap to the west."
- **Taps, zoom and contrast:**
  - touch targets are at least 44px
  - the page works at 200% zoom and on a 320px-wide phone
  - text contrast is at least 4.5:1
- **Plain words:** compass words and hand-spans, no degrees in Hobbyist mode.
- **Reduced motion:** any motion (rise-in like other pages) stops.
- **Red light:** works through theme tokens.
- **Loading and failure** messages are announced politely (`aria-live="polite"`).



## References

Captured 2026-11-26 with headless Chrome. Screenshots are in the session scratchpad; the useful ones go on the mockup sheet.

**Methods**
- **Sunsethue** (sunsethue.com): the clearest public method. It casts rays toward the sunrise or sunset direction, adds up each cloud's reflection potential, and checks whether the Sun reaches the clouds. It shows a 0–100 score with Poor / Fair / Good / Great bands, plus an uncertainty icon.
  - Worth borrowing: its **guide page** explains each level with example photos and says plainly that most sunsets score low and small cloud errors swing the score. Its tone is a model for the honesty line and the "why" section.
  - Not borrowed: the % score, light-bordered boxes, a pink-heavy look.
- **Skyfire** (The Photographer's Ephemeris; patent US10459119): clouds by layer, the sky split into sun-facing, overhead and away-from-Sun zones, about 10 miles searched, cloud positions treated as accurate only to about ±20 miles. Shows a % map. iOS only now.

**Layouts**
- **SunsetWx** (sunsetwx.com): rainbow-colored weather-model maps of the whole US, hard to read. The capture showed maps weeks out of date. An example of what not to do.
- **Clear Outside** (clearoutside.com): an hourly grid of low, mid and high cloud with Good/OK/Bad colors. Thorough, but a dense wall of numbers and red/green coding. Advanced mode's numbers take the idea of naming the layers, not the grid.
- **Apple Weather** (from the user's earlier screenshots): a one-sentence plain summary above the list, special moments slotted into the timeline, big value plus one plain line. The highlight card and day rows follow this.
- **Finch:** grouped rows in one rounded container with icon wells. Used for the day cards.

**Rainbows, moonbows, sun dogs and moon halos**
- **RainbowChase** (University of Hawaiʻi, iOS/Android): the only rainbow forecast app found, map-based and Hawaiʻi-focused.
- No public moonbow or sun-dog forecasts were found, so Starling's would be new. That is one more reason the wording stays modest.
- Moonbow waterfalls: Cumberland Falls (Kentucky State Parks), Yosemite (NPS and the Yosemite Moonbow site), Victoria Falls.

**Accuracy context**
- The only independent test found: Skyfire and SunsetWx each about 50% right over 10 sunsets (jmpeltier.com, 2017).
- Japan Meteorological Corporation: 73% right at Expo 2025 for "will the sunset be visible", not color.



## Changes outside this tool (for whoever builds it)

- **Tools page:** in `src/components/tools/toolList.js`, the `sunset` and `moonbow` tiles become one tile:
  - id `sky-colors`, route `/tools/sky-colors`
  - title "Sky colors"
  - line, for example, "Sunsets, rainbows, moonbows and halos: here's when to look!"
  - "Catch something special" then has 3 tools, and the Tools page has 15.
- **Tools page spec:** the tool table in `2026-11-26-tools-page-design.md` needs the same update.
- **Tonight's weather request** (`src/sky/weather.js`) may gain `showers` and `weather_code` (see Data).



## Order of work

1. The user approves this plan.
2. Mockups in `mockups/tool-sunset.html` settle the layout and look; the user reacts and they get iterated.
3. Only then is the build planned: forecast rules and data first, then the page. Nothing goes into `src/` before that.



## Later ideas (not in the first version)

- A "rain just cleared" bonus for sunsets: colors are often vivid right after a storm passes. Left out for now because it needs the hours before sunset and makes the rules harder to explain. Claude's call.



## Open questions

None left. Moon halos were added by the user on 2026-11-26.



## Left to the builder

- Tuning the thresholds above against a few real days.
- Exact spot distances.
- Whether the extra fields ride on Tonight's request.
- Exact wording of reasons (the user edits copy).
- Icon and diagram drawing.
- The tile scene.
- File layout under `src/`.



## Mockup decisions

Round 1 (`mockups/tool-sunset-round1.html`), reviewed by the user on 2026-12-01: "a fantastic start". The user picked:
- the picture beside the words in the highlight card
- word chips for the chance levels
- the list of days with side notes

The user said the layout should stay unchanged.

Round 2 (`mockups/tool-sunset.html`) answers the user's requests to make it look extra fun and pretty:
- **Icons:**
  - Sunrise and sunset use Tonight's icons.
  - The rainbow icon has true rainbow colors (softened red, orange, yellow, green, blue and violet) and two little clouds.
  - The sun dog and moon halo icons are drawn from the real look: a faint ring with a reddish inner edge, and sun dogs as bright spots, red on the side toward the Sun and white on the outside, with short tails.
- **Pictures:** built from Starling's own pieces: the bump clouds from `cloudShapes.js`, the pines and hills from `Ground.jsx`, and flat sky bands. Sunset clouds glow underneath with a rose or gold rim.
- **Motion,** in the site's existing style:
  - twinkling stars
  - slow cloud drift
  - a breathing Sun and Moon glow
  - falling rain drops
  - cards rising in on scroll
  - all of it stops for Pause animations and reduced motion
- **The user's idea: shimmering rainbows.** Options tried:
  - a faint rainbow arc behind the title with a slow light sweep
  - an iridescent sheen across the best chips ("Could be lovely", "Good chance")
  - both together
  - The arc in the Rainbows card shimmers too.

Round 3, after the user's reactions on 2026-12-01:
- **No shimmer anywhere.** The user doesn't like it.
- **A big corner rainbow instead.** It is turned about 45° to the right, scaled up, and fades out at both ends, so it forms in the top-right corner behind the header. Its effects come from real rainbows:
  - it draws itself in, band by band, when the page opens
  - a soft glow that breathes slowly
  - a faint second rainbow outside it, with its colors reversed
  - a slightly brighter sky just inside the bow
- **Icons:**
  - The rainbow icon goes back to round 1's chunky shape, with similar colors merged into four bands.
  - The moonbow icon is the same rainbow, paler and more see-through, with a crescent Moon.
  - No extra stars in the moonbow and moon halo icons.
- **Skies** use Tonight's recipe, a smooth three-color gradient (top, middle, low), instead of stacked stripes. The sun dog sky keeps just two soft wisps.
- **The four "Why it happens" pictures** keep their full shape at every width, so phones no longer crop them.

Round 4, after the user's reactions on 2026-12-01:
- **The Rainbows and Moonbows pictures are "perfect".** The fixes:
  - solid rain clouds
  - people standing on the snow
  - a visible person in the moonbow picture
- **The moon halo icon** has no star.
- **Choices still open, tried as options:**
  - Sunset clouds, four styles:
    - A: lit bumps
    - B: solid colors
    - C: sunny side
    - D: streaks
  - Mini rainbows, six styles:
    - E: four thick bands with cloud feet, from the user's reference picture
    - F: E without the clouds
    - A–D: other band counts and gaps
  - Corner rainbow, four versions. All are crisp with a glow and keep the draw-in, which the user loves:
    - A: clear
    - B: living light that slowly brightens and dims
    - C: in the rain
    - D: fine details (extra pastel bands and a darker band between the two bows)
- **Fixed:** the cut-off cloud top, and the corner glow that was cut off at its edge.

Round 5, the user's picks on 2026-12-01:
- **Sunset clouds:** C "Sunny side". A purple cloud with a curved glow on the side facing the Sun and a thin lit edge underneath. The shadow shape is widened and rounded so no slivers show between the bumps.
- **Mini rainbows:** F. Four thick bands with no gaps (coral, yellow, green, sky blue) and no clouds. The moonbow icon is the same rainbow, paler and more see-through, with a crescent Moon.
- **Chips** sit level with the middle of their icon on wide screens. On phones they go under the name and time.
- **Corner rainbow** (still being iterated):
  - thicker bands
  - its glow draws in with the bands, then breathes
  - The faint second rainbow was removed, because it read as a cut-off glow.
  - The real cut-off was the fade mask's default area, which was too small once the bow was turned. It now covers the whole bow.

Round 6, after the user's notes on 2026-12-01:
- **Sunset pictures** look like a real sunset now, not twilight:
  - a warm sky blending violet, magenta, rose and orange
  - a pale gold Sun with a stronger glow
  - pinkish snow
  - no stars
- **No lonely words on a line:** headings balance their lines, and paragraphs avoid ending on a single word (CSS `text-wrap: balance` and `pretty`).
- **Moonbow icon:** the thin seams between bands are gone (the bands overlap slightly), and the Moon no longer touches the arc.
- **Options for the user to pick:**
  - Telling days apart:
    - A: a lifted Today card
    - B: date tiles, with Today's in yellow
    - C: both
  - Best-chance chips:
    - A: a sparkle plus a soft glow
    - B: sunset colors
    - C: corner twinkles

Round 7, the user's picks on 2026-12-01:
- **Telling days apart:** the lifted Today card (a lighter card and a cream heading).
- **Best-chance chips:** plain yellow, with no glow, sparkles or extras. Soft gradients are offered to compare: gold to peach, gold-peach-pink, and soft gold.
- **The user said everything else is perfect.**

The corner rainbow is the only thing still being iterated. These switches can be combined:
- **How it appears:** smooth (as before), rounded tips, or "glitter sand", where tiny grains in the band colors sparkle in along the bow and settle as it draws.
- **Double rainbow:** a faint, partly hidden second bow just outside the main one, a faint rainbow rising from the page's bottom-left corner that draws in when scrolled to, or both.
- **When you scroll:** it stays put, drifts down slowly and fades, or swings down like the Sun lowering, then fades.
- **Fine pastel bands** inside the bow, on or off.

Round 8, the user's picks on 2026-12-01:
- **Best-chance chips:** a gold, peach and pink gradient, with no glow or extras.
- **Corner rainbow:**
  - It draws in with rounded tips.
  - It swings down and fades as you scroll, like the Sun lowering. It stays still with reduced motion or Pause animations.
  - No pastel bands.
  - Rejected: glitter sand, the drift-and-fade scroll, the old faint double bow, and the bottom-left bow.
- **The user's idea for the second rainbow:** a plain copy of the main rainbow, with no draw-in. It fades in after the main one, sits lower and further left, and is more see-through, as if it's hiding there. Options:
  - A: close by
  - B: further down, half tucked behind the highlight card
  - C: further down and a bit smaller

**Final, 2026-12-01:** no second rainbow. The user approved the mockup (`mockups/tool-sunset.html`) as done; the round files `tool-sunset-round1.html`–`round7.html` keep the versions that were tried.

**Built, 2026-12-01:** at `/tools/sky-colors`, following `docs/superpowers/plans/2026-12-01-sky-colors-tool.md`. Known limits left for later:
- In a tab left open overnight, the saved forecast isn't refreshed.
- After midnight, one card can call two different nights "Tonight".
- Polar notes on later days still say "today".
- Near midnight-sun latitudes, a "best from" window that crosses noon or midnight drops its am/pm, and a sunset just after midnight is listed under Tomorrow.
