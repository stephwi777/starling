# Calendar additions: design

Status: approved in conversation 2026-12-07, waiting for the user's OK on this write-up. Mockup: `mockups/calendar-more.html` + `.jsx` (real styles, icons and Kansas City events).



## Why

Starling's Calendar promises "never miss something special this year". The user wants it **thorough**, close to the full lists astronomy pages and social media posts show, **without becoming busy**. Two things prompted this round: events people talked about that we split up or didn't have (the late-November Moon, Jupiter, Mars and Regulus meetup; dark-sky weeks; earthshine; famous sights like the Christmas Tree Cluster), and a wrong meteor rate on Tonight (about 41–49 Geminids an hour a week early, when the real figure is about 8).



## Goals

- Add every saved idea the user approved, each with an icon.
- Make meteor rates right for every shower, and show them night by night.
- Keep the month grid and the Choose events menu calm, and never hide something without a hint.

## Non-goals

- Weather on the Calendar (Tonight already does it).
- Dwarf planet events, Mercury half-lit, aurora outlooks, the Moon's distance from the Sun. Don't mention these anywhere.
- A "Moon and planets together" event. The user decided the separate rows are telling enough.
- Every planet's closest approach as its own kind. For the outer planets it falls on the "At its best" night, so the distance goes into that card instead. Mars keeps its own entry.
- Back-end features (subscribe feed, notifications).

## Anti-goals

- A grid crowded with low-interest chips because a new kind defaults to on.
- Two different ways of hiding things that leave people asking "is it off, or tucked away?"
- Numbers that look precise but aren't (meteor rates, asteroid brightness). Say when something is uncertain.
- Color as the only cue (shading always has the numbers or words beside it).



## Approaches considered for "thorough but calm"

- **A. Checklist as today.** New kinds people talk about start on, niche ones start off. Simple, one control, but kinds that start off are easy to never discover.
- **B. Highlights in the grid, the rest behind the day.** Calm grid, but adds a second kind of hiding on top of the checklist, which is exactly the ambiguity the user worried about.
- **C. Checklist plus a hint (picked).** A, plus each month in "All events by month" ends with a count of what the checklist hides and a way to see it in place. Nothing is ever missing without a hint, and there is still only one control.

The user picked C.



## What gets built

### 1. Meteor rates (all showers)

