# Almanac tool design

Date: 2026-11-26. Status: approved by the user on 2026-11-26. Mockups (`mockups/tool-almanac.html`) come after approval and settle the visuals before anything is built.
Tile: `almanac`, "Rise, set and twilight times for any date.", route `/tools/almanac`, group "Plan your night out".



## Why

The Almanac was the user's idea. Tonight answers "what is it like tonight, here?" The Almanac answers the questions Tonight can't: **any date, any place, many days at once**. It's for the space nerd who wants every rise, set and twilight time, and for anyone planning ahead: a trip, a photo shoot, an eclipse or a dark-sky weekend.

The user's own words: "whoever the astronomy fan is who needs one, they can get access to one with all the information they could want." They also said every almanac they saw looks busy. So the brief is: **all the information, calmly**. That means one kind of information at a time, plain words before numbers, and the advanced numbers one tap away.

The user handed the layout to Claude ("can you make the best call?") and approved the proposal below on 2026-11-26.



## Who it's for

- **Space nerds** who want complete, checkable numbers (they will compare with USNO or timeanddate).
- **Planners**: someone choosing a night for a trip or a photo, or checking when the Moon is out of the way.
- **Photographers** who want golden hour, blue hour and where the Sun or Moon rises.
- **Hobbyists** who just want "when does it get dark on Saturday?" They must never feel lost.



## Goals

