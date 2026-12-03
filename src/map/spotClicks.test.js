import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { spotClicks } from './spotClicks.js'



// HELPERS

let opened

beforeEach(() => {
  vi.useFakeTimers()
  opened = []
})

afterEach(() => {
  vi.useRealTimers()
})

const clicks = () => spotClicks(where => opened.push(where))



// CLICKS

test('a single click opens the spot a moment later', () => {
  const map = clicks()

  map.click('here')
  expect(opened).toEqual([])
  vi.advanceTimersByTime(300)
  expect(opened).toEqual(['here'])
})

test('a double-click zooms and opens nothing', () => {
  const map = clicks()

  map.click('here')
  vi.advanceTimersByTime(120)
  map.click('here')
  map.doubleClick()
  vi.advanceTimersByTime(600)
  expect(opened).toEqual([])
})

test('the click that closes the Layers card opens nothing, but the next one does', () => {
  const map = clicks()

  map.skip()
  map.click('closing')
  vi.advanceTimersByTime(600)
  map.click('later')
  vi.advanceTimersByTime(300)
  expect(opened).toEqual(['later'])
})

test('a skip only covers the click that follows it straight away', () => {
  const map = clicks()

  map.skip()
  vi.advanceTimersByTime(2000)
  map.click('later')
  vi.advanceTimersByTime(300)
  expect(opened).toEqual(['later'])
})

test('leaving the page cancels a waiting click', () => {
  const map = clicks()

  map.click('here')
  map.stop()
  vi.advanceTimersByTime(600)
  expect(opened).toEqual([])
})
