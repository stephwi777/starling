import { range } from 'd3-array'
import { expect, test } from 'vitest'
import { toGrid } from './auroraGrid.js'
import { viewLines } from './auroraLines.js'



// HELPERS

function band(from, to, lons = range(0, 360)) {
  return toGrid({ coordinates: lons.flatMap(lon => range(from, to + 1).map(lat => [lon, lat, 20])) })
}



// LINES

test('lines sit 8° and 13° on the equator side of the ring', () => {
  const lines = viewLines(band(60, 70), 1)

  expect(lines.eyesAt(-94.6)).toBeCloseTo(52, 5)
  expect(lines.cameraAt(-94.6)).toBeCloseTo(47, 5)
  expect(lines.eyesAt(180)).toBe(lines.eyesAt(-180))
})

test('southern lines mirror the northern ones', () => {
  const lines = viewLines(band(-70, -60), -1)

  expect(lines.eyesAt(147)).toBeCloseTo(52, 5)
  expect(lines.eyes.coordinates[0][1]).toBeCloseTo(-52, 5)
  expect(lines.camera.coordinates[0][1]).toBeCloseTo(-47, 5)
})

test('no aurora anywhere puts the lines far up north', () => {
  expect(viewLines(toGrid({ coordinates: [] }), 1).eyesAt(0)).toBe(72)
})

test('a gap in the ring is bridged, not dropped', () => {
  expect(viewLines(band(60, 70, range(180, 360)), 1).eyesAt(90)).toBeCloseTo(52, 0)
})
