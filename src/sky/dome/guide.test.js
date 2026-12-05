import { test, expect } from 'vitest'
import { guideWords, isFound, arrowSpot, ARROW_TOP } from './guide.js'
import { camera, direction } from './view.js'

const view = { az: 90, alt: 20, fov: 38, roll: 0 }

test('guide words in fists', () => {
  expect(guideWords(view, direction(70, 40))).toBe('Turn left about 2 fists and tilt up about 2 fists.')
  expect(guideWords(view, direction(95, 20))).toBe('Turn right a little.')
  expect(guideWords(view, direction(280, 20))).toBe('Turn around.')
  expect(guideWords(view, direction(95, 20), true)).toBe('Turn right a little (5°).')
})

test('within 4° it is found', () => {
  expect(isFound(view, direction(92, 22))).toBe(true)
  expect(isFound(view, direction(96, 20))).toBe(false)
})

test('no arrow when the target is on screen, an edge arrow when it is behind', () => {
  const cam = camera(view, 390, 844)
  expect(arrowSpot(cam, view, direction(92, 22), 390, 844)).toBe(null)
  const left = arrowSpot(cam, view, direction(10, 20), 390, 844)
  expect(left.x).toBeLessThan(195)
  expect(Math.abs(Math.abs(left.angle) - 180)).toBeLessThan(1)
})

test('the arrow turns with the phone', () => {
  const tipped = { ...view, roll: 90 }
  const spot = arrowSpot(camera(tipped, 390, 844), tipped, direction(10, 20), 390, 844)
  expect(Math.abs(spot.angle - 270) % 360).toBeLessThan(1)
})

test('close but not found says Almost there.', () => {
  expect(guideWords(view, direction(93, 23))).toBe('Almost there.')
})

test('near the top of the sky it never says Turn around', () => {
  expect(guideWords({ ...view, az: 180, alt: 85 }, direction(0, 88))).toBe('Tilt up a little.')
})

test('the arrow stays below the guide plate when the target is above', () => {
  const spot = arrowSpot(camera(view, 390, 844), view, direction(90, 80), 390, 844)
  expect(spot.y).toBeGreaterThanOrEqual(ARROW_TOP)
  expect(ARROW_TOP).toBeGreaterThanOrEqual(200)
  expect(Math.abs(spot.angle - 270)).toBeLessThan(1)
})
