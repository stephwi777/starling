import { expect, test } from 'vitest'
import { aimVectors, readingOf, smoothAim, viewFromAim } from './phoneAim.js'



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
