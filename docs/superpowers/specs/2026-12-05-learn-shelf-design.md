# Learn page shelf — design

## Intent

The user found the Learn page the weakest-looking page ("uglyish"), and its guide cards led nowhere. They want the page simple and fun: instead of writing articles, point people at the best space toys, 3D explorers, citizen science and readings on the web.

## Decided (approved mockup: `mockups/learn-shelf.html`, layout A, title "lined up")

- "Guides" and "More to explore" become one shelf, grouped by what you do: Play with space, Fly through space, Help real scientists, Read and watch. Three picks each, each with a warm one-line reason and a small tag (5 min, 3D, Kid-friendly…).
- Layout A: each group has one featured tile (flat Starling-style scene on top) beside two smaller tiles; the featured tile switches sides every group.
- The shelf and the page title/lede line up with the top row's 860px column on wide screens.
- Every pick opens in a new tab, marked with ↗ and "(opens in a new tab)" for screen readers. Whole tiles are clickable with a beak-yellow focus ring; 44px minimum targets.
- Tiles rise in on scroll with the site's `page-rise` animation, off for reduced motion and the Pause animations switch.
- Fixes the global `section` gutter padding that indented Learn's lower sections.

## Approaches considered

- Full articles per guide: rejected by the user, too heavy for a simple, fun page.
- Expandable guide cards with scenes: superseded by linking out.
- Layout B (four group cards): calmer, but the user preferred A as more unique.

## Picks

Links checked live 2026-12-05. Left out: Stellarium, EarthSky, Sky & Telescope (the user's reference sites), ESASky (down when checked), Planet Hunters TESS (finished). neal.fun blocks automated checks; the user confirms Space Elevator by hand.
