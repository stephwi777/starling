import { expect, test } from 'vitest'
import { brightestStars } from './constellationStars.js'

test('the three brightest named stars in Orion, brightest first', () => {
  expect(brightestStars('Orion')).toEqual([
    { id: 'Rigel', tint: 'blue-white', mag: expect.any(Number) },
    { id: 'Betelgeuse', tint: 'red', mag: expect.any(Number) },
    { id: 'Bellatrix', tint: 'blue-white', mag: expect.any(Number) },
  ])
})

test('the Big Dipper asterism falls back to Ursa Major’s stars', () => {
  expect(brightestStars('Big Dipper')).toEqual([
    { id: 'Alioth', tint: 'blue-white', mag: expect.any(Number) },
    { id: 'Dubhe', tint: 'orange', mag: expect.any(Number) },
    { id: 'Alkaid', tint: 'blue-white', mag: expect.any(Number) },
  ])
})

test('the Great Square asterism combines Pegasus and Andromeda', () => {
  expect(brightestStars('Great Square')).toEqual([
    { id: 'Alpheratz', tint: 'blue-white', mag: expect.any(Number) },
    { id: 'Mirach', tint: 'red', mag: expect.any(Number) },
    { id: 'Almach', tint: 'orange', mag: expect.any(Number) },
  ])
})

test('count can be changed', () => {
  expect(brightestStars('Orion', 1)).toEqual([{ id: 'Rigel', tint: 'blue-white', mag: expect.any(Number) }])
})

test('includes magnitude, for sizing the star-type icon', () => {
  const [rigel] = brightestStars('Orion', 1)
  expect(rigel.mag).toBeLessThan(1)
})
