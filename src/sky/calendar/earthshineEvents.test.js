import { expect, test } from 'vitest'
import { observerFor } from '../night.js'
import { earthshineEvents } from './earthshineEvents.js'
import { monthBounds } from './skyTools.js'



// HELPERS

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }
const OSLO = { name: 'Oslo', latitude: 59.91, longitude: 10.75, timeZone: 'Europe/Oslo', country: 'NO' }

function month(year, number, place = KC) {
  const { start, end } = monthBounds(year, number, place.timeZone)
  const key = `${year}-${String(number).padStart(2, '0')}`

  return earthshineEvents(start, end, place, observerFor(place)).filter(event => event.day.startsWith(key))
}



// TESTS

test('December 2026 has an evening earthshine after New Moon and a morning one before it', () => {
  const events = month(2026, 12)
  const evening = events.find(event => event.time === 'Evening' && event.day > '2026-12-08' && event.day < '2026-12-20')
  const morning = events.find(event => event.time === 'Before dawn' && event.day < '2026-12-08')

  expect(evening.range.from > '2026-12-08' && evening.range.from <= '2026-12-11').toBe(true)
  expect(morning.range.to < '2026-12-08' && morning.range.to >= '2026-12-05').toBe(true)
  expect(evening.day >= evening.range.from && evening.day <= evening.range.to).toBe(true)
})

test('earthshine cards use the earthshine kind, icon and chip', () => {
  const [event] = month(2026, 12)

  expect(event).toMatchObject({ kinds: ['earthshine'], group: 'moon', icon: 'earthshine', short: 'Earthshine', tiny: 'Earthshine' })
  expect(event.note).toContain('glows softly with sunlight bounced off Earth')
  expect(event.rows.map(([label]) => label)).toEqual(['Nights', 'Best seen', 'Look'])
})

test('no earthshine where summer nights never get dark enough', () => {
  expect(month(2026, 6, OSLO)).toEqual([])
})
