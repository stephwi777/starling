import { expect, test } from 'vitest'
import { camera, direction, project } from './view.js'
import { cardLift, coveredBySheet, pickFov } from './placement.js'



// CARD LIFT

test('the lifted object lands at 22% of the height on portrait, landscape and zoomed screens', () => {
  for (const [width, height] of [[375, 812], [740, 360], [667, 375], [640, 400]]) {
    for (const fov of [30, 84, 118]) {
      const target = { az: 200, alt: 40 }
      const alt = cardLift(target.alt, fov, width, height)
      const point = project(camera({ az: target.az, alt, fov }, width, height), direction(target.az, target.alt))

      expect(point[1], `${width}x${height} fov ${fov}`).toBeCloseTo(0.22 * height, 0)
    }
  }
})



// TAP UNDER THE SHEET

test('a tapped object under the sheet top, or off screen, needs lifting', () => {
  expect(coveredBySheet([100, 500], 812)).toBe(true)
  expect(coveredBySheet([100, 200], 812)).toBe(false)
  expect(coveredBySheet(null, 812)).toBe(true)
})



// FIND ZOOM

test('picking a deep object zooms in to at most 50°, other picks keep the zoom', () => {
  expect(pickFov({ kind: 'deep' }, 118)).toBe(50)
  expect(pickFov({ kind: 'deep' }, 20)).toBe(20)
  expect(pickFov({ kind: 'body' }, 118)).toBe(118)
})
