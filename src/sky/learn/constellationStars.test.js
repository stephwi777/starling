import { expect, test } from 'vitest'
import { brightestStars } from './constellationStars.js'

test('the three brightest named stars in Orion, brightest first', () => {
  expect(brightestStars('Orion')).toEqual([
    { id: 'Rigel', tint: 'blue-white' },
    { id: 'Betelgeuse', tint: 'red' },
    { id: 'Bellatrix', tint: 'blue-white' },
  ])
})

test('the Big Dipper asterism falls back to Ursa Major’s stars', () => {
  expect(brightestStars('Big Dipper')).toEqual([
    { id: 'Alioth', tint: 'blue-white' },
    { id: 'Dubhe', tint: 'orange' },
    { id: 'Alkaid', tint: 'blue-white' },
  ])
})

test('the Great Square asterism combines Pegasus and Andromeda', () => {
  expect(brightestStars('Great Square')).toEqual([
    { id: 'Alpheratz', tint: 'blue-white' },
    { id: 'Mirach', tint: 'red' },
    { id: 'Almach', tint: 'orange' },
  ])
})

test('count can be changed', () => {
  expect(brightestStars('Orion', 1)).toEqual([{ id: 'Rigel', tint: 'blue-white' }])
})
