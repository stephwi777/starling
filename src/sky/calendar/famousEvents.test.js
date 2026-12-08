import { expect, test } from 'vitest'
import { DEEP_SKY } from '../catalog/deepSky.js'
import { STARS } from '../catalog/stars.js'
import { observerFor } from '../night.js'
import { FAMOUS, famousEvents } from './famousEvents.js'
import { monthBounds } from './skyTools.js'



// HELPERS

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }
const SYDNEY = { name: 'Sydney', latitude: -33.87, longitude: 151.21, timeZone: 'Australia/Sydney', country: 'AU' }

function month(year, number, place = KC) {
  const { start, end } = monthBounds(year, number, place.timeZone)

  return famousEvents(start, end, place, observerFor(place))
}

const year = (place = KC) => Array.from({ length: 12 }, (_, i) => month(2027, i + 1, place))



// TESTS

test('every famous sight is in the catalog', () => {
  const ids = [...STARS, ...DEEP_SKY].map(object => object.id)

  expect(FAMOUS.filter(id => !ids.includes(id))).toEqual([])
})

test('the Christmas Tree Cluster is well placed around New Year', () => {
  const tree = [...month(2026, 12), ...month(2027, 1)].find(event => event.subjects[0].key === 'famous:NGC2264')

  expect(tree.day >= '2026-12-20' && tree.day <= '2027-01-10').toBe(true)
  expect(tree).toMatchObject({ kinds: ['famous'], group: 'deep', icon: 'sky:NGC2264', name: 'Christmas Tree Cluster is well placed', time: 'Around midnight' })
})

test('the Large Magellanic Cloud is a southern sight', () => {
  const north = year().flat().find(event => event.subjects[0].key === 'famous:LMC')
  const south = year(SYDNEY).flat().find(event => event.subjects[0].key === 'famous:LMC')

  expect(north).toMatchObject({ here: false, where: 'Best seen from the Southern Hemisphere.' })
  expect(south.here).toBe(true)
})

test('each famous sight comes at most once a year, at most five in a month', () => {
  const months = year()
  const keys = months.flat().map(event => event.subjects[0].key)

  expect(new Set(keys).size).toBe(keys.length)
  expect(keys.length).toBeGreaterThan(FAMOUS.length - 3)
  expect(months.every(events => events.length <= 5)).toBe(true)
  expect(months.flat().every(event => event.tiny.length <= 20)).toBe(true)
})
