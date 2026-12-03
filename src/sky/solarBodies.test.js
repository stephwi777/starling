import { expect, test } from 'vitest'
import { BODIES, bodiesShown } from './solarBodies.js'



// BODIES

test('the planets go out from the Sun, and Pluto is the only dwarf', () => {
  expect(BODIES.map(b => b.name)).toEqual(['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'])
  expect(BODIES.filter(b => b.dwarf).map(b => b.name)).toEqual(['Pluto'])
})

test('Pluto shows only with real distances', () => {
  expect(bodiesShown(false).map(b => b.name)).not.toContain('Pluto')
  expect(bodiesShown(true)).toHaveLength(9)
})

test('every body has a year and a fact', () => {
  for (const body of BODIES) {
    expect(body.years).toBeGreaterThan(0)
    expect(body.year).toBeTruthy()
    expect(body.fact).toBeTruthy()
  }
})
