import { expect, test } from 'vitest'
import { FOV_MAX, FOV_MIN } from '../../sky/dome/view.js'
import { dragView, isTap, keyView, pickAtCenter, pinchView, wheelView } from './gestures.js'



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

test('pinching out stops at the widest view', () => {
  expect(pinchView({ az: 0, alt: 30, fov: 200 }, 200, 50).fov).toBe(FOV_MAX)
})

test('pinching in narrows the view by the change in finger distance', () => {
  expect(pinchView({ az: 0, alt: 30, fov: 100 }, 100, 200).fov).toBeCloseTo(50, 9)
  expect(pinchView({ az: 0, alt: 30, fov: 0.1 }, 100, 1000).fov).toBe(FOV_MIN)
})

test('dragging right turns the view left by fov per pixel', () => {
  const view = dragView({ az: 180, alt: 30, fov: 100 }, 40, 20, 400)

  expect(view.az).toBeCloseTo(170, 9)
  expect(view.alt).toBeCloseTo(35, 9)
})

test('a wheel event with no movement changes nothing', () => {
  const view = { az: 12, alt: 30, fov: 90 }

  expect(wheelView(view, 0)).toEqual(view)
})

test('the wheel zooms by exp(deltaY × 0.0012)', () => {
  expect(wheelView({ az: 12, alt: 30, fov: 90 }, 100).fov).toBeCloseTo(90 * Math.exp(0.12), 9)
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
