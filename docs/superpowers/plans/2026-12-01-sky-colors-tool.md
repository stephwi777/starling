# Sky colors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Sky colors tool at `/tools/sky-colors`. For the next 3 days it shows rough, honest chances for sunrise and sunset color, rainbows, moonbows, sun dogs and halos, and moon halos, looking and behaving like the approved mockup.

**Architecture:**
- **Pure functions in `src/sky/`** (each tested):
  - Sun and Moon positions, from astronomy-engine.
  - Where to sample the weather: the visitor's spot plus 12 spots around it.
  - The rule for each show.
  - Assembling the days and the highlight.
- **One hook** downloads the forecast for all 13 spots in a single Open-Meteo request (it reuses `useAir` for haze) and returns the days.
- **React components in `src/components/colors/`** draw the page from the mockup. The page lives in `src/pages/SkyColors.jsx`.

**Tech Stack:** Vite + React 19, React Router, astronomy-engine, Open-Meteo (forecast and air-quality APIs), Vitest with `renderToStaticMarkup`.

**Spec:** `docs/superpowers/specs/2026-11-26-sunset-tool-design.md`. Its "Mockup decisions" rounds 1–8 and "Final" override earlier sections. The approved look is `mockups/tool-sunset.html`; copy markup, sizes and CSS values from it rather than reinventing them.

## Global Constraints

- **Code style** (user rule):
  - Section headers in uppercase (`// SECTION`, `/* SECTION */`, `{/* SECTION */}`).
  - Several blank lines between sections, and no other comments.
  - Only the classes that are truly needed.
- **Copy:** levels are words, never numbers.
  - Sunrise and sunset: `Not much color` / `Some color` / `Could be lovely`.
  - Rainbows, sun dogs and halos, and moon halos: `Maybe` / `Good chance`.
  - Moonbows: `Maybe (rare)` only.
- **Directions:** compass words from `compass()` in `src/sky/words.js`, and hand-spans. No degrees in Hobbyist mode.
- **Times:** `clock()` from `src/sky/words.js`, in the place's time zone.
- **Days:**
  - "Next 3 days" means today plus the next two calendar days.
  - Shows that have already ended are dropped.
  - Shows after midnight belong to the night they start in, labelled "{Weekday} night, 2am".
  - Consecutive qualifying hours merge into one window whose level is the best hour's.
- **Which shows appear:** sunrise and sunset always appear. The other shows appear only at `Maybe` or better.
- **Colors:** every color comes from a theme token, so red light recolors it. No hardcoded hex in components.
- **Motion:** none of it runs when `html.still` is set (the Pause animations switch) or under `prefers-reduced-motion: reduce`. When stopped, the corner rainbow shows fully drawn.
- **No shimmer, no glow and no sparkles on chips.** Best-chance chips (`Could be lovely`, `Good chance`) use `linear-gradient(100deg, gold, peach 60%, pink)`.
- **Credit:** a visible link `Weather data by Open-Meteo.com` to https://open-meteo.com on the page.

## Review Focus

1. **A place with no sunset that day** (polar day or night). The day shows "The Sun doesn't set here today" (or rise), never a crash or `Invalid Date`. Test in Task 3.
2. **A visit just after midnight.** Today's evening shows are gone, and a moonbow at 1am still sits under yesterday's night. Test in Task 5.
3. **Weather download failure.** Sunrise and sunset times still show with the failed message and Try again. Test in Task 7.
4. **Missing hours in the forecast** (`null` values or a shorter range). The affected hour gives no show, and nothing throws. Test in Task 4.
5. **A Southern Hemisphere place** (the Sun sets to the southwest in June, northwest in December). The direction words come from real azimuths, not hardcoded west. Test in Task 3.

---

### Task 1: Theme colors

**Files:**
- Modify: `src/styles/theme.css` (the normal and red-light blocks)
- Test: `src/styles/theme.test.js`

