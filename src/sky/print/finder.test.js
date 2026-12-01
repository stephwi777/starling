import { expect, test } from 'vitest'
import { bestMonths, bestTonight, findTarget, whereWords } from './finder.js'
import { guessPaper } from './paper.js'
import { sameSkyTimes, spotWords, tonightPicks } from './tonightList.js'



// PLACES

const ST_LOUIS = { name: 'St. Louis', latitude: 38.63, longitude: -90.2, timeZone: 'America/Chicago' }
const SYDNEY = { name: 'Sydney', latitude: -33.87, longitude: 151.21, timeZone: 'Australia/Sydney' }
const NOV_26 = new Date(Date.UTC(2026, 10, 26, 20))



// TARGETS

test('targets are found by their label, number or name', () => {
  expect(findTarget('Andromeda Galaxy (M31)').id).toBe('M31')
  expect(findTarget('m31').id).toBe('M31')
  expect(findTarget('vega').type).toBe('star')
  expect(findTarget('Orion (constellation)').type).toBe('constellation')
  expect(findTarget('nothing like this')).toBeNull()
})



// TONIGHT

test('the Andromeda Galaxy is nearly overhead on a late November evening', () => {
  const best = bestTonight(findTarget('M31'), ST_LOUIS, NOV_26)

  expect(best.alt).toBeGreaterThan(75)
  expect(whereWords(best, ST_LOUIS.timeZone)).toMatch(/^nearly straight overhead at \d/)
})

test('an object too far south is never up', () => {
  expect(bestTonight(findTarget('Acrux'), ST_LOUIS, NOV_26)).toBeNull()
  expect(bestMonths(findTarget('Acrux'), ST_LOUIS, 2026)).toBe('Too far south to see well from here.')
})

test('seasons follow the sky', () => {
  expect(bestMonths(findTarget('M31'), ST_LOUIS, 2026)).toMatch(/Best on evenings from (August|September|October) to (November|December|January)\./)
  expect(bestMonths(findTarget('Orion (constellation)'), ST_LOUIS, 2026)).toMatch(/from (December|January) to (March|April)/)
  expect(bestMonths(findTarget('Polaris'), ST_LOUIS, 2026)).toMatch(/^Up all year/)
  expect(bestMonths(findTarget('Acrux'), SYDNEY, 2026)).toMatch(/^Up all year/)
})



// SKY SHEET

test('tonight\'s picks are grouped by gear and include the Moon when it is up', () => {
  const picks = tonightPicks(ST_LOUIS, new Date(Date.UTC(2026, 10, 27, 2)))

  expect(picks.light).toBe(false)
  expect(picks.groups[0].title).toBe('With your eyes')
  expect(picks.groups[0].items.map(item => item.name)).toContain('Moon')
  expect(picks.groups.every(group => group.items.every(item => item.alt >= 5))).toBe(true)
})

test('spots are said in compass words and fists', () => {
  expect(spotWords({ alt: 52, az: 176 })).toEqual({ where: 'South', height: '5 fists up' })
  expect(spotWords({ alt: 52, az: 176 }, true).height).toBe('5 fists up · 52°')
  expect(spotWords({ alt: 85, az: 10 }).where).toBe('Overhead')
})

test('the same sky comes back an hour earlier every two weeks', () => {
  const [before, now, after] = sameSkyTimes(new Date(Date.UTC(2026, 10, 27, 2)))

  expect(now.toISOString()).toBe('2026-11-27T02:00:00.000Z')
  expect(before.toISOString()).toBe('2026-11-12T03:00:00.000Z')
  expect(after.toISOString()).toBe('2026-12-12T01:00:00.000Z')
})



// PAPER

test('letter paper for North America, A4 elsewhere', () => {
  expect(guessPaper('en-US')).toBe('letter')
  expect(guessPaper('fr-CA')).toBe('letter')
  expect(guessPaper('en-GB')).toBe('a4')
  expect(guessPaper('de')).toBe('a4')
  expect(guessPaper('en')).toBe('letter')
})
