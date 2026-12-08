import { expect, test } from 'vitest'
import { observerFor } from '../night.js'
import { algolEvents } from './algolEvents.js'
import { monthBounds } from './skyTools.js'



// HELPERS

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }

function month(year, number) {
  const { start, end } = monthBounds(year, number, KC.timeZone)

  return algolEvents(start, end, KC, observerFor(KC))
}



// TESTS

test('December 2026 minima match the published list (Dec 2 05:07, Dec 5 01:56, Dec 25 03:38 UT)', () => {
  const events = month(2026, 12)
  const near = iso => events.some(event => Math.abs(event.date - new Date(iso)) < 30 * 60 * 1000)

  expect(near('2026-12-02T05:07:00Z')).toBe(true)
  expect(near('2026-12-05T01:56:00Z')).toBe(true)
  expect(near('2026-12-25T03:38:00Z')).toBe(true)
  expect(events.length).toBeGreaterThanOrEqual(2)
  expect(events.length).toBeLessThanOrEqual(8)
})

test('an Algol minimum sits on its evening and reads plainly', () => {
  const event = month(2026, 12).find(item => Math.abs(item.date - new Date('2026-12-02T05:07:00Z')) < 30 * 60 * 1000)

  expect(event).toMatchObject({ day: '2026-12-01', time: '11:07pm', kinds: ['algol'], group: 'deep', icon: 'algol', name: 'Algol at its dimmest', short: 'Algol dims', tiny: 'Algol dims' })
  expect(event.note).toBe('Algol, the Demon Star, fades to a third of its usual brightness for a few hours, then brightens again.')
  expect(event.rows.map(([label]) => label)).toEqual(['Best seen', 'Look'])
})