**Interfaces:**
- Produces these CSS tokens, used by every later task:
  - `--bow-red`, `--bow-orange`, `--bow-yellow`, `--bow-green`, `--bow-blue`, `--bow-violet`
  - `--bow-mini-1` … `--bow-mini-4`
  - `--sunset-top`, `--sunset-middle`, `--sunset-low`, `--sunset-horizon`
  - `--snow-sunset`, `--sun-pale`
  - `--glow-pink`, `--glow-coral`, `--glow-gold`, `--glow-rose`
  - `--cloud-sunny`, `--rain-cloud-day`, `--rain-cloud-night`
  - `--best-1`, `--best-2`, `--best-3`
  - `--today-card`, `--today-well`

- [ ] **Step 1: Write the failing test.** Add `test('sky colors has every color in both modes', …)` in the same style as the aurora globe test. Each name above matches `/^#[0-9a-f]{6}$/i` in both themes, and red differs from normal for every name. Also add `contrast(theme.ink, theme['best-2']) >= 4.5` for both themes.
- [ ] **Step 2: Run it.** `npx vitest run src/styles/theme.test.js` should fail on the missing tokens.
- [ ] **Step 3: Add the normal values from the mockup:**

  | Token | Value |
  |---|---|
  | `--bow-red` | `#e98a7e` |
  | `--bow-orange` | `#f0ac6c` |
  | `--bow-yellow` | `#f1cd57` |
  | `--bow-green` | `#94d3a2` |
  | `--bow-blue` | `#86aef0` |
  | `--bow-violet` | `#b39cec` |
  | `--bow-mini-1` … `--bow-mini-4` | `#e5826a`, `#f0c070`, `#7cc38a`, `#92c8d8` |
  | `--sunset-top` | `#2b2a6e` |
  | `--sunset-middle` | `#7d4a92` |
  | `--sunset-low` | `#d9738a` |
  | `--sunset-horizon` | `#f4a86a` |
  | `--snow-sunset` | `#dcbcd8` |
  | `--sun-pale` | `#fde59a` |
  | `--glow-pink` | `#ee8fb6` |
  | `--glow-coral` | `#f39a72` |
  | `--glow-gold` | `#f6c46a` |
  | `--glow-rose` | `#ee7fa6` |
  | `--cloud-sunny` | `#5b4797` |
  | `--rain-cloud-day` | `#6672b0` |
  | `--rain-cloud-night` | `#2c2a5c` |
  | `--best-1`, `--best-2`, `--best-3` | `#f4d465`, `#f2a477`, `#ec97b0` |
  | `--today-card` | `#232862` |
  | `--today-well` | `#2e3474` |

  Red values follow the existing red rules: derived reds, surface steps kept, and the brightest values compressed to about `#ff8f70`.
- [ ] **Step 4: Run it.** The theme tests pass.

### Task 2: Weather spots and the download

**Files:**
- Create: `src/sky/colorsSpots.js`, `src/sky/colorsSpots.test.js`

**Interfaces:**
- Produces:
  - `destination(lat, lon, bearingDeg, km) → { latitude, longitude }`: the great-circle destination point.
  - `spotsFor(place, sunriseAz, sunsetAz) → Spot[]`. A `Spot` is `{ id, latitude, longitude, bearing, km }`. The list, in order:
    - index 0: `{ id: 'here', km: 0 }`
    - indexes 1–8: `ring-0` … `ring-315`, 30 km out at bearings 0, 45, … 315
    - then `sunset-120`, `sunset-250`, `sunrise-120`, `sunrise-250`, along the given azimuths
  - `colorsUrl(spots) → string`:
    - `https://api.open-meteo.com/v1/forecast` with comma-joined `latitude` and `longitude`
    - `hourly=cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,showers,precipitation_probability,temperature_2m,relative_humidity_2m`
    - `forecast_days=4`, `timeformat=unixtime`, `timezone=GMT`
  - `fetchColors(spots, signal, fetcher = fetch) → Promise<Weather>`. It throws `Sky colors request failed with {status}` on a bad response.
  - `parseColors(json, spots) → Weather`:
    - `Weather` is `{ times: number[] /* ms */, spots: { [id]: { [field]: (number|null)[] } } }`.
    - It accepts an array, one entry per spot, or a single object when there is one spot.
  - `valueAt(weather, spotId, field, date) → number|null`: the nearest hour within 30 minutes, otherwise `null`.

