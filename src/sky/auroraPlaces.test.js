import { range } from 'd3-array'
import { expect, test } from 'vitest'
import { toGrid } from './auroraGrid.js'
import { bestBets, nearestArea, TOWNS } from './auroraPlaces.js'



// HELPERS

const ringGrid = toGrid({ coordinates: range(0, 360).flatMap(lon => range(60, 72).map(lat => [lon, lat, 20])) })

function weatherFor(clouds) {
  const series = cloud => (cloud === undefined ? null : { hourly: { time: ['2026-12-01T03:00'], cloud_cover: [cloud] } })
  return [series(10), ...TOWNS.map(town => series(clouds[town.name]))]
}



// AREAS

test('area names', () => {
  expect(nearestArea(19, 69.5)).toBe('near Tromsø')
  expect(nearestArea(-40, 50)).toBe('over 50°N, 40°W')
  expect(nearestArea(-140, -30)).toBe('over 30°S, 140°W')
})



// BEST BETS

test('best bets rank by strength and clear sky, and drop cloudy towns', () => {
  const bets = bestBets(ringGrid, new Date('2026-12-01T03:00:00Z'), 1, weatherFor({ Tromsø: 90, Fairbanks: 0 }))

  expect(bets).toHaveLength(4)
  expect(bets.every(town => town.lat > 0)).toBe(true)
  expect(bets[0].name).toBe('Fairbanks')
  expect(bets.map(town => town.name)).not.toContain('Tromsø')
  expect(bets[0]).toMatchObject({ strength: 20, sky: 0 })
})

test('best bets skip towns in daylight', () => {
  const bets = bestBets(ringGrid, new Date('2026-12-01T21:00:00Z'), 1, null)

  expect(bets.map(town => town.name)).not.toContain('Fairbanks')
})

test('southern places get southern towns', () => {
  const bets = bestBets(ringGrid, new Date('2026-12-01T14:00:00Z'), -1, null)

  expect(bets.length).toBeGreaterThan(0)
  expect(bets.every(town => town.lat < 0)).toBe(true)
})
