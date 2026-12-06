# Sky map aurora line: design

Step 4 of the Sky map (`/map`). It replaces the planned Aurora layer in `2026-11-26-map-tool-design.md` (the "Layers" table, the "Aurora" section and step 4 of "When and how it gets built"). Size: a small change.



## Why

The user asked whether the Aurora layer should be skipped (2026-12-05). A drawn aurora on the map would repeat the Aurora tool's globe, look stretched on a flat map, and show only a far-off band on most nights for most visitors, while adding a switch, a key and more in the bottom bar. What the map can add is the storm-night question: "the aurora could reach me tonight, so where do I go?" The map already knows the dark places and the clouds.



## Approaches

1. **Drawn layer** (the original plan): look F's five steps and the eyes/camera lines as map shapes, a key in the bottom bar or Layers card, a panel line. Most to build and keep tidy; repeats the tool.
2. **Map turns into a globe** (MapLibre 6.20 can): fits the ring, but changes the whole Sky map for one rare layer.
3. **No drawing, a line on aurora nights** (picked by the user, 2026-12-05): a short aurora line in the "Your sky in …" box, shown only when the aurora could reach the visitor's home.

The user approved item 1 of Claude's proposal (the line). Item 2, a link from the Aurora tool to the map, was not approved, so it's left out.



## Goals

- On nights the aurora could reach home, the "Your sky in …" box says so in one plain line and links to the Aurora tool.
- On every other night nothing extra shows, so the map stays calm.
- The line always agrees with the Aurora tool's answer for the same moment.



## Non-goals

- No aurora drawn on the map, no Aurora switch, no key, nothing in the bottom bar.
- No link from the Aurora tool to the map (not approved).
- No aurora line for the sample place, a "This spot" or a place view.



## Anti-goals

- Saying "aurora tonight" when the Aurora tool says Unlikely, or the other way round.
- Making the line sound more certain than it is (future hours are Starling's estimate).



## Design

**Where.** Inside the "Your sky in …" box, under the "City · 8 of 9" line and above the Clouds part (when Clouds is on). Only with a saved home. It does not need any layer switched on.

```
Your sky in Duluth
You'll see about 600 stars and a faint Milky Way.
● Suburban · 6 of 9

Aurora tonight
Aurora possible around 11pm, low in the northern sky.
Open the Aurora tool
Starling's estimate from NOAA's forecast.

Clouds tonight          ← only while Clouds is on
…
```

**When it shows.** Claude's call: use the same moment the Aurora tool opens on (`firstBlock`): right now if it's already dark at home, otherwise the first dark 3-hour block tonight. Run the tool's own answer (`judge` with the eyes and camera lines from `viewLines`, on `estimateGrid` for a future block, as `AuroraTool.jsx` does). Show the line when the eyes or the phone camera answer is Possible or Likely. No dark block tonight (midnight sun) means no line.

**Words** (Claude's call; the user edits copy). "around 11pm" becomes "right now" when the moment is now. North becomes south in the southern hemisphere.

| Answer | Line |
|---|---|
| Eyes Likely | Aurora likely around 11pm. Look north. It could reach high into the sky! |
| Eyes Likely, but 40–75% cloud at home (the tool's "gaps" answer, Possible) | Aurora possible around 11pm. Look north through gaps in the clouds. |
| Eyes Possible | Aurora possible around 11pm, low in the northern sky. |
| Camera only | A phone camera may catch a faint aurora around 11pm, facing north. |

Then the link "Open the Aurora tool" (`/tools/aurora`).

**Clouds** (Claude's call). Clouds don't hide the line, because a cloudy home is exactly when the map helps you drive somewhere clear. When home's cloud cover at that moment is over 75% (the tool's cutoff), add: "Clouds may be in the way here."

**Honesty and credit.** Under the link, small: "Starling's estimate from NOAA's forecast." NOAA SWPC is already credited on the Credits page; the note names NOAA in words, without its logo.

**Data** (Claude's call). Only with a saved home: fetch NOAA's OVATION ring and Kp forecast (the same feeds `useAuroraData` uses; about 150 KB gzipped, CORS open) and home's cloud cover from Open-Meteo, once per visit. A failed fetch shows no line, silently. Nothing extra loads for the sample place.

**Accessibility.** Plain words in a normal heading and paragraph inside the existing box; the link is a real link with a 44 px tap target like the box's other links. No color-only meaning.

**Cleanup.** Remove the hidden `aurora` entry from `src/map/layers.js` (and the `?layers=aurora` link value with it), and update the map spec's Layers table, Aurora section and roadmap to point here.



## Left to the builder

How the fetch and answer code are split (a small pure function for the words, with tests, is expected), reusing or trimming `useAuroraData` for the map, CSS within the box's existing styles, and test cases for each row of the words table, the southern hemisphere, the clouds note, the midnight-sun case and a failed fetch.
