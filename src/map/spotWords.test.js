import { expect, test } from 'vitest'
import { awayFrom, coordinates, fromHome, usesMiles } from './spotWords.js'



// UNITS

test('miles in the US, UK, Liberia and Myanmar; kilometers elsewhere', () => {
  expect(['US', 'GB', 'LR', 'MM'].every(usesMiles)).toBe(true)
  expect(usesMiles('FR')).toBe(false)
})



// WORDS

test('coordinates read with hemispheres', () => {
  expect(coordinates(38.627, -90.199)).toBe('38.63° N, 90.20° W')
  expect(coordinates(-33.9, 151.2)).toBe('33.90° S, 151.20° E')
})

test('distance from home comes with a direction, in the home’s units', () => {
  const stLouis = { country: 'US', latitude: 38.63, longitude: -90.2 }
  const lyon = { country: 'FR', latitude: 45.76, longitude: 4.84 }

  expect(fromHome(stLouis, { latitude: 37.83, longitude: -90.2 })).toBe('55 mi south of home')
  expect(fromHome(lyon, { latitude: 45.76, longitude: 5.84 })).toBe('78 km east of home')
  expect(fromHome(stLouis, { latitude: 38.631, longitude: -90.2 })).toBe('At home')
})

test('distance takes the short way round the 180° line', () => {
  const auckland = { country: 'NZ', latitude: -36.85, longitude: 174.76 }

  expect(awayFrom(auckland, { latitude: -19.05, longitude: -169.87 })).toEqual({ distance: 2482, unit: 'km', direction: 'northeast' })
})
