# Solar system view: how other sites do it

Researched 2026-12-02 to see what makes the well-known solar system sites feel professional, and what fits Starling's flat, friendly style.

## Sites looked at

| Site | Built with | What stands out |
|---|---|---|
| NASA Eyes on the Solar System | WebGL 3D canvas | The model fills the whole screen. Each orbit is tinted its planet's color. Small spaced-out labels beside a ring marker. A slim stack of round icon buttons on the right edge (info, layers, zoom in, zoom out, full screen). A curved time bar at the bottom: date, "Live", speed. Picking a planet flies to it and opens a side panel with a short description. |
| Solar System Scope | WebGL 3D canvas | Glowing Sun, colored orbits on a grid, an asteroid belt of grey dots, constellation lines behind. Tool buttons stacked on the left, a distance ruler on the right, a Play-and-date bar at the bottom. Needs two clicks before the model starts. Busy, game-like chrome. |
| Meteor showers (meteorshowers.org) | three.js | Full-screen model on a Milky Way photo, thin colored orbits, a small "Click and drag to turn · Scroll to zoom" hint in the corner, data credit underneath. |
| The Planets Today | SVG, like ours | Top-down view with each planet shaded on its night side, away from the Sun. Small "To scale" and "From Earth" side views. Date with back and forward arrows. Old-web and crowded, with ads. |
| Solar System Live (Fourmilab) | Image drawn on the server | The classic one. Orbit spacing choices (real, logarithmic, equal), full or inner system, and a table of distances below. |
| If the Moon Were Only 1 Pixel | Long sideways scroll | A row of planet symbols at the top jumps to each planet; a km counter and tick ruler along the bottom. |
| Solar system canvas demo (tommiew007) | Canvas 2D | Photo textures and many see-through info panels. The busy, glassy look you've said you don't want. |

Not captured: neal.fun's Size of Space shows a bot check to automated visits (send a screenshot if you'd like it included). Heavens-Above's solar system page no longer exists. JPL's Orbit Viewer only showed its empty grid headless.

## What makes them feel professional

1. **The picture is the hero.** The best ones give the model the whole stage and put small controls on top of it, rather than in separate boxes around it.
2. **Each orbit wears its planet's color.** You can follow a planet around its ring at a glance.
3. **Light comes from the Sun.** Planets are lit on the Sun side and dark on the far side, which makes them look placed in space.
4. **Picking a planet takes you there.** NASA flies the camera to it; the 1-pixel site jumps along to it.
5. **They say how to use it**, in one quiet line ("drag to turn, scroll to zoom"), then get out of the way.
6. **They're honest about scale**, with a to-scale view or a choice of spacing. Starling already does this with Real distances.

## Ideas for Starling, most useful first

1. **Tint each orbit its planet's color**, quietly, with the picked orbit brighter. A small change with the biggest lift.
2. **Put the view buttons on the picture**: a slim column of round buttons on the model's right edge, with Reset view and Real distances in a corner. This frees about 70px, so the model can grow and still fit one screen.
3. **Light each planet from the Sun**: a soft night side on each flat planet, turning as it orbits.
4. **Fly to a picked planet**: picking one from the list or card gently centers and zooms the model on it. Reset view brings the whole system back.
5. **A one-line hint** ("Drag to turn · Scroll or pinch to zoom") in the model's corner that fades after the first drag.
6. **A faint asteroid belt** of small dots between Mars and Jupiter.

## Not borrowing

- Photo textures, Milky Way photos and glassy panels: they clash with Starling's flat style.
- All-caps, letter-spaced labels: Starling uses sentence case.
- Panels of settings and telemetry: too busy.