- [ ] **Step 1: Write the failing tests:**
  - `destination(0, 0, 90, 111.2)` is about `{ latitude: 0, longitude: 1 }` (to 2 decimals).
  - `spotsFor(SAMPLE_PLACE, 120, 240)` has 13 spots. `ring-90` lies east of the place. `sunset-250` is about 250 km from the place at bearing 240.
  - `colorsUrl` contains `timeformat=unixtime`, `forecast_days=4`, 13 comma-separated latitudes, and every hourly field.
  - `parseColors` turns unixtime seconds into milliseconds and keys the spots by id.
  - `valueAt` returns `null` for a time 2 hours outside the data.
  - A failed fetch throws a message containing `500`.
- [ ] **Step 2: Run them.** `npx vitest run src/sky/colorsSpots.test.js` should fail.
- [ ] **Step 3: Implement** the functions above.
- [ ] **Step 4: Run them.** They pass.

### Task 3: Sun and Moon along the days

**Files:**
- Create: `src/sky/colorsSun.js`, `src/sky/colorsSun.test.js`

**Interfaces:**
- Consumes: `observerFor`, `localParts`, `localNoon` from `src/sky/night.js`.
- Produces:
  - `dayStarts(place, now, count = 3) → Date[]`: local midnights of today and the next days, in the place's time zone.
  - `sunEvents(place, dayStart) → { sunrise: { time, az } | null, sunset: { time, az } | null }`. This uses `Astronomy.SearchRiseSet` within that local day. The azimuth comes from `Astronomy.Horizon` at that moment.
  - `skyAt(place, date) → { sunAlt, sunAz, moonAlt, moonAz, moonLit }`. `moonLit` is `Illumination('Moon').phase_fraction` (0–1).
  - `opposite(az) → (az + 180) % 360`.

- [ ] **Step 1: Write the failing tests:**
  - For `SAMPLE_PLACE` on 2026-11-26, the sunset is between 4:30 and 5:10pm Chicago time, and `compass(sunset.az)` is `southwest` or `west-southwest`.
  - For Sydney (−33.87, 151.21, `Australia/Sydney`), the sunset `az` is between 235 and 250 on 2026-12-21 and between 290 and 305 on 2026-06-21. (Review Focus 5.)
  - For Tromsø (69.65, 18.96, `Europe/Oslo`) on 2026-12-21, `sunEvents` returns `{ sunrise: null, sunset: null }` without throwing. (Review Focus 1.)
  - `skyAt` at a known full Moon (2026-11-24 around midnight UTC) gives `moonLit > 0.95`.
  - `dayStarts` returns 3 dates 24 hours apart, except across a time-change day, and the first one is at or before `now`.
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them.** They pass.

### Task 4: The rules for each show

**Files:**
- Create: `src/sky/colorsRules.js`, `src/sky/colorsRules.test.js`

**Interfaces:**
- Consumes: `valueAt` (Task 2), `skyAt` and `opposite` (Task 3), `compass` from `words.js`.
- Produces:
  - Each rule returns a `Result` or `null` (no show that hour). A `Result` is `{ level: 1|2|3, reason: string, numbers: string }`.
  - `sunColor(weather, event, kind, haze) → Result`. `kind` is `'sunrise' | 'sunset'`, and the result is never null.
  - `rainbowAt(weather, date, sky) → Result|null`
  - `moonbowAt(weather, date, sky) → Result|null`
  - `sunDogsAt(weather, date, sky) → Result|null`
  - `moonHaloAt(weather, date, sky) → Result|null`
  - Level 1 is the lowest. Moonbows are capped at level 2.

**The thresholds.** All of them are in the spec under "Rules for each show". Use them as written, with these mappings:
- "toward the Sun" low cloud is the mean of `cloud_cover_low` at the ring spot nearest the event azimuth and at `{kind}-120` and `{kind}-250`.
- "opposite side" spots are the ring spots within 45° of `opposite(sun or moon az)`.
- "Showers" means `showers > 0` or `precipitation_probability >= 40`, and only with `temperature_2m > 0` (Open-Meteo returns °C here, since no unit parameter is sent).
- `haze` is `{ humidity, aod }`. It lowers the level by one when humidity > 90 or aod > 0.5 (never below 1).

**Reasons** (exact copy; `{dir}` is `compass(az)`):

