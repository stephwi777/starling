import { expect, test } from 'vitest'
import { camera, direction, project } from './view.js'
import { nearHeight, PINES } from './horizon.js'
import { groundShapes, horizonCap, pineShapes } from './groundShapes.js'



// HORIZON CAP

test('looking straight down, the ground fills a circle around the middle', () => {
  const cam = camera({ az: 0, alt: -90, fov: 120 }, 400, 800)
  const cap = horizonCap(cam)

  expect(cap.inside).toBe(true)
  expect(cap.x).toBeCloseTo(200, 6)
  expect(cap.y).toBeCloseTo(400, 6)
  expect(cap.r).toBeCloseTo(2 * cam.scale, 6)
})

test('the horizon passes exactly along the circle’s edge, and looking up the ground is outside it', () => {
  for (const view of [{ az: 30, alt: 25, fov: 90 }, { az: 200, alt: 80, fov: 160 }, { az: 90, alt: -20, fov: 60 }]) {
    const cam = camera(view, 400, 800)
    const cap = horizonCap(cam)

    for (const az of [view.az - 20, view.az, view.az + 25]) {
      const p = project(cam, direction(az, 0))

      expect(Math.hypot(p[0] - cap.x, p[1] - cap.y), `${view.alt} ${az}`).toBeCloseTo(cap.r, 3)
    }

    expect(cap.inside).toBe(view.alt < 0)
  }
})



// PINES

test('every pine is drawn whole, its tip above its trunk', () => {
  const cam = camera({ az: 150, alt: 3, fov: 40 }, 800, 600)
  const pines = pineShapes(cam).filter(shape => shape.some(([x, y]) => x >= 0 && x <= 800 && y >= 0 && y <= 600))
  const shown = PINES.filter(pine => Math.abs(pine.az - 150) < 25)

  expect(pines.length).toBe(shown.length)

  for (const shape of pines) {
    const ys = shape.map(([, y]) => y)

    expect(shape.length).toBeGreaterThan(10)
    expect(Math.min(...ys)).toBeLessThan(Math.max(...ys) - 20)
  }
})

test('a pine’s tip reaches its full height above the hill', () => {
  const cam = camera({ az: 150, alt: 3, fov: 40 }, 800, 600)
  const pine = PINES.find(one => one.az === 150)
  const tip = project(cam, direction(150, nearHeight(150) - 0.3 + pine.h))
  const shape = pineShapes(cam).find(one => one.some(([x]) => Math.abs(x - tip[0]) < 1))

  expect(Math.min(...shape.map(([, y]) => y))).toBeCloseTo(tip[1], 3)
})



// BANDS

test('looking at the horizon gives far and near hill bands and the ground cap', () => {
  const view = { az: 180, alt: 10, fov: 90 }
  const shapes = groundShapes(camera(view, 800, 600), view)

  expect(shapes.far.length).toBeGreaterThan(0)
  expect(shapes.near.length).toBeGreaterThan(0)
  expect(shapes.near.every(polygon => polygon.length >= 4)).toBe(true)
  expect(shapes.cap.inside).toBe(false)
})