- Replace the single fade in `src/sky/meteors.js` (`10^(-0.08·days)` for every shower) with each shower's own activity shape, in solar longitude: `ZHR = ZHRmax · (main · 10^(-B·|Δλ|) + background · 10^(-Bb·|Δλ|))`, with separate rise and fall slopes where measured.
- Source: Jenniskens 1994, "Meteor stream activity I" (A&A 287, 990), as tabled in the Dutch Meteor Society datalist. Measured shapes exist for 10 of our 13 showers: Quadrantids (listed as Bootids), Eta Aquariids, Southern Delta Aquariids, Alpha Capricornids (listed as Capricornids), Perseids, Orionids, both Taurids, Geminids, Ursids. Peak ZHRs stay as in our catalog (IMO's current values); only the shape's proportions come from Jenniskens.
- Lyrids, Leonids and Draconids are "under revision" in that table: find their shapes from IMO or NASA's Meteoroid Environment Office. Showers that sometimes burst (Draconids, Leonids) get a card line saying rates vary a lot from year to year.
- New minor showers have no measured shape: give each a gentle symmetric shape fitted to its active dates (falls to about 1/10 of its peak at the ends of its active period, builder's call).
- Rate shown = ZHR at that moment × sin(radiant altitude), as now. Wording always says it's for a dark place: Tonight "About 8 an hour at 2am from a dark place" (mockup section 1, approved).

### 2. Night by night on shower cards

- Each shower's card lists every active night with its rate at that night's best dark hour: small bars with the number above each (mockup 2A, approved). Use a real list (`ul`/`li` with the day and "about N an hour" in text) so screen readers read each night. Rates under 1 read "under 1".
- Heading "Meteors an hour, night by night"; line under it "From a dark place at the best hour. Towns and moonlight cut this a lot."

### 3. Shading by strength on the grid

- When a shower card is open, the active range shading (today one flat tint from `shadedRange`) varies per night with that night's rate: stronger teal on better nights (approved).
- When a New Moon card is open, the dark nights around it are shaded by darkness: the more dark, moonless hours a night has, the **darker** the day looks (mockup option B, approved). Range = the unbroken run of nights around the New Moon with at least about 3 dark, moonless hours (builder's call on the exact cutoff). Use the moonless-window logic Tonight already has (`darkPanel.js` `moonlessWindows`). Check that the darkest days still stand out enough from the normal background; the card's text and the visually hidden range sentence carry the meaning for screen readers.
- This replaces a separate "Dark, moonless nights" kind (none is added).

### 4. Choose events

- Each group lists its kinds that start on, then a closed "Other" sub-list (with a count and chevron) holding the kinds that start off: the ones most people care less about (mockup 3B, approved). The group's own checkbox and n/total count still cover all of its kinds.
- New groups: **Asteroids** (color deeper blue `#5b86f5`) and **Stars and star clusters** (purple, the existing `--bow-violet` `#b39cec`). Both need red-light-mode equivalents in `theme.css`, and must keep tags, chips and checkboxes readable like the other groups.
- Final kinds (new ones marked +):

| Group | Start on | Other (start off) |
|---|---|---|
| Moon | Full Moon, New Moon, Supermoon, Blue Moon, Moon covers a planet, Moon covers a bright star (switched on, more stars), + Earthshine | Moon near a bright star, First and last quarter, Micromoon, Black Moon, Closest and farthest, Crossing the Sun's path |
| Eclipses and transits | Solar eclipses, Lunar eclipses, Mercury and Venus transits | — |
| Planets | At their best, Venus at its brightest, Mars closest to Earth, + Highest after sunset or before dawn, Close pairs of planets, Moon near a planet, Planets near bright stars, Planet parades | + Pairs with Uranus or Neptune, Turning points, Behind or in front of the Sun, Closest and farthest from the Sun |
| Meteor showers | Major showers, Minor showers | + Faint showers |
| Sun and seasons | Equinoxes and solstices, Milky Way season | Earth closest and farthest |
| Comets | Eyes and binoculars | Telescope comets |
| + Asteroids | + Brightest asteroids at their best, + Asteroid flybys | — |
| + Stars and star clusters | + Famous sights well placed | + Algol at its dimmest |

- `calendarStorage`'s `known` list already gives new kinds their defaults for returning visitors. "Moon covers a bright star" changing to on should also reach returning visitors who never touched it (builder's call how; a one-time migration is fine).

### 5. Hint for hidden events

- Each month in "All events by month" ends with "N more this month in kinds you've turned off." and a "Show them" button (mockup 5, approved). Showing lists them right there, dimmed, without changing the checklist; the line then reads "…, shown just here." with "Hide them". Count only events visible from here when "Visible from here" is on. No line when N is 0. Favorites-only mode: builder's call, simplest is to hide the line.

### 6. New event kinds

- **Earthshine** (Moon): the evenings after New Moon and mornings before it when a thin crescent is up in a dark sky. A range event per lunation side, best when the Moon is about 2–5 days from New. Icon: earthshine A (thin bright crescent, the rest of the disk glowing soft blue).
- **Moon covers a bright star** (more stars): replace the six fixed targets with every bright star near the Moon's path (about magnitude 3.5 and brighter, plus the Pleiades, Beehive and other star clusters on the path). astronomy-engine only has 8 user stars, so do the Moon-to-star check ourselves with `fastSky.js` and the star catalog, then refine times with the existing occultation code. Switched on by default.
- **Highest after sunset or before dawn** (Planets): for Mercury and Venus, the night in each appearance when the planet is highest at the end of civil twilight. Icon: horizon curve, round dots straight up, the planet (no Sun glow).
- **Pairs with Uranus or Neptune** (Planets, Other): extend the planet-pair search beyond the five bright planets. Card says binoculars or telescope.
- **Faint showers** (Meteor showers, Other) and more **minor showers**: add IMO's working list of showers to `src/sky/catalog/showers.js` (radiant, solar longitude of peak, ZHR, speed, active dates). The user agreed to IMO as the source. Split: minor (on) vs faint (off) by peak ZHR, threshold builder's call (about ZHR 3).
- **Comet closest to the Sun and closest to Earth**: new phases in `cometEvents.js`, under the existing comet kinds (bright comets with eyes and binoculars, the rest under telescope comets). Icon: our rayed sun (`SeasonIcon`) small at bottom left, our comet with its tail pointing away from it.
- **Brightest asteroids at their best** (Asteroids): Vesta, Ceres, Pallas, Juno at opposition, with brightness and "binoculars" or "eyes from a dark place" wording. Orbits: the MPC elements, propagated like comets (`cometOrbit.js`). Builder's call whether to fetch MPC or store elements with their epoch. Icon: approved lumpy rock.
- **Asteroid flybys** (Asteroids): notable close approaches only, large (about 140 m and up) or very close (inside about the Moon's distance) or visible. Apophis on 2029-04-13 is the headline (visible with eyes). Source: NASA JPL's close-approach data. My call: a build-time snapshot (`scripts/build-flybys.mjs` writing a small JSON), since approaches are known years ahead and this avoids a live feed. If the snapshot is old, the card says when it was made. Icon: approved Earth with a rock passing.
- **Famous sights well placed** (Stars and star clusters): the date each object is opposite the Sun (highest around midnight), for a short curated list of about 25. That works out to about 1–3 a month. The draft list for the user to trim: Orion Nebula, Andromeda Galaxy, Pleiades, Hyades, Beehive, Double Cluster, Hercules Cluster, Ring Nebula, Dumbbell Nebula, Lagoon Nebula, Trifid Nebula, Eagle Nebula, Omega Centauri, 47 Tucanae, Carina Nebula, Jewel Box, Whirlpool Galaxy, Sombrero Galaxy, Bode's and Cigar galaxies, Crab Nebula, Albireo, Mizar and Alcor, plus new catalog entries: Large and Small Magellanic Clouds, Christmas Tree Cluster (with the Cone Nebula), Coathanger, Horsehead Nebula (with an honest "very hard to see" note). Skip objects that never rise from the visitor's place, or list them as not visible from here like other events. Icons: each object's own `SkyIcon` drawing (approved), new entries drawn like their kind.
- **Algol at its dimmest** (Stars and star clusters, Other): minima from published elements (period 2.867 days), only those when Algol is well up in a dark sky. About a few a month. Icon: approved Algol drawing.

### 7. Small fixes

- Planet parades that run across a month boundary become one event.
- Check the supermoon cutoff (361,900 km at full Moon) against a published definition and adjust.
- Better region names for eclipses than today's rough boxes.
- "Biggest full Moon of the year" label on the year's closest full Moon (a tag or card line, builder's call).
- At its best cards for the outer planets mention their distance that night.



## Constraints

- Every new event fits the existing event shape: `short` and `tiny` chip names (phone grid shows `tiny`), `subjects` for favorites, `tags`, `here`/`where`, `rows`, `icon`, and `range` where it spans days. It then flows into search, .ics downloads, favorites, the year list and Home's Coming up without extra work. Follow the 2026-11-23 wording rules (`wording.test.js`): one joined sentence per note, never repeat the card's time in a row, Look rows say only where, short chips with "&".
- Accessibility first: lists are real lists, shading never stands alone, 44px tap areas, focus rings as today, reduced motion respected.
- Code style: UPPERCASE section-header comments, 3 blank lines between sections, no other comments, few classes. Never use a `.moon` or `.chevron` class.
- Every visual change gets before/after screenshots for the user before it lands. The icons are approved as drawn in the mockup.
- Tests with Vitest beside the code (published dates checked where they exist, like the earlier Calendar rounds). Lint is oxlint.
- Commit only when asked. No push or deploy until the user's end-of-fixes release.
- Do the work in this session, not through helper agents.



## Left to the builder

The exact numeric cutoffs marked "builder's call" above, how to fold Lyrid, Leonid and Draconid shapes in once found, the asteroid orbit source (fetched vs stored), order of work, and test fixtures.