| Case | Reason |
|---|---|
| Sun color, lovely | `High wispy clouds and a clear gap to the {dir}.` |
| Sun color, some | `Some clouds to catch the light, but not a perfect setup.` |
| Sun color, some, gap partly blocked (mean low 30–60) | `Nice high clouds, but low clouds to the {dir} may block the light.` |
| Sun color, none, clear | `Clear skies: a soft glow, but few clouds to catch the color.` |
| Sun color, none, overcast | `Thick low clouds overhead will likely hide the color.` |
| Sun color, none, blocked | `A thick bank of low clouds to the {dir} will likely block the light.` |
| Sun color, none, rain | `Rain is likely around then.` |
| Haze, appended | ` A bit hazy, so colors may be soft.` |
| Rainbow | `Showers to the {opposite dir} while the Sun is low in the {sun dir}.` |
| Moonbow | `Passing showers to the {dir} while the bright Moon is low in the {moon dir}. Moonbows usually look white to the eye; photos show the colors.` |
| Sun dogs | `Thin high clouds and a low Sun.` |
| Moon halo | `A veil of thin high clouds under a bright Moon.` |

**`numbers`** (Advanced mode):
- Sun color: `High {h}% · Mid {m}% · Low overhead {l}% · Low toward the Sun {t}% · Humidity {u}%`
- Rainbows: `Showers {dir} {mm} mm · Sun {alt}° high · Cloud here {c}%`
- The other shows name the values they use, in the same `Name value` style.

- [ ] **Step 1: Write the failing tests.** Build a small fake `Weather` (`times` = one hour, values per spot) and assert:
  - Sunset: high 45, mid 20, low overhead 10, low toward the Sun 15, no rain gives level 3 and the "lovely" reason with `southwest` for az 225.
  - Toward-the-Sun low 80 gives level 1 and the "blocked" reason.
  - Mid and high both 5 gives level 1 and the "clear" reason.
  - Humidity 95 turns level 3 into 2, with the hazy sentence appended.
  - Rainbow: Sun at 26°, showers 0.4 at `ring-45` with the Sun at az 225, cloud here 40 gives level 2. With the Sun at 50° it gives `null`. At −2°C it gives `null`.
  - Moonbow: Moon 89% lit at 15°, the Sun at −20°, showers opposite gives level 2. Moon 60% lit gives `null`. The level never exceeds 2.
  - Sun dogs: high 60, mid 10, low 5, Sun 15° gives level 3. Low 70 gives `null`.
  - Moon halo: Moon 80% lit and up, Sun −20°, high 55, mid 15, low 10 gives level 3. Moon 30% lit gives `null`.
  - Any `null` cloud value at that hour gives `null` for the hour-based rules. Sun color with missing weather is never asked for (the hook handles it). (Review Focus 4.)
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them.** They pass.

### Task 5: Days, windows and the highlight

**Files:**
- Create: `src/sky/colorsDays.js`, `src/sky/colorsDays.test.js`

**Interfaces:**
- Consumes: Tasks 2–4, and `clock`, `compass`, `dayName` from `words.js`.
- Produces:
  - `buildDays(place, now, weather|null, haze|null) → Day[]`:
    - A `Day` is `{ key, title: 'Today'|'Tomorrow'|weekday, date: 'Thursday, Nov 26', shows: Show[], note: string|null }`.
    - A `Show` is `{ kind, name, when, face, level, word, reason, numbers, start, end }`.
    - `kind` is one of `'sunrise' | 'sunset' | 'rainbow' | 'moonbow' | 'sundogs' | 'moonhalo'`.
    - With `weather === null`, sunrise and sunset come back with `level: null` (times only).
    - Shows are sorted by `start`.
  - `pickHighlight(days) → { show, day } | null`:
    1. The earliest level-3 show.
    2. Otherwise the earliest moonbow.
    3. Otherwise the earliest level-2 non-sun show.
    4. Otherwise `null`.
  - `levelWord(kind, level) → string`, using the copy in Global Constraints.

**Windows:**
- Rainbows, sun dogs and moon halos are checked hourly from each day's local 6am to the next day's 6am.
- Moonbows and moon halos only for hours where the Sun is below −12°.
- `when` formats:
  - single hour: `2pm`
  - window: `2–4pm`, or `11pm–1am`
  - night shows on the evening's day: `Tonight, 7–9pm` for today, `{Weekday} night, 9pm–12am` otherwise
