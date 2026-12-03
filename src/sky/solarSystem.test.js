import { expect, test } from 'vitest'
import { easeInOut, fitScale, helio, length, project, sampleOrbit, squeeze } from './solarSystem.js'



// POSITIONS

test('Earth is about 1 AU from the Sun and lies flat on the ecliptic', () => {
  const earth = helio('Earth', Date.UTC(2026, 11, 2))

  expect(length(earth)).toBeCloseTo(0.986, 2)
  expect(Math.abs(earth.z)).toBeLessThan(0.001)
})



// SQUEEZE

test('squeezing keeps the direction and shrinks far planets more than near ones', () => {
  expect(squeeze({ x: 30, y: 0, z: 0 }, 0.4).x).toBeCloseTo(30 ** 0.4, 6)
  expect(squeeze({ x: 0, y: 2, z: 0 }, 1)).toEqual({ x: 0, y: 2, z: 0 })
  expect(squeeze({ x: 0, y: 0, z: 0 }, 0.4)).toEqual({ x: 0, y: 0, z: 0 })
})



// PROJECTION

test('top-down view puts +y up the screen; edge-on puts north (+z) up', () => {
  const center = { x: 100, y: 100 }

  expect(project({ x: 0, y: 1, z: 0 }, { turn: 0, tilt: 0 }, 10, center)).toMatchObject({ x: 100, y: 90 })
  expect(project({ x: 0, y: 0, z: 1 }, { turn: 0, tilt: 90 }, 10, center).y).toBeCloseTo(90, 6)
  expect(project({ x: 1, y: 0, z: 0 }, { turn: 90, tilt: 0 }, 10, center).y).toBeCloseTo(90, 6)
})

test('nearer things get a larger depth when tilted', () => {
  const view = { turn: 0, tilt: 60 }

  expect(project({ x: 0, y: -1, z: 0 }, view, 1, { x: 0, y: 0 }).depth).toBeGreaterThan(0)
  expect(project({ x: 0, y: 1, z: 0 }, view, 1, { x: 0, y: 0 }).depth).toBeLessThan(0)
})

test('planets circle counterclockwise on screen, seen from above the north side', () => {
  const center = { x: 0, y: 0 }
  const view = { turn: 0, tilt: 0 }
  const a = project(helio('Earth', Date.UTC(2026, 11, 2)), view, 1, center)
  const b = project(helio('Earth', Date.UTC(2026, 11, 12)), view, 1, center)

  expect(a.x * b.y - a.y * b.x).toBeLessThan(0)
})



// ORBITS

test('an orbit sample closes on itself after one year', () => {
  const points = sampleOrbit({ name: 'Mars', years: 1.8808 }, Date.UTC(2026, 0, 1))
  const gap = length({ x: points[0].x - points[179].x, y: points[0].y - points[179].y, z: 0 })

  expect(points).toHaveLength(180)
  expect(gap).toBeLessThan(0.1)
})



// FIT

test('the squeezed system fits the panel, and real distances fit too', () => {
  const squeezed = fitScale({ width: 800, height: 500, tilt: 28, zoom: 1, power: 0.4, showPluto: false })
  const real = fitScale({ width: 800, height: 500, tilt: 28, zoom: 1, power: 1, showPluto: true })

  expect(30.5 ** 0.4 * squeezed).toBeLessThanOrEqual(800 / 2 - 40)
  expect(49.5 * real).toBeLessThanOrEqual(800 / 2 - 40)
})



// EASING

test('easing starts, crosses the middle and ends where it should', () => {
  expect([easeInOut(0), easeInOut(0.5), easeInOut(1)]).toEqual([0, 0.5, 1])
})
