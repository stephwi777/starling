import { expect, test } from 'vitest'
import { dragOffset, settleSheet } from './sheetDrag.js'



// DRAG OFFSET

test('a drag moves the sheet with the finger, from where it started', () => {
  expect(dragOffset({ expanded: true, moved: 120, travel: 400 })).toBe(120)
  expect(dragOffset({ expanded: false, moved: -150, travel: 400 })).toBe(250)
})

test('the sheet never goes above fully open or below its small size', () => {
  expect(dragOffset({ expanded: true, moved: -80, travel: 400 })).toBe(0)
  expect(dragOffset({ expanded: false, moved: 90, travel: 400 })).toBe(400)
})



// SETTLE

test('a slow drag settles at whichever size is closer', () => {
  expect(settleSheet({ offset: 150, speed: 0, travel: 400 })).toBe(true)
  expect(settleSheet({ offset: 250, speed: 0, travel: 400 })).toBe(false)
})

test('a quick flick goes the way it was flicked, even from near the other end', () => {
  expect(settleSheet({ offset: 60, speed: 0.8, travel: 400 })).toBe(false)
  expect(settleSheet({ offset: 340, speed: -0.8, travel: 400 })).toBe(true)
})