- Sun color windows:
  - sunset: from 10 minutes before to 20 minutes after
  - sunrise: from 20 minutes before to 10 minutes after
  - `face` is `Face {dir} · best from {t1} to {t2}`
- Other `face` lines:
  - rainbow: `Face {opposite dir}, with the Sun behind you`
  - moonbow: `Face {dir}, with the Moon behind you`
  - sun dogs: `Look beside the Sun, about two hand-spans to each side`
  - moon halo: `Look for a big ring around the Moon, about two hand-spans out`
- Drop any show whose `end` is before `now`.
- Polar case: `note` is `The Sun doesn't set here today.` or `The Sun doesn't rise here today.`, and the missing event is left out.

- [ ] **Step 1: Write the failing tests** with a fixed fake weather and `SAMPLE_PLACE`:
  - At 2pm on Nov 26, Today has no sunrise (it's over), and the sunset `when` matches `/^4:\d\dpm$/`.
  - Three days are titled `Today`, `Tomorrow`, then a weekday.
  - At 12:30am on Nov 27, with moonbow-friendly weather from 11pm to 1am, the moonbow is listed under Today (Nov 27) as `Now until 1am`. A night show that started before today's local midnight and is still running counts as now. (Review Focus 2.)
  - Two consecutive rainbow hours (levels 2 then 3) merge to one show with level 3 and `when` `2–4pm`.
  - `pickHighlight` prefers a level-3 sunset over an earlier level-2 rainbow, and returns `null` when only sunrise and sunset at levels 1–2 exist.
  - With `weather === null`, every show is a sunrise or sunset with `level: null`.
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them.** They pass.

### Task 6: The data hook

**Files:**
- Create: `src/sky/useSkyColors.js`, `src/sky/useSkyColors.test.js`

**Interfaces:**
- Consumes: `spotsFor`, `fetchColors` (Task 2), `sunEvents`, `dayStarts` (Task 3), `buildDays` (Task 5), `useAir` (existing).
- Produces:
  - `useSkyColors(place, refresh = 0) → { status: 'loading'|'ready'|'failed', days: Day[], updated: Date|null }`.
  - `days` are always present, with times-only days while loading or failed.
  - Haze uses the `aerosol_optical_depth` hour from `useAir` at sunrise or sunset, and is ignored if that has failed.
  - A pure helper `hazeAt(airRaw, date) → number|null` is exported for testing.
  - Results are remembered per place and `refresh`, like `useForecast` does.

- [ ] **Step 1: Write the failing tests** for the pure helpers, in the same style as `useForecast.test.js`:
  - `hazeAt` picks the nearest hour, and returns `null` for a missing value.
  - A small exported `colorsState(previous, key, outcome)` turns a failure into `{ status: 'failed' }` while keeping any earlier ready data for the same key.
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement.** `now` comes from the existing `useNow`.
- [ ] **Step 4: Run them.** They pass.

### Task 7: Page, rows and side notes

**Files:**
- Create:
  - `src/pages/SkyColors.jsx`
  - `src/components/colors/DayCard.jsx`
  - `src/components/colors/ShowIcon.jsx`
  - `src/components/colors/SideNotes.jsx`
  - `src/components/colors/Highlight.jsx`
  - `src/components/colors/SkyColors.css`
- Test: `src/components/colors/DayCard.test.jsx`, `src/pages/SkyColors.test.jsx`

**Interfaces:**
- Consumes: `useSkyColors`, `pickHighlight`, `usePlace`, `useSettings`, `ToolTitle`, `Card`.
- Produces:
  - `<DayCard day advanced today />`
  - `<ShowIcon kind />`
  - `<Highlight pick status nextSunset onRetry />`. Its picture is a child: `<SunsetPicture />` from Task 8.
  - `<SideNotes updated />`

**Markup, from the mockup:**
- Page wrapper `.colors-page` with ToolTitle `Sky colors` and the intro line `Colorful sunsets, rainbows, moonbows and halos: here’s when to look!`.
- The place line: `{place name} · {first weekday} to {last weekday}`, with `(sample)` when `isSample`.
- The highlight.
- `.colors-main`: a grid of the days column and the side column.
- Why it happens (Task 8).
- The credit line.

**Rows:**
- Each row is an `li.show` grid (well | text | chip), as in the mockup.
- The chip is centered on the icon's height on wide screens, and goes under the name on phones (copy the mockup's CSS).
- Chip classes: `l1` / `l2` / `l3`.
- `numbers` shows only in Advanced mode.
- A `level: null` row shows `Checking the clouds…` while loading, and nothing when failed.