- Every rise, set and twilight time for the Sun, the Moon and the seven planets (Mercury to Neptune), for any date from 1900 to 2100 and any place.
- Three views of the same data: **Day**, **Month**, **Year**.
- Calm enough for a hobbyist, complete enough for an expert.
- Numbers that match USNO to the minute (Tonight's times already do).
- Works offline once loaded. No new data downloads and no new packages.



## Non-goals

- No weather or clouds. Forecasts stop after about 2 weeks, and Tonight already covers them.
- No sky chart or "where to look" picture. The Star chart tool will do that.
- No events list (eclipses, conjunctions, showers). The Calendar does that; the Almanac links to it.
- No Hobbyist/Advanced mode for the whole site. This tool has its own "Show details" switch only.



## Anti-goals (it fails if…)

- It looks like timeanddate's 13-column wall of numbers or clearoutside's colored grid.
- A hobbyist can't find "when is sunset" within a few seconds.
- Times disagree with USNO by more than a minute.
- Changing the place here quietly changes the visitor's saved home place.



## Approaches considered

1. **One page with Day / Month / Year views over one set of calculations (picked).** Each view shows the same events at a different zoom. The Month table shows one topic at a time through a chooser, so it never becomes a wall.
2. **Copy the classic almanac: one giant month table with every column.** Complete, but this is exactly the busyness the user dislikes, and it's unreadable on a phone.
3. **Only a Day view (Heavens-Above style).** Calm, but it loses what almanacs are for: seeing how times change across days and seasons.

The user handed this choice to Claude, and Claude picked approach 1. The user approved the proposal built on it.



## The page

A full page (not a popover), inside the header's 1120px column like every other page. No sky band (sky bands are for Home and Tonight only). Title `Almanac | Starling`.

### Top of the page

```
Almanac                                    (Fraunces title)
Kansas City, Missouri  [Change place]
[Today] ‹ ›  Thu, Nov 26, 2026          [pick a date]
( Day | Month | Year )                     (a switch, like the Calendar's place switch)
Times in Central Standard Time.            (small line, mist)
```

- **Place:** starts at the visitor's saved place. "Change place" opens a search (same Open-Meteo search as the site's place window). The chosen place applies **only to the Almanac** and never overwrites the saved home place. A "Back to my place" link appears when another place is shown. The Almanac's place lives only in the page address: it is not saved, so a returning visitor always starts at their home place (order: address, then home place).
- **Date:** (user, mockup round 1: the arrows must never move when the date text changes, so Today ‹ › sit to the left of the title, like the Calendar's month header.) ‹ › step a day in Day view, a month in Month view, a year in Year view. "Today" jumps back. The date picker is a native `<input type="date">` (min 1900-01-01, max 2100-12-31).
- **Times** are always in the chosen place's own time zone, with the zone named in words. On clock-change days, a short note says so ("Clocks go back an hour today.").

### Day view (the heart)

1. **Day strip.** A flat 24-hour bar, midnight to midnight, colored by day / civil / nautical / astronomical twilight / night (Darkness panel colors). Under it, thin lanes show when the Sun, the Moon and each planet are above the horizon, each with its small SkyIcon. Flat shapes with square ends: no rounded-pill gantt bars (the user rejected those as AI-looking). A "now" dot appears when the date is today. The strip is a picture, and the table below carries the same information as text.

   *Change from the chat sketch:* the sketch said noon to noon. Claude switched it to midnight to midnight so it lines up with the table's calendar day. The overnight view lives in "The night" below.

2. **Rise and set table.** One real `<table>`, one row per body: Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune.

   ```
               Rises           Highest              Sets
   Sun         7:13am SE       12:05pm, low south   4:57pm SW
   Moon        2:41pm E        9:58pm, high south   —            Waxing gibbous, 92% lit
                                                    No moonset today
   Jupiter     8:02pm ENE      3:10am, high south   10:31am W    Up all night · Easy to see
                                                    Sets this morning, rises again tonight
   Uranus      …                                                  Use binoculars
   ```

   - **What a row means (Claude's call after the review):** every time in a row is an event that happens on this calendar day, exactly like USNO, so rows match USNO and the Month table and CSV use the same rule. When a body sets before it rises on the same day (Jupiter above: it set at 10:31am from last night's pass and rises again at 8:02pm), a small line under the row says so in words ("Sets this morning, rises again tonight"), and the day strip shows the two separate stretches. Nobody has to work out that the three times belong to two different passes.
   - Each time has a compass word under it (SE, high south) using Tonight's `compass` and `height` words.
   - A short plain note per body: "Evening sky", "Morning sky", "Up all night", "Too close to the Sun", "Use binoculars" (Uranus) / "Use a telescope" (Neptune).
   - Missing events say why in words: "No moonset today", "Doesn't rise" (polar), "Up all day".
   - Moon row adds phase name, % lit and a small phase drawing (the Moon panel's).

3. **Sun and twilight.** Rows in time order, like the Darkness panel's rows: Morning astronomical twilight begins → nautical → civil → (golden hour) → Sunrise → Solar noon → Sunset → (golden hour) → (blue hour) → civil → nautical → astronomical twilight ends. Plus day length and "3 min shorter than yesterday". Each twilight row has a one-line plain gloss under its name ("The horizon fades away"). The user removed the "What are the three twilights?" explainer in mockup round 1. Under it, a "Photo light" part: golden hour and blue hour, morning and evening, marked "about".

On wide screens the Rise and set table and Sun and twilight sit side by side. Below them, "The night" and "Coming up" sit side by side as a pair (user, mockup round 1). Phones stack everything.

4. **The night of Nov 26 → 27.** Night length, Fully dark from–to (Sun below −18°), Moonless from–to (fully dark with the Moon down, Tonight's word), and "Best for faint things: 1:20am–5:38am". A link: "See the forecast on Tonight" when the date is within 7 days and the place is the home place.

5. **Coming up.** A small card: next equinox or solstice, next full and new Moon, each with a date. These link to the Calendar for events.

### Month view

- A table with **one row per day** of the month. Today's row is teal (Tonight's "today" color).
- **A chooser** above it picks the topic, so only about 5 columns show at a time:
  - **Sun:** Sunrise, Sunset, Day length, Change, Solar noon
  - **Twilight:** Dawn begins (astro), Nautical, Civil · Civil, Nautical, Dusk ends (astro). Morning and evening are grouped.
  - **Night:** Fully dark from, to, Moonless from, to, Hours moonless
  - **Moon:** Phase drawing, % lit, Rises, Sets, Highest
  - **Planets:** pick one planet → Rises, Highest, Sets, Brightness, Evening/Morning note
- The header row and the date column stay put while scrolling (sticky).
- Each row can open that day in Day view (the date is a link).
- **Download CSV** for the month and topic shown. **Print** prints the current table.

### Year view

- **The year picture:** timeanddate's band idea in Starling's flat colors. Across = the 12 months, up = the hours of the day (midnight at top and bottom, noon in the middle), colored day / three twilights / night. The chosen date has a vertical marker line. Clock changes show as steps, like timeanddate.
- One plain sentence above it: "Longest day Jun 21 (14h 51m) · Shortest day Dec 21 (9h 27m)."
- Tap a day, or use arrow keys (←→ a day, PageUp/PageDown a month, Home today), to open that day in Day view.
- Below the picture: the **12-month summary table**: per month, earliest sunrise, latest sunset, shortest and longest day, full and new Moon dates. This is also the text version of the picture for screen readers.
- **Download CSV** for the whole year (Sun and twilight for all 365 days).

### Show details (expert switch)

One switch at the top, "Show details", remembered in localStorage (`starling.almanac`). When on:

- compass words become degrees (117°); "high south" becomes the altitude in degrees
- times gain seconds where almanacs usually show them (day length)
- the planet rows add brightness (magnitude), constellation and angle from the Sun (elongation), each as a short phrase that wraps whole (never splitting "19° from / the Sun"), because the user loves text that wraps nicely
- the Moon row adds distance, age in days and the moment it's highest

### Share

The page address keeps `?date=2026-11-26&view=day` (plus `&show=moon` in Month). The place goes in the link **only** when it was picked inside the Almanac (name plus coordinates). The home place never goes in the link, even if it was found by search, because people often type their own town. A link without a place opens at the reader's own home place. So sharing never leaks where someone lives. A "Copy link" button sits next to Print.



## Data sources

| What | Source | License | Limits |
|---|---|---|---|
| All Sun, Moon and planet times, positions, phases, seasons | astronomy-engine (already installed, `^2.1.19`) | MIT, by Don Cross. Already credited on the Credits page | About ±1 minute vs USNO. Sea-level observer with standard refraction, like USNO. Ignores the local horizon (hills, buildings). |
| Place search | Open-Meteo geocoding (already used) | CC BY 4.0, already credited | Needs internet to search. Everything else works offline. |
| Time zones | The browser's `Intl` time zone data | built into browsers | Historic time zone rules before ~1970 can be rough in some places. |

No new downloads, packages or keys.

### Definitions (so experts can trust it)

- **Rise / set:** the top edge of the Sun or Moon touches the horizon, with standard refraction (USNO's rule; Tonight already uses it via `SearchRiseSet`). Planets use their center.
- **Highest:** crossing the meridian (`SearchHourAngle` with hour angle 0).
- **Twilights:** Sun center at −6° civil, −12° nautical, −18° astronomical (`SearchAltitude`).
- **Golden hour:** Sun between +6° and −4°. **Blue hour:** Sun between −4° and −6°. These are photographers' common definitions and are shown with "about".
- **Fully dark:** Sun below −18°. **Moonless:** fully dark and the Moon below the horizon (Tonight's definitions).
- **Calendar day:** midnight to midnight in the place's time zone, like USNO and timeanddate, so numbers can be compared row for row. "The night" section is the one exception and is labeled with both dates.

### Checking accuracy

- Tests compare against a small saved set of USNO reference times: Kansas City, Sydney and Tromsø (polar cases), on a few dates including a clock-change day and both solstices, for Sun, Moon and twilight. Pass = within 1 minute. Planets are checked against timeanddate's values for a couple of dates.
- Dates before 1970: browser time-zone rules can be off by up to an hour in some places. That is accepted. A small note shows for those dates: "Time zones before 1970 may be off by an hour in some places."



## Reuse from Tonight

- `src/sky/night.js`: `observerFor`, `localParts`, `localNoon`
- `src/sky/words.js`: `clock`, `compass`, `height`, `shortDay`
- `src/sky/moonFacts.js`: `moonAt`, `phaseName`
- `src/sky/darkness.js` `darkSpan` and `src/sky/darkPanel.js` `moonlessWindows`: these take a Tonight "night" object, so the builder either builds one with `buildNight` for the chosen date or pulls out the core math
- `src/components/sky-icons/` SkyIcon for planet icons; the Moon panel's phase drawing
- `src/components/panel/` `.popover-rows` / `.popover-note` styles for the Sun and twilight rows
- Calendar: `soft-button`, the place-style switch, YearList's progressive month-by-month calculation
- `src/place/placeApi.js` `searchPlaces`. `PlaceDialog` currently always saves the home place, so it needs an `onChoose` option (or a small separate picker). Builder's call.



## Accessibility (checked against the accessibility-first list)

- Every table is a real `<table>` with `<caption>`, `<th scope>`, and times as text. Nothing is only a picture.
- The day strip and year picture are `aria-hidden` decorations. Their information is in the tables (and the year sentence and summary).
- Twilight and night colors are never the only signal: every band also has a label or a row.
- Touch targets are 44px or more. The ‹ › buttons, the switch and the chooser all work with the keyboard. The year picture has arrow-key navigation and a visible focus ring after Tab (`useTabRing`).
- Plain words by default (compass words, "high south"); degrees only with "Show details".
- At 200% zoom and on phones, the Month table scrolls sideways inside its box with the date column sticky. The page itself never scrolls sideways.
- Red light: everything uses theme tokens.
- Reduced motion: no animation needed beyond Tonight's gentle press.



## Performance

- Day: about 40 searches, instant.
- Month: one topic at a time, up to about 30 × 5 searches, under 100ms.
- Year: about 365 × 9 Sun searches. Calculate month by month after the first paint (like YearList), showing the months as they arrive. Cache by place + year.



## Tools page tile

The tile needs its small flat scene (Tools page rule: Starling's own art, no photos). The user picked option B "Sun and Moon paths" (dotted arcs of the Sun's and Moon's paths over the hills, a crescent Moon) as the placeholder for now, mockup round 1. On 2026-12-02 the user picked option C "Times card" from ten options in `mockups/almanac-tile-options.html`: a small table card with the Sun, Moon and Jupiter, each with two time bars, and no hills ("reads well and is calm").



## Calls Claude made (the user can change these)

- Calendar days (midnight to midnight), with "The night" as a labeled overnight section
- The day strip runs midnight to midnight (changed from the chat sketch's noon to noon)
- A row's times are all events of that calendar day (USNO's rule), with a plain line when a body sets before it rises
- The Almanac's place never changes the home place, isn't remembered between visits, and the home place never goes into shared links
- Dates 1900–2100
- Golden and blue hour included, marked "about"
- Month topics: Sun, Twilight, Night, Moon, Planets (one planet at a time)
- "Show details" switch remembered per browser
- CSV download and print for Month and Year; no PDF



## Open questions

- The look of the day strip lanes and the year picture: to be settled in mockups.
- Whether Year view should also offer the Moon's or a planet's "up" time as an overlay. Not in v1 unless the user asks.



## Left to the builder

File layout under `src/sky/almanac/` and `src/components/almanac/`, exact column widths, how CSV is built, the print stylesheet, and whether `PlaceDialog` gets an option or a separate small picker.
