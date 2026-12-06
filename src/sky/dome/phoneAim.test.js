import { expect, test } from 'vitest'
import { aimVectors, readingOf, smoothAim, viewFromAim, fusedReading, settleYaw, yawGap, YAW_SETTLE, QUICK_SETTLE } from './phoneAim.js'



// FIXTURES

const upright = { alpha: 0, beta: 90, gamma: 0, heading: 0, accuracy: null }



// AIM

test('a phone held upright facing north looks north at the horizon, level', () => {
  const view = viewFromAim(aimVectors(upright, 0), 38)
  expect(view.az).toBeCloseTo(0, 6)
  expect(view.alt).toBeCloseTo(0, 6)
  expect(view.roll).toBeCloseTo(0, 6)
})

test('a heading of 90 looks east', () => {
  expect(viewFromAim(aimVectors({ ...upright, heading: 90 }, 0), 38).az).toBeCloseTo(90, 6)
})

test('tilting the top back 30° looks 30° up', () => {
  expect(viewFromAim(aimVectors({ ...upright, beta: 120 }, 0), 38).alt).toBeCloseTo(30, 6)
})

test('a phone lying flat, screen up, looks straight down and keeps a finite az', () => {
  const view = viewFromAim(aimVectors({ ...upright, beta: 0, heading: 120 }, 0), 38)
  expect(view.alt).toBeCloseTo(-90, 6)
  expect(Number.isFinite(view.az)).toBe(true)
  expect(Number.isFinite(view.roll)).toBe(true)
})

test('landscape keeps the horizon level', () => {
  const view = viewFromAim(aimVectors({ alpha: 0, beta: 0, gamma: -90, heading: 0, accuracy: null }, 90), 38)
  expect(view.alt).toBeCloseTo(0, 4)
  expect(Math.abs(view.roll)).toBeLessThan(0.01)
})

test('declination turns the view east by that much', () => {
  expect(viewFromAim(aimVectors(upright, 0, 15), 38).az).toBeCloseTo(15, 6)
})



// SMOOTHING

test('smoothing from 359° to 1° goes through north, not south', () => {
  const from = aimVectors({ ...upright, heading: 359 }, 0)
  const to = aimVectors({ ...upright, heading: 1 }, 0)
  const az = viewFromAim(smoothAim(from, to, 0.5), 38).az
  expect(Math.min(az, 360 - az)).toBeLessThan(1.01)
})



// READING

test('readingOf prefers the iPhone compass heading', () => {
  expect(readingOf({ alpha: 10, beta: 80, gamma: 0, webkitCompassHeading: 250, webkitCompassAccuracy: 12 })).toMatchObject({ heading: 250, accuracy: 12 })
  expect(readingOf({ type: 'deviceorientationabsolute', absolute: true, alpha: 90, beta: 80, gamma: 0 }).heading).toBe(270)
  expect(readingOf({ alpha: null, beta: null, gamma: null })).toBe(null)
  expect(readingOf({ absolute: false, alpha: 30, beta: 80, gamma: 0 })).toBe(null)
})

test('readingOf ignores an iPhone heading of -1, which means unknown', () => {
  expect(readingOf({ alpha: 10, beta: 80, gamma: 0, webkitCompassHeading: -1 })).toBe(null)
  expect(readingOf({ absolute: true, alpha: 90, beta: 80, gamma: 0, webkitCompassHeading: -1 }).heading).toBe(270)
})



// COMPASS AND GYRO

test('the gyro and compass agree when their alphas match', () => {
  expect(yawGap({ alpha: 120, beta: 70, gamma: 5 }, { alpha: 120, beta: 70, gamma: 5 })).toBeCloseTo(0, 6)
})

test('yawGap finds how far the gyro frame is turned from north', () => {
  expect(yawGap({ alpha: 100, beta: 60, gamma: 10 }, { alpha: 70, beta: 60, gamma: 10 })).toBeCloseTo(30, 6)
  expect(yawGap({ alpha: 10, beta: 60, gamma: 10 }, { alpha: 350, beta: 60, gamma: 10 })).toBeCloseTo(20, 6)
})

test('yawGap stays right with the phone held straight up, where alpha and gamma trade places', () => {
  expect(yawGap({ alpha: 200, beta: 90, gamma: 40 }, { alpha: 160, beta: 90, gamma: 40 })).toBeCloseTo(40, 6)
})

test('the fused reading points where the compass does once settled', () => {
  const compass = { alpha: 100, beta: 60, gamma: 10, heading: 260, accuracy: null }
  const gyro = { alpha: 70, beta: 60, gamma: 10 }
  const fused = fusedReading(gyro, yawGap(compass, gyro), compass)

  expect(fused.heading).toBeCloseTo(260, 6)
  expect(viewFromAim(aimVectors(fused, 0), 60).az).toBeCloseTo(viewFromAim(aimVectors(compass, 0), 60).az, 6)
})

test('settleYaw starts on the compass, eases toward it while steady, and holds still while turning', () => {
  expect(settleYaw(null, 30, 0.016, false)).toBe(30)
  expect(settleYaw(0, 30, YAW_SETTLE, true)).toBeCloseTo(30 * (1 - Math.exp(-1)), 6)
  expect(settleYaw(0, 30, 1, false)).toBe(0)
  expect(settleYaw(350, 10, YAW_SETTLE, true)).toBeCloseTo(350 + 20 * (1 - Math.exp(-1)), 6)
})

test('a compass that wanders by 20° moves the view only a little in one frame', () => {
  expect(settleYaw(0, 20, 1 / 60, true)).toBeLessThan(0.1)
})

test('after the compass has finished settling, the view catches up quickly instead of sliding for seconds', () => {
  expect(settleYaw(0, 30, QUICK_SETTLE, true, QUICK_SETTLE)).toBeCloseTo(30 * (1 - Math.exp(-1)), 6)
  expect(QUICK_SETTLE).toBeLessThan(YAW_SETTLE / 4)
})
