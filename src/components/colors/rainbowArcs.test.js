import { expect, test } from 'vitest'
import { arcPath, bands, swing } from './rainbowArcs.js'



// ARCS

test('an arc is the top half of a circle', () => {
  expect(arcPath(0, 10, 5)).toBe('M-5 10 A5 5 0 0 1 5 10')
})

test('six bands step inward by one band width', () => {
  expect(bands(600, 11)).toEqual([600, 589, 578, 567, 556, 545])
})



// SCROLL

test('the rainbow swings down and fades as the page scrolls, then stops', () => {
  expect(swing(0)).toEqual({ angle: 45, opacity: 1 })
  expect(swing(400)).toEqual({ angle: 59, opacity: 0.625 })
  expect(swing(1600)).toEqual({ angle: 73, opacity: 0.25 })
})
