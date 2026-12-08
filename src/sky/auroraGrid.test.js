import { range } from 'd3-array'
import { geoArea, geoContains } from 'd3-geo'
import { expect, test } from 'vitest'
import { auroraShapes, blurWrapped, estimateGrid, nightCircle, ringAt, strongest, toGrid, valueAt } from './auroraGrid.js'



// HELPERS

function spotGrid(lon, lat, value) {
  const grid = { width: 361, height: 181, values: new Float64Array(361 * 181) }
  grid.values[(lat + 90) * 361 + (lon + 180)] = value
  return grid
}



// GRID

test('NOAA’s 0–359 longitudes land on the right cells, and 180 equals −180', () => {
  const grid = toGrid({ coordinates: [[0, 65, 30], [200, 65, 12], [180, 60, 7]] })

  expect(valueAt(grid, 0, 65)).toBe(30)
  expect(valueAt(grid, -160, 65)).toBe(12)
  expect(valueAt(grid, 180, 60)).toBe(valueAt(grid, -180, 60))
  expect(valueAt(grid, 179.6, 60)).toBe(7)
})



// ESTIMATES

test('a rising Kp pushes the ring toward the equator and brightens it', () => {
  const after = strongest(estimateGrid(spotGrid(0, 70, 20), 2, 0), 1)

  expect(after.lat).toBeGreaterThanOrEqual(62)
  expect(after.lat).toBeLessThanOrEqual(68)
  expect(after.value).toBeCloseTo(20 * 1.35 ** 2, 0)
})

test('a falling Kp dims the ring but never erases it', () => {
  expect(strongest(estimateGrid(spotGrid(0, 70, 20), -3, 0), 1).value).toBeCloseTo(20 * 1.35 ** -3, 0)
})

test('the ring turns west with the clock', () => {
  const after = strongest(estimateGrid(spotGrid(0, 65, 50), 0, 2), 1)

  expect(after.lon).toBeGreaterThan(-45)
  expect(after.lon).toBeLessThan(-15)
})

test('strongest looks only in the asked hemisphere', () => {
  const grid = spotGrid(10, 65, 30)
  grid.values[(-70 + 90) * 361 + (120 + 180)] = 12

  expect(strongest(grid, 1)).toEqual({ value: 30, lon: 10, lat: 65 })
  expect(strongest(grid, -1)).toEqual({ value: 12, lon: 120, lat: -70 })
})



// RING

test('the ring at a place’s longitude runs from its equator edge to its pole edge', () => {
  const grid = toGrid({ coordinates: range(0, 360).flatMap(lon => range(64, 73).map(lat => [lon, lat, lat === 64 || lat === 72 ? 5 : 30])) })

  expect(ringAt(grid, 15.6, 1)).toEqual({ from: 65, to: 71 })
  expect(ringAt(grid, 15.6, -1)).toBeNull()
})



// SHAPES

test('the blur wraps around the date line like everywhere else', () => {
  const grid = toGrid({ coordinates: [[180, 65, 30], [0, 65, 30]] })
  const values = blurWrapped(grid)
  const at = (lon, lat) => values[(lat + 90) * 361 + lon + 180]

  for (const step of [0, 1, 2, 3]) {
    expect(at(-180 + step, 65)).toBeCloseTo(at(step, 65), 10)
    expect(at(180 - step, 65)).toBeCloseTo(at(-step, 65), 10)
  }
  expect(at(-180, 66)).toBeCloseTo(at(0, 66), 10)
})


test('globe shapes never fill the wrong side of the sphere', () => {
  const ring = toGrid({ coordinates: range(0, 360).flatMap(lon => range(60, 71).map(lat => [lon, lat, 30])) })
  const shapes = auroraShapes(ring)

  expect(shapes).toHaveLength(5)
  shapes.forEach(shape => shape.coordinates.forEach(polygon => {
    expect(geoArea({ type: 'Polygon', coordinates: polygon })).toBeLessThan(2 * Math.PI)
  }))
})

test('the night side is opposite the Sun', () => {
  const night = nightCircle(new Date('2026-12-21T12:00:00Z'))

  expect(geoContains(night, [180, 0])).toBe(true)
  expect(geoContains(night, [0, 0])).toBe(false)
})

test('aurora shapes stay on real longitudes and latitudes, so turning the globe to the seam never floods it', () => {
  const coordinates = []
  for (let lon = 0; lon < 360; lon++) for (let lat = -90; lat <= 90; lat++) coordinates.push([lon, lat, lat > 58 ? 30 : 0])
  const points = auroraShapes(toGrid({ coordinates })).flatMap(shape => shape.coordinates.flat(2))

  expect(points.every(([lon, lat]) => Math.abs(lon) <= 180 && Math.abs(lat) <= 90)).toBe(true)
})
