import { expect, test } from 'vitest'
import { observerFor } from '../night.js'
import { fullMoonName, moonEvents } from './moonEvents.js'
import { monthBounds } from './skyTools.js'



// HELPERS

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }
const OSLO = { name: 'Oslo', latitude: 59.91, longitude: 10.75, timeZone: 'Europe/Oslo', country: 'NO' }
const SYDNEY = { name: 'Sydney', latitude: -33.87, longitude: 151.21, timeZone: 'Australia/Sydney', country: 'AU' }

function month(year, number, place = KC) {
  const { start, end } = monthBounds(year, number, place.timeZone)

  return moonEvents(start, end, place, observerFor(place))
}

const find = (events, kind) => events.filter(event => event.kinds.includes(kind))



// TESTS

test('December 2026 has a New Moon and a full Cold supermoon', () => {
  const events = month(2026, 12)
  const [full] = find(events, 'full-moon')
  const [fresh] = find(events, 'new-moon')

  expect(fresh).toMatchObject({ day: '2026-12-08', time: '6:53pm', name: 'New Moon' })
  expect(full).toMatchObject({ day: '2026-12-23', time: '7:29pm', short: 'Cold Moon', name: 'Full Cold Moon', tags: ['Supermoon', 'Biggest of 2026'] })
  expect(full.kinds).toEqual(['full-moon', 'supermoon'])
  expect(full.here).toBe(true)
})

test('the second full Moon in a month is a Blue Moon', () => {
  const fulls = find(month(2026, 5), 'full-moon')

  expect(fulls.map(event => event.day)).toEqual(['2026-05-01', '2026-05-31'])
  expect(fulls[1].kinds).toContain('blue-moon')
  expect(fulls[0].kinds).not.toContain('blue-moon')
})

test('quarters, closest and farthest, and node crossings are their own kinds', () => {
  const events = month(2026, 12)

  expect(find(events, 'quarter-moon').map(event => event.short)).toEqual(['Last quarter', 'First quarter', 'Last quarter'])
  expect(find(events, 'moon-distance').map(event => event.short)).toEqual(['Moon farthest', 'Moon closest'])
  expect(find(events, 'moon-node').length).toBeGreaterThan(0)
})

test('the full Moon nearest the September equinox is the Harvest Moon, then the Hunter’s Moon', () => {
  const september = find(month(2026, 9), 'full-moon')[0]
  const october = find(month(2026, 10), 'full-moon')[0]

  expect(fullMoonName(september.date, KC)).toBe('Harvest')
  expect(fullMoonName(october.date, KC)).toBe('Hunter’s')
})

test('southern places get no northern Moon names', () => {
  expect(find(month(2026, 12, SYDNEY), 'full-moon')[0].short).toBe('Full Moon')
})



// CARD WORDING

const year2027 = Array.from({ length: 12 }, (_, i) => month(2027, i + 1)).flat()

test('phase times are not repeated in the rows', () => {
  const labels = new Set(year2027.flatMap(event => event.rows.map(([label]) => label)))

  expect(labels.has('Full at')).toBe(false)
  expect(labels.has('New at')).toBe(false)
  expect(labels.has('Exact at')).toBe(false)
})

test('a supermoon says so on phones and drops Full from its chip', () => {
  const superFull = year2027.find(event => event.kinds.includes('supermoon') && !event.kinds.includes('blue-moon'))

  expect(superFull.tiny).toBe('Super\u00admoon')
  expect(superFull.short).toBe(superFull.name.replace('Full ', ''))
})



// DARK NIGHTS

test('December 2026 New Moon shades the dark nights around it', () => {
  const [fresh] = find(month(2026, 12), 'new-moon')

  expect(fresh.range.shade).toBe('dark')
  expect(fresh.range.from <= '2026-12-03').toBe(true)
  expect(fresh.range.to >= '2026-12-13').toBe(true)
  expect(fresh.range.strength['2026-12-08']).toBeGreaterThan(0.9)
  expect(fresh.range.strength['2026-12-23']).toBeUndefined()
  expect(Math.max(...Object.values(fresh.range.strength))).toBe(1)
  expect(fresh.note).toContain('the dark nights around it are shaded, darker on darker nights')
})

test('nights farther from the New Moon are shaded lighter', () => {
  const [fresh] = find(month(2026, 12), 'new-moon')

  expect(fresh.range.strength[fresh.range.from]).toBeLessThan(fresh.range.strength['2026-12-08'])
  expect(fresh.range.strength[fresh.range.to]).toBeLessThan(fresh.range.strength['2026-12-08'])
})

test('no dark-night range where summer nights never get dark', () => {
  const [fresh] = find(month(2026, 6, OSLO), 'new-moon')

  expect(fresh.range).toBeUndefined()
  expect(fresh.note).not.toContain('shaded')
})



// SUPERMOONS

test('the 2026 supermoons are January 3, November 24 and December 24', () => {
  const supers = Array.from({ length: 12 }, (_, i) => find(month(2026, i + 1), 'supermoon')).flat()

  expect(supers.map(event => event.day)).toEqual(['2026-01-03', '2026-11-24', '2026-12-23'])
})

test('the closest full Moon of the year is tagged the biggest', () => {
  const fulls = Array.from({ length: 12 }, (_, i) => find(month(2026, i + 1), 'full-moon')).flat()
  const biggest = fulls.filter(event => event.tags.includes('Biggest of 2026'))

  expect(biggest.map(event => event.day)).toEqual(['2026-12-23'])
})

