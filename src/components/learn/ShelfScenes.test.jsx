import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { BookScene, ElevatorScene, GalaxyScene, OrbitScene } from './ShelfScenes.jsx'



// SCENES

test('every shelf scene is a decorative picture', () => {
  for (const Scene of [ElevatorScene, OrbitScene, GalaxyScene, BookScene]) {
    expect(renderToStaticMarkup(<Scene />)).toMatch(/^<svg[^>]*aria-hidden="true"/)
  }
})
