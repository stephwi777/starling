import { expect, test } from 'vitest'
import { refreshSlot } from './useSunData.js'



// TESTS

test('coming back to the tab within the same quarter hour keeps the Sun data it has', () => {
  expect(refreshSlot(new Date('2026-12-07T20:16:00Z'))).toBe(refreshSlot(new Date('2026-12-07T20:29:59Z')))
})

test('a new quarter hour, when NASA’s next picture is due, loads fresh Sun data', () => {
  expect(refreshSlot(new Date('2026-12-07T20:30:00Z'))).not.toBe(refreshSlot(new Date('2026-12-07T20:29:59Z')))
})
