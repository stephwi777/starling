import { expect, test } from 'vitest'
import { nearestPlanet, tapAction, wheelZoom } from './modelInput.js'



// TAP

test('a press that barely moved picks the planet it started on, and the knot zooms in', () => {
  expect(tapAction('Jupiter', 2)).toEqual({ pick: 'Jupiter' })
  expect(tapAction('knot', 0)).toEqual({ zoom: 5 })
})

test('a drag, or a press that started on empty sky, picks nothing', () => {
  expect(tapAction('Jupiter', 10)).toBeNull()
  expect(tapAction(undefined, 0)).toBeNull()
})


test('a tap goes to the planet nearest to it, even inside a bigger planet’s reach', () => {
  const spots = [{ name: 'Earth', x: 100, y: 100, size: 26 }, { name: 'Venus', x: 130, y: 100, size: 10 }]

  expect(nearestPlanet(spots, { x: 128, y: 100 })).toBe('Venus')
  expect(nearestPlanet(spots, { x: 100, y: 100 })).toBe('Earth')
  expect(nearestPlanet([...spots].reverse(), { x: 128, y: 100 })).toBe('Venus')
})

test('a tap close to a small planet still counts, and a tap on empty sky picks nothing', () => {
  const spots = [{ name: 'Mercury', x: 100, y: 100, size: 6 }]

  expect(nearestPlanet(spots, { x: 122, y: 100 })).toBe('Mercury')
  expect(nearestPlanet(spots, { x: 140, y: 100 })).toBeNull()
})

test('a slightly shaky tap still counts as a tap', () => {
  expect(tapAction('Jupiter', 8)).toEqual({ pick: 'Jupiter' })
})



// WHEEL

test('a trackpad flick of many small steps zooms gently, not all the way in', () => {
  let zoom = 1
  for (let i = 0; i < 40; i += 1) zoom = wheelZoom(zoom, -4, 0)

  expect(zoom).toBeGreaterThan(1.3)
  expect(zoom).toBeLessThan(1.8)
})

test('one mouse notch zooms about a quarter, the same in pixels or lines, and sideways swipes do nothing', () => {
  expect(wheelZoom(1, -100, 0)).toBeGreaterThan(1.25)
  expect(wheelZoom(1, -100, 0)).toBeLessThan(1.35)
  expect(wheelZoom(1, -3, 1)).toBeCloseTo(wheelZoom(1, -48, 0))
  expect(wheelZoom(1, 100, 0)).toBeLessThan(1)
  expect(wheelZoom(2, 0, 0)).toBe(2)
})

test('wheel zoom stays between 0.6 and 60', () => {
  expect(wheelZoom(59, -10000, 0)).toBe(60)
  expect(wheelZoom(0.7, 10000, 0)).toBe(0.6)
})
