import { expect, test } from 'vitest'
import { camera, direction, altAzOf, project, startView, turn, unproject, zoom } from './view.js'



// PROJECTION

test('the center of the view lands in the middle of the screen', () => {
  const cam = camera({ az: 123, alt: 40, fov: 90 }, 400, 800)

  project(cam, direction(123, 40)).slice(0, 2).forEach((value, i) => expect(value).toBeCloseTo([200, 400][i], 9))
})

test('a point 90° to the right on the horizon sits 2·scale·tan(45°) right of center', () => {
  const cam = camera({ az: 0, alt: 0, fov: 90 }, 400, 800)

  expect(project(cam, direction(90, 0))[0]).toBeCloseTo(200 + 2 * cam.scale, 6)
})

test('unproject undoes project', () => {
  const cam = camera({ az: 200, alt: 70, fov: 150 }, 375, 812)
  const v = direction(240, 35)
  const [x, y] = project(cam, v)

  unproject(cam, x, y).forEach((value, i) => expect(value).toBeCloseTo(v[i], 9))
})

test('roll 0 keeps the old camera', () => {
  expect(camera({ az: 40, alt: 30, fov: 60, roll: 0 }, 400, 800)).toEqual(camera({ az: 40, alt: 30, fov: 60 }, 400, 800))
})

test('a 90° roll moves a point above the center to the right of it', () => {
  const cam = camera({ az: 0, alt: 0, fov: 60, roll: 90 }, 400, 800)
  const [x, y] = project(cam, direction(0, 10))

  expect(x).toBeGreaterThan(200)
  expect(y).toBeCloseTo(400, 6)
})

test('unproject still undoes project with roll', () => {
  const cam = camera({ az: 200, alt: 50, fov: 45, roll: -33 }, 390, 844)
  const v = direction(210, 55)
  const [x, y] = project(cam, v)

  unproject(cam, x, y).forEach((n, i) => expect(n).toBeCloseTo(v[i], 9))
})

test('looking straight up or down never gives NaN, and the point behind you is hidden', () => {
  for (const alt of [90, -90]) {
    const cam = camera({ az: 0, alt, fov: 200 }, 375, 812)

    expect(project(cam, direction(45, alt === 90 ? 10 : -10)).every(Number.isFinite)).toBe(true)
  }

  expect(project(camera({ az: 0, alt: 0, fov: 90 }, 400, 800), direction(180, 0))).toBeNull()
})

test('direction and altAzOf are inverses, with north first and east second', () => {
  expect(direction(90, 0).map(Math.abs)[1]).toBeCloseTo(1, 12)

  const { alt, az } = altAzOf(direction(300, -20))

  expect(alt).toBeCloseTo(-20, 9)
  expect(az).toBeCloseTo(300, 9)
})



// MOVING

test('dragging right turns the view toward smaller azimuth, wrapping and clamping', () => {
  expect(turn({ az: 5, alt: 0, fov: 100 }, 100, 0, 200)).toEqual({ az: 315, alt: 0, fov: 100 })
  expect(turn({ az: 0, alt: 80, fov: 100 }, 0, 100, 200).alt).toBe(90)
  expect(turn({ az: 0, alt: -80, fov: 100 }, 0, -100, 200).alt).toBe(-90)
})

test('zoom stays between 0.05° and 210°', () => {
  expect(zoom({ az: 0, alt: 0, fov: 1 }, 0.01).fov).toBe(0.05)
  expect(zoom({ az: 0, alt: 0, fov: 200 }, 5).fov).toBe(210)
})

test('the dome opens facing south in the north and north in the south', () => {
  expect(startView(38.6, true)).toEqual({ az: 180, alt: 52, fov: 84 })
  expect(startView(-33.9, false)).toEqual({ az: 0, alt: 32, fov: 118 })
})
