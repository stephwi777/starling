import { test, expect } from 'vitest'
import { declination } from './declination.js'



// NOAA VALUES

function dateOf(decimalYear) {
  const year = Math.floor(decimalYear)
  const start = Date.UTC(year, 0, 1)
  const end = Date.UTC(year + 1, 0, 1)

  return new Date(start + (decimalYear - year) * (end - start))
}

const NOAA_ROWS = [
  [2025.0, 80.0, 0.0, 1.28],
  [2025.0, 0.0, 120.0, -0.16],
  [2025.0, -80.0, 240.0, 68.78],
  [2027.5, 80.0, 0.0, 2.59],
  [2027.5, 0.0, 120.0, -0.24],
  [2027.5, -80.0, 240.0, 68.49],
]

test.each(NOAA_ROWS)('matches NOAA at %f, %f, %f', (year, latitude, longitude, expected) => {
  expect(declination(latitude, longitude, dateOf(year))).toBeCloseTo(expected, 2)
})



// SANITY

test('Seattle points east of true north, Maine west', () => {
  expect(declination(47.6, -122.3, new Date('2026-12-01'))).toBeGreaterThan(14)
  expect(declination(44.8, -68.8, new Date('2026-12-01'))).toBeLessThan(-13)
})

test('dates outside 2025 to 2030 use the nearest end year', () => {
  expect(declination(47.6, -122.3, new Date('2010-01-01'))).toBeCloseTo(declination(47.6, -122.3, dateOf(2025)), 6)
  expect(declination(47.6, -122.3, new Date('2040-01-01'))).toBeCloseTo(declination(47.6, -122.3, dateOf(2030)), 6)
})
