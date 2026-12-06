import { expect, test } from 'vitest'
import { FOV_MAX, FOV_MIN, camera, project, unproject } from '../../sky/dome/view.js'
import { coast, dragView, flingSpeed, isTap, keyView, pickAtCenter, zoomAt } from './gestures.js'



// KEYS

test('the left arrow turns by a twelfth of the view and wraps past north', () => {
  expect(keyView({ az: 2, alt: 30, fov: 120 }, 'ArrowLeft').az).toBeCloseTo(352, 9)
})

test('the right, up and down arrows turn by a twelfth of the view', () => {
  const view = { az: 355, alt: 85, fov: 120 }

  expect(keyView(view, 'ArrowRight').az).toBeCloseTo(5, 9)
  expect(keyView(view, 'ArrowUp').alt).toBe(90)
  expect(keyView(view, 'ArrowDown').alt).toBeCloseTo(75, 9)
})

test('plus and equals zoom in by 1.25, minus zooms out', () => {
  const view = { az: 0, alt: 30, fov: 100 }

  expect(keyView(view, '+').fov).toBeCloseTo(80, 9)
  expect(keyView(view, '=').fov).toBeCloseTo(80, 9)
  expect(keyView(view, '-').fov).toBeCloseTo(125, 9)
})

test('other keys do nothing', () => {
  expect(keyView({ az: 0, alt: 30, fov: 100 }, 'a')).toBe(null)
})



// POINTERS

test('zooming stops at the widest and the closest view', () => {
  expect(zoomAt({ az: 0, alt: 30, fov: 200 }, 4, 400, 300, 800, 600).fov).toBe(FOV_MAX)
  expect(zoomAt({ az: 0, alt: 30, fov: 0.1 }, 0.1, 400, 300, 800, 600).fov).toBe(FOV_MIN)
})

test('dragging right turns the view left by fov per pixel', () => {
  const view = dragView({ az: 180, alt: 30, fov: 100 }, 40, 20, 400)

  expect(view.az).toBeCloseTo(170, 9)
  expect(view.alt).toBeCloseTo(35, 9)
})

test('a tap moves less than 6 pixels', () => {
  expect(isTap(5.9)).toBe(true)
  expect(isTap(6)).toBe(false)
})



// ENTER

const star = (x, y, kind = 'star') => ({ x, y, r: 14, item: { kind, name: `${kind} ${x}` } })

test('Enter picks the nearest named thing and skips faint stars', () => {
  const hits = [star(205, 200, 'faint'), star(230, 200), star(180, 200)]

  expect(pickAtCenter(hits, 200, 200, 60).name).toBe('star 180')
})

test('Enter picks nothing farther than the radius', () => {
  expect(pickAtCenter([star(261, 200)], 200, 200, 60)).toBe(null)
  expect(pickAtCenter([star(259, 200)], 200, 200, 60).name).toBe('star 259')
})

test('Enter picks nothing when only faint stars are near', () => {
  expect(pickAtCenter([star(201, 200, 'faint')], 200, 200, 60)).toBe(null)
  expect(pickAtCenter([], 200, 200, 60)).toBe(null)
})



// ZOOM AT A POINT

test('zooming keeps the sky under the pointer right where it was', () => {
  for (const [px, py] of [[120, 90], [400, 300], [700, 520]]) {
    const view = { az: 200, alt: 30, fov: 90 }
    const spot = unproject(camera(view, 800, 600), px, py)
    const next = zoomAt(view, 0.5, px, py, 800, 600)
    const [x, y] = project(camera(next, 800, 600), spot)

    expect(next.fov).toBeCloseTo(45, 6)
    expect(x).toBeCloseTo(px, 0)
    expect(y).toBeCloseTo(py, 0)
  }
})

test('zooming at the middle only changes the zoom', () => {
  const view = { az: 120, alt: 20, fov: 60 }
  const next = zoomAt(view, 2, 400, 300, 800, 600)

  expect(next.az).toBeCloseTo(120, 6)
  expect(next.alt).toBeCloseTo(20, 6)
  expect(next.fov).toBeCloseTo(120, 6)
})



// COASTING

test('a fling coasts, slows down and stops', () => {
  let velocity = { x: 2, y: -1 }
  let travelled = 0
  let frames = 0

  while (velocity && frames < 1000) {
    const step = coast(velocity, 16)

    travelled += Math.hypot(step.dx, step.dy)
    velocity = step.velocity
    frames++
  }

  expect(velocity).toBeNull()
  expect(frames).toBeLessThan(200)
  expect(travelled).toBeGreaterThan(200)
  expect(travelled).toBeLessThan(1500)
})

test('the fling speed comes from the last moments of the drag', () => {
  const samples = [{ t: 0, x: 0, y: 0 }, { t: 400, x: 10, y: 0 }, { t: 450, x: 60, y: 10 }, { t: 500, x: 110, y: 20 }]

  expect(flingSpeed(samples, 500)).toEqual({ x: 1, y: 0.2 })
  expect(flingSpeed(samples, 700)).toBeNull()
  expect(flingSpeed([{ t: 0, x: 0, y: 0 }], 0)).toBeNull()
})
