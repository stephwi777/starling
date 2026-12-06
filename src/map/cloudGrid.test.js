import { expect, test } from 'vitest'
import { buildNight } from '../sky/night.js'
import { gridPoints, gridUrl, loadGrid, placeClouds, readGrid } from './cloudGrid.js'
import { memoryStorage, ST_LOUIS } from './cloudFixtures.js'
import { milesBetween } from './cloudMath.js'



// HELPERS

const NOW = Date.parse('2026-12-05T21:10:00Z')
const HOUR = 3600000
const night = buildNight(ST_LOUIS, 0, NOW)
const firstHour = Math.floor(NOW / HOUR) * HOUR
const times = Array.from({ length: 48 }, (_, i) => firstHour / 1000 + i * 3600)
const raw64 = Array.from({ length: 64 }, () => ({ hourly: { time: times, cloud_cover: times.map(() => 30) } }))

function flatGrid(home, { west = 0, east = 0, south, north, shift = 0 } = {}) {
  const points = gridPoints(home).map((point, i) => ({
    ...point,
    clouds: Array.from({ length: 48 }, () => (south === undefined ? (i % 8 < 4 ? west : east) : i < 32 ? south : north)),
  }))

  return { times: Array.from({ length: 48 }, (_, i) => night.start.getTime() + (i - 2) * HOUR + shift), points }
}



// POINTS

test('gridPoints gives 64 points around home', () => {
  const points = gridPoints(ST_LOUIS)

  expect(points).toHaveLength(64)
  expect(Math.max(...points.map(p => p.latitude)) - ST_LOUIS.latitude).toBeCloseTo(2.8)
})

test('the grid reaches 150 miles east and west at any latitude', () => {
  for (const home of [ST_LOUIS, { latitude: 64.8, longitude: -147.7 }, { latitude: -33.9, longitude: 151.2 }]) {
    const points = gridPoints(home)
    const east = points.reduce((far, p) => Math.max(far, milesBetween(home, { latitude: home.latitude, longitude: p.longitude })), 0)

    expect(east).toBeGreaterThan(150)
  }
})

test('grid longitudes wrap at the date line', () => {
  gridPoints({ latitude: -17.8, longitude: 179.9 }).forEach(p => {
    expect(p.longitude).toBeGreaterThanOrEqual(-180)
    expect(p.longitude).toBeLessThanOrEqual(180)
  })
})

test('gridUrl asks only for cloud cover at every point', () => {
  const url = new URL(gridUrl(gridPoints(ST_LOUIS)))

  expect(url.searchParams.get('hourly')).toBe('cloud_cover')
  expect(url.searchParams.get('latitude').split(',')).toHaveLength(64)
})

test('readGrid turns seconds into milliseconds and keeps each point’s clouds', () => {
  const grid = readGrid(raw64, gridPoints(ST_LOUIS))

  expect(grid.times[0]).toBe(firstHour)
  expect(grid.points[5].clouds[0]).toBe(30)
})



// LOADING

test('loadGrid reuses the cached grid within the hour and asks again the next hour', async () => {
  let calls = 0
  const fetcher = async () => { calls += 1; return { ok: true, json: async () => raw64 } }
  const storage = memoryStorage()

  await loadGrid(ST_LOUIS, NOW, { fetcher, storage })
  await loadGrid(ST_LOUIS, NOW + 10 * 60000, { fetcher, storage })
  await loadGrid(ST_LOUIS, NOW + 70 * 60000, { fetcher, storage })

  expect(calls).toBe(2)
})

test('loadGrid returns null when Open-Meteo fails', async () => {
  expect(await loadGrid(ST_LOUIS, NOW, { fetcher: async () => ({ ok: false, status: 429 }), storage: memoryStorage() })).toBe(null)
})

test('loadGrid returns null on a network error and rethrows an abort', async () => {
  const storage = memoryStorage()

  expect(await loadGrid(ST_LOUIS, NOW, { fetcher: async () => { throw new TypeError('offline') }, storage })).toBe(null)
  await expect(loadGrid(ST_LOUIS, NOW, { fetcher: async () => { throw new DOMException('x', 'AbortError') }, storage })).rejects.toThrow()
})

test('loadGrid carries on when storage throws', async () => {
  const storage = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
  const grid = await loadGrid(ST_LOUIS, NOW, { fetcher: async () => ({ ok: true, json: async () => raw64 }), storage })

  expect(grid.points).toHaveLength(64)
})

test('loadGrid replaces a cache saved for another home', async () => {
  let calls = 0
  const fetcher = async () => { calls += 1; return { ok: true, json: async () => raw64 } }
  const storage = memoryStorage()

  await loadGrid(ST_LOUIS, NOW, { fetcher, storage })
  await loadGrid({ ...ST_LOUIS, latitude: 40 }, NOW, { fetcher, storage })

  expect(calls).toBe(2)
})



// PLACING

test('placeClouds blends the four nearest points', () => {
  expect(placeClouds(flatGrid(ST_LOUIS, { west: 0, east: 100 }), ST_LOUIS, night)[0]).toBeCloseTo(50, 0)
})

test('placeClouds is null outside the grid', () => {
  expect(placeClouds(flatGrid(ST_LOUIS), { latitude: 45, longitude: -90.2 }, night)[0]).toBe(null)
  expect(placeClouds(flatGrid(ST_LOUIS), { latitude: 38.63, longitude: -80 }, night)[0]).toBe(null)
})

test('placeClouds gives one value per night hour and null for hours the grid lacks', () => {
  const grid = flatGrid(ST_LOUIS, { west: 20, east: 20 })
  const values = placeClouds({ ...grid, times: grid.times.slice(0, 3) }, ST_LOUIS, night)

  expect(values).toHaveLength(night.hours)
  expect(values[0]).toBe(20)
  expect(values.at(-1)).toBe(null)
})

test('placeClouds is null for an hour when a corner is missing', () => {
  const grid = flatGrid(ST_LOUIS, { west: 20, east: 20 })

  grid.points.forEach(point => { point.clouds[2] = null })

  expect(placeClouds(grid, ST_LOUIS, night)[0]).toBe(null)
})

test('placeClouds works for a home beside the date line', () => {
  const home = { latitude: -17.8, longitude: 179.9 }
  const grid = flatGrid(home, { west: 0, east: 100 })
  const step = (grid.points[7].longitude - grid.points[0].longitude + 360) % 360 / 7
  const centre = { latitude: home.latitude, longitude: ((grid.points[0].longitude + 3.5 * step + 540) % 360) - 180 }

  expect(placeClouds(grid, centre, night)[0]).toBeCloseTo(50, 0)
})

test('placeClouds blends south to north and is null just south of the grid', () => {
  const grid = flatGrid(ST_LOUIS, { south: 0, north: 100 })

  expect(placeClouds(grid, ST_LOUIS, night)[0]).toBeCloseTo(50, 0)
  expect(placeClouds(grid, { ...ST_LOUIS, latitude: ST_LOUIS.latitude - 3 }, night)[0]).toBe(null)
})

test('placeClouds still reads grid hours when the night starts at :30 or :45 local time', () => {
  for (const shift of [30 * 60000, -30 * 60000, 45 * 60000, -45 * 60000]) {
    expect(placeClouds(flatGrid(ST_LOUIS, { west: 20, east: 20, shift }), ST_LOUIS, night)[0]).toBe(20)
  }
})
