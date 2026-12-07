import { expect, test } from 'vitest'
import { cometsDue } from './useComets.js'



// HELPERS

const HOUR = 60 * 60 * 1000
const LOADED = Date.UTC(2026, 11, 7, 20)



// TESTS

test('the comet list loads the first time it is needed', () => {
  expect(cometsDue(null, LOADED)).toBe(true)
})

test('coming back to the tab the same day doesn’t load it again', () => {
  expect(cometsDue(LOADED, LOADED + 3 * HOUR)).toBe(false)
})

test('a tab left open overnight gets a fresh comet list after a day', () => {
  expect(cometsDue(LOADED, LOADED + 24 * HOUR)).toBe(true)
})