**Today card:** the first day uses `--today-card` with a cream heading and `--today-well` wells.

**Highlight states:**
- A pick: the title, when and face lines from the pick, and its reason.
- `null` and ready: `Nothing special in the next 3 days` with `Tonight’s sunset is at {time}, and every one is a little different!`
- Loading: `Checking the clouds… Tonight’s sunset is at {time}.`
- Failed: `We couldn’t load the weather, so there are no color guesses right now. Sunrise and sunset times are still below.`, plus a `PressButton` labelled `Try again`.
- Each state message is in an `aria-live="polite"` region.
- Headings use `text-wrap: balance`, and paragraphs use `text-wrap: pretty`.

**Side notes:** the "How sure is this?" copy and the "Famous moonbow waterfalls" copy, both verbatim from the mockup. Their links:
- Cumberland Falls: https://parks.ky.gov/corbin/parks/resort/cumberland-falls-state-resort-park
- Yosemite: https://www.nps.gov/yose/
- Victoria Falls: https://www.victoriafalls-guide.net/lunar-rainbow.html

`Forecast from {clock(updated)}` appears only when ready.

**Icons** (`ShowIcon`, decorative, `aria-hidden`):
- Sunrise and sunset: reuse `SunriseIcon` and `SunsetIcon` from `src/components/ui/icons.jsx`.
- The rainbow, moonbow, sun dog and moon halo shapes are drawn exactly as in the mockup (`MINI` four bands with width 2.4, plus 0.4 overlap):
  - the moonbow is the same rainbow at opacity 0.72, with colors `color-mix(… 70%, var(--frost))` and the crescent at `translate(10 -11) scale(0.36)`
  - the sun dog and moon halo SVGs come from the mockup markup

- [ ] **Step 1: Write the failing tests** (`renderToStaticMarkup` in a `MemoryRouter`):
  - A DayCard with one level-3 sunset renders `Could be lovely` inside `.l3`, the `when` and `face` text, and no numbers.
  - With `advanced`, the numbers line appears.
  - A row with `level: null` and status loading shows `Checking the clouds…`.
  - The page in the failed state shows the failed sentence, a `Try again` button and at least one sunset time. Use a test seam: export `SkyColorsView({ data })` and test it directly with fake days. (Review Focus 3.)
  - The page contains a link to `https://open-meteo.com` with the text `Weather data by Open-Meteo.com`.
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement.** Copy the CSS from the mockup, using theme tokens in place of hex values.
- [ ] **Step 4: Run them.** They pass.

### Task 8: Pictures and the corner rainbow

**Files:**
- Create:
  - `src/components/colors/SunsetPicture.jsx`
  - `src/components/colors/WhyCards.jsx`
  - `src/components/colors/SunnyCloud.jsx`
  - `src/components/colors/CornerRainbow.jsx`
  - `src/components/colors/rainbowArcs.js`, `src/components/colors/rainbowArcs.test.js`
- Modify: `src/components/colors/SkyColors.css`

**Interfaces:**
- Consumes: `CLOUD_PATHS` from `src/components/sky/cloudShapes.js`, and the pine and hill shapes as in `Ground.jsx`.
- Produces:
  - `arcPath(cx, cy, r) → string`, the top half-circle path.
  - `bands(r, band, count = 6) → number[]` radii.
  - `swing(scrollY) → { angle, opacity }`, where `angle = 45 + 28 * min(scrollY / 800, 1)` and `opacity = 1 - 0.75 * min(scrollY / 800, 1)`.
  - `<SunsetPicture />`, `<WhyCards />`, `<SunnyCloud shape x y w sun base light />`, `<CornerRainbow />`.

