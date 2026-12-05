import { expect, test } from 'vitest'
import { artFor } from './constellationArt.js'

test('returns the antique engraving for a sourced constellation', () => {
  expect(artFor('Taurus')).toEqual({ src: '/constellations/taurus.jpg', credit: 'Sidney Hall, Urania’s Mirror (1825)' })
})

test('returns null for a constellation with no engraving sourced yet', () => {
  expect(artFor('Nonexistent')).toBe(null)
})

test('every month’s possible constellation has an engraving', () => {
  const names = ['Orion', 'Auriga', 'Gemini', 'Leo', 'Big Dipper', 'Scorpius', 'Lyra', 'Sagittarius', 'Cygnus', 'Great Square', 'Cassiopeia', 'Taurus']

  for (const name of names) expect(artFor(name)).not.toBe(null)
})

test('an asterism borrows its parent constellation’s engraving', () => {
  expect(artFor('Big Dipper').src).toContain('ursa-major')
  expect(artFor('Great Square').src).toContain('pegasus')
})
