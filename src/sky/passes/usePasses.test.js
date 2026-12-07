import { expect, test } from 'vitest'
import { findPasses } from './passSearch.js'
import { isUrgent, knownPasses, orbitsDue, searchFrom, searchPasses, withClouds } from './usePasses.js'
import saved from './fixtures/orbits.json'



// HELPERS

function raw(cover) {
  return { utc_offset_seconds: -21600, hourly: { time: ['2026-12-03T17:00', '2026-12-03T18:00', '2026-12-03T19:00'], cloud_cover: cover } }
}

const HOUR = 60 * 60 * 1000
const KANSAS_CITY = { latitude: 39.1, longitude: -94.58 }

const PASSES = [
  { id: 'one', peak: new Date('2026-12-04T00:15:20Z') },
  { id: 'two', peak: new Date('2026-12-04T00:55:00Z') },
]



// CLOUDS

test('a pass is cloudy when cloud cover at its hour is 60% or more', () => {
  const marked = withClouds(PASSES, raw([10, 60, 59]))

  expect(marked.map(pass => pass.cloudy)).toEqual([true, false])
  expect(marked.map(pass => pass.cover)).toEqual([60, 59])
})

test('no forecast means we don’t know', () => {
  expect(withClouds(PASSES, null).every(pass => pass.cloudy === null)).toBe(true)
})

test('a pass past the end of the forecast gets no cloud note', () => {
  expect(withClouds([{ id: 'late', peak: new Date('2026-12-09T00:00:00Z') }], raw([90, 90, 90]))[0].cloudy).toBe(null)
})



// TIMING

test('the search starts half an hour before the hour, so a pass under way keeps its real start', () => {
  expect(searchFrom(new Date('2026-12-11T12:38:30Z')).toISOString()).toBe('2026-12-11T11:30:00.000Z')
})

test('the clock ticks fast only near or during a pass', () => {
  const now = new Date('2026-12-04T00:05:00Z')
  const soon = { start: new Date('2026-12-04T00:12:10Z'), end: new Date('2026-12-04T00:18:00Z') }
  const later = { start: new Date('2026-12-04T02:12:10Z'), end: new Date('2026-12-04T02:18:00Z') }

  expect(isUrgent([soon], now)).toBe(true)
  expect(isUrgent([later], now)).toBe(false)
  expect(isUrgent([soon], new Date('2026-12-04T00:15:00Z'))).toBe(true)
})



// SEARCH

test('the pass search is done once per place and hour, then remembered, with the same answer as before', () => {
  const orbits = { iss: saved.iss, tiangong: saved.tiangong, hubble: saved.hubble }
  const hour = Math.floor(saved.fetchedAt / HOUR)

  expect(knownPasses(orbits, KANSAS_CITY, hour)).toBe(null)

  const found = searchPasses(orbits, KANSAS_CITY, hour)

  expect(found).toEqual(findPasses(orbits, KANSAS_CITY, searchFrom(new Date(hour * HOUR)), 7))
  expect(knownPasses(orbits, KANSAS_CITY, hour)).toBe(found)
  expect(knownPasses(orbits, KANSAS_CITY, hour + 1)).toBe(null)
  expect(knownPasses(orbits, { latitude: 51.5, longitude: -0.1 }, hour)).toBe(null)
  expect(knownPasses({ ...orbits }, KANSAS_CITY, hour)).toBe(null)
})

test('with no orbits at all there is nothing to search, so the answer is ready and empty', () => {
  expect(knownPasses({ iss: null, tiangong: null, hubble: null }, KANSAS_CITY, 5)).toEqual([])
})



// FRESH ORBITS

test('orbits load right away the first time', () => {
  expect(orbitsDue({ status: 'loading', fetchedAt: null, askedAt: 0, now: Date.UTC(2026, 11, 6) })).toBe(true)
})

test('a tab left open fetches new orbits once they are half a day old, but asks at most every 3 hours', () => {
  const now = Date.UTC(2026, 11, 6, 12)

  expect(orbitsDue({ status: 'ready', fetchedAt: now - 11 * HOUR, askedAt: now - 11 * HOUR, now })).toBe(false)
  expect(orbitsDue({ status: 'ready', fetchedAt: now - 13 * HOUR, askedAt: now - 13 * HOUR, now })).toBe(true)
  expect(orbitsDue({ status: 'ready', fetchedAt: now - 13 * HOUR, askedAt: now - 2 * HOUR, now })).toBe(false)
  expect(orbitsDue({ status: 'failed', fetchedAt: null, askedAt: now - 2 * HOUR, now })).toBe(false)
  expect(orbitsDue({ status: 'failed', fetchedAt: null, askedAt: now - 3 * HOUR, now })).toBe(true)
})

test('orbits older than 3 days are re-checked right away so the few-minutes-off note shows', () => {
  const now = Date.UTC(2026, 11, 6, 12)

  expect(orbitsDue({ status: 'ready', fetchedAt: now - 73 * HOUR, askedAt: now - HOUR, now })).toBe(true)
  expect(orbitsDue({ status: 'stale', fetchedAt: now - 73 * HOUR, askedAt: now - HOUR, now })).toBe(false)
})
