import { expect, test } from 'vitest'
import { crowd, openZoom } from './modelLayout.js'



// HELPERS

const sun = { x: 200, y: 200 }

function at(name, x, y, au) {
  return { name, real: { x: au, y: 0, z: 0 }, x, y, depth: 0 }
}



// KNOT

const SOLAR = [at('Mercury', 205, 200, 0.4), at('Venus', 210, 200, 0.7), at('Earth', 214, 200, 1), at('Mars', 220, 200, 1.5), at('Jupiter', 300, 200, 5.2)]

test('planets are never hidden while turning: crowding near the Sun or each other keeps them all drawn', () => {
  const { kept, knot } = crowd(SOLAR, 40, 0.4)

  expect(kept).toHaveLength(5)
  expect(knot).toEqual([])
})

test('the four inner planets fold into one pill only when their orbits are too small to see, which depends on zoom, not on turning', () => {
  const { kept, knot } = crowd(SOLAR, 3, 1)

  expect(kept.map(p => p.name)).toEqual(['Jupiter'])
  expect(knot.map(p => p.name)).toEqual(['Mercury', 'Venus', 'Earth', 'Mars'])
})

test('opening the pill zooms far enough that the inner planets unfold', () => {
  const factor = openZoom(3, 1)

  expect(crowd(SOLAR, 3 * factor, 1).knot).toEqual([])
})
