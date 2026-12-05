import { expect, test } from 'vitest'
import { artFor } from './constellationArt.js'

test('returns the antique engraving for a sourced constellation', () => {
  expect(artFor('Taurus')).toEqual({ src: '/constellations/taurus.jpg', credit: 'Sidney Hall, Urania’s Mirror (1825)' })
})

test('returns null for a constellation with no engraving sourced yet', () => {
  expect(artFor('Orion')).toBe(null)
})