**Pictures,** copied from the mockup:
- `SunsetPicture`:
  - a sunset gradient from `--sunset-*` (4 stops: 0, 0.42, 0.72, 1)
  - no stars, `--sun-pale` Sun with the radial glow
  - four sunny-side clouds
  - hills with `--snow-sunset`, and four pines
- `SunnyCloud`:
  - fill `light`, then `base` with a 20-wide round stroke
  - translated `(away × 22, −13)` and clipped to the cloud
  - `useId()` for the clip id
- `WhyCards`:
  - four cards with the mockup's copy and pictures
  - the SVGs use `aspect-ratio: 300 / 170` so nothing is cropped
  - rain drops fall in the Rainbows and Moonbows pictures, clouds drift, and stars twinkle in the Moonbows picture
- `CornerRainbow`:
  - an absolutely placed `div.corner-bow`, `aria-hidden`, at the top right of `.colors-page` (`width: min(980px, 92vw)`, `viewBox 0 0 980 560`, center (400, 560), r 600, band 11)
  - rotated 45° and masked by the `bow-ends` gradient (stops 0/0.3 black, 0.47/0.6 white, 0.8/1 black), with mask `x/y/width/height` set to cover the whole bow
  - the brighter inside disc, a breathing glow (blur 12) and six crisp bands with round caps, drawn in with `pathLength=1` dash animation (3.2s, 0.12s stagger)
  - a passive scroll listener with `requestAnimationFrame` applies `swing()` unless motion is stopped
  - `.colors-page` gets `overflow-x: clip`

- [ ] **Step 1: Write the failing tests** for `rainbowArcs.js`:
  - `arcPath(0, 10, 5)` is `M-5 10 A5 5 0 0 1 5 10`.
  - `bands(600, 11)` is `[600, 589, 578, 567, 556, 545]`.
  - `swing(0)` is `{ angle: 45, opacity: 1 }`, and `swing(1600)` is `{ angle: 73, opacity: 0.25 }`.
- [ ] **Step 2: Run them.** They fail.
- [ ] **Step 3: Implement** the helpers and components, and add the pictures to the page.
- [ ] **Step 4: Run them, plus the Task 7 tests.** They pass.

### Task 9: Tile, route and credits

**Files:**
- Create: `src/components/tools/SkyColorsScene.jsx`
- Modify:
  - `src/components/tools/toolList.js`
  - `src/components/tools/toolList.test.js`
  - `src/App.jsx`
  - `src/pages/Tools.test.jsx`
  - `src/pages/Credits.jsx`

**Changes:**
- **Tile picture:** a 320×200 flat scene in the style of `AuroraScene`: a sunset gradient, a pale Sun on the hills, one sunny cloud, and a faint rainbow arc. All colors are tokens.
- **Tool list:** `sky-colors` becomes `ready: true` with `Scene: SkyColorsScene`.
- **Route:** `tools/sky-colors`, lazy-loaded with `SkyColors`.
- **Credits:** the Open-Meteo `use` becomes `Cloud cover forecasts for Tonight and Sky colors, plus the place search for setting your location.`

- [ ] **Step 1: Update the failing tests:**
  - toolList: `test('Sky colors is ready, with its own scene', …)`.
  - Tools.test: the link list gains `/tools/sky-colors` after `/tools/aurora`.
- [ ] **Step 2: Run** `npx vitest run src/components/tools src/pages/Tools.test.jsx`. It fails.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run all tests** with `npm test`. They pass, and `npm run build` succeeds.

### Task 10: Check in the browser and commit

- [ ] **Step 1:** Start the dev server (preview `dev`) and open `/starling/tools/sky-colors`. There should be no console errors.
- [ ] **Step 2:** Compare with `mockups/tool-sunset.html` at 1280 and 375 widths:
  - the highlight, rows and chips
  - the Today card
  - the four pictures, uncropped on phones
  - the corner rainbow draws in and swings on scroll
  - no sideways scroll
- [ ] **Step 3:** Turn on Pause animations. The rainbow shows fully drawn and stays still. Red light recolors every picture.
- [ ] **Step 4:** Commit only this tool's files with a message in the repo's style, ending with the Co-Authored-By line.
