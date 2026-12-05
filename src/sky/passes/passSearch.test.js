import { Body, Equator, Horizon, Observer } from 'astronomy-engine'
import { expect, test } from 'vitest'
import { findPasses } from './passSearch.js'
import saved from './fixtures/orbits.json'



// HELPERS

const KANSAS_CITY = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago' }
const OSLO = { name: 'Oslo', latitude: 59.91, longitude: 10.75, timeZone: 'Europe/Oslo' }
const FROM = new Date(saved.fetchedAt)
const passes = findPasses(saved, KANSAS_CITY, FROM, 10)

function sunAlt(date, place) {
  const observer = new Observer(place.latitude, place.longitude, 0)
  const sun = Equator(Body.Sun, date, observer, true, true)

  return Horizon(date, observer, sun.ra, sun.dec, 'normal').altitude
}



// HEAVENS-ABOVE

const REFERENCE = [
  { station: 'iss', start: '2026-12-03T23:54:10Z', peak: '2026-12-03T23:56:26Z', end: '2026-12-03T23:58:41Z', alt: 17, mag: -0.6 },
  { station: 'iss', start: '2026-12-09T12:36:05Z', peak: '2026-12-09T12:38:05Z', end: '2026-12-09T12:40:05Z', alt: 15, mag: -0.5 },
  { station: 'iss', start: '2026-12-11T12:34:58Z', peak: '2026-12-11T12:38:11Z', end: '2026-12-11T12:41:24Z', alt: 45, mag: -2.5 },
  { station: 'iss', start: '2026-12-12T11:47:16Z', peak: '2026-12-12T11:50:05Z', end: '2026-12-12T11:52:53Z', alt: 25, mag: -1.5 },
  { station: 'tiangong', start: '2026-12-12T00:48:48Z', peak: '2026-12-12T00:49:26Z', end: '2026-12-12T00:49:26Z', alt: 13, mag: 0.5 },
  { station: 'tiangong', start: '2026-12-13T01:25:27Z', peak: '2026-12-13T01:25:48Z', end: '2026-12-13T01:25:48Z', alt: 12, mag: 1.1 },
]

test.each(REFERENCE)('finds the $station pass Heavens-Above lists at $start', reference => {
  const pass = passes.find(each => each.station === reference.station && Math.abs(each.start - Date.parse(reference.start)) < 5 * 60 * 1000)

  expect(pass).toBeDefined()
  expect(Math.abs(pass.start - Date.parse(reference.start))).toBeLessThan(60 * 1000)
  expect(Math.abs(pass.peak - Date.parse(reference.peak))).toBeLessThan(60 * 1000)
  expect(Math.abs(pass.end - Date.parse(reference.end))).toBeLessThan(60 * 1000)
  expect(Math.abs(pass.p.alt - reference.alt)).toBeLessThan(2)
  expect(Math.abs(pass.mag - reference.mag)).toBeLessThan(0.5)
})

test('lists no station pass that Heavens-Above leaves out before its list ends', () => {
  const listEnds = Date.parse('2026-12-13T06:00:00Z')

  expect(passes.filter(pass => pass.station !== 'hubble' && pass.start < listEnds)).toHaveLength(REFERENCE.length)
})

test('a morning pass can appear partway up, coming out of Earth’s shadow', () => {
  const morning = passes.find(pass => pass.start.toISOString().startsWith('2026-12-13T11:01'))

  expect(morning.a.alt).toBeGreaterThan(12)
})



// VISIBLE

test('every pass is visible from start to end', () => {
  for (const pass of passes) {
    for (const [date, point] of [[pass.start, pass.a], [pass.peak, pass.p], [pass.end, pass.e]]) {
      expect(point.alt).toBeGreaterThanOrEqual(9.9)
      expect(sunAlt(date, KANSAS_CITY)).toBeLessThan(-6)
    }
  }
})

test('a fading pass ends in Earth’s shadow, a setting pass at 10°', () => {
  for (const pass of passes) {
    if (pass.ends === 'sets') expect(Math.abs(pass.e.alt - 10)).toBeLessThan(0.5)
    else {
      expect(pass.e.alt).toBeGreaterThan(10.5)
      expect(pass.tail.length).toBeGreaterThan(0)
    }
  }
})

test('each pass carries its path and an id', () => {
  const [first] = passes

  expect(first.id).toBe(`iss-${first.start.getTime()}`)
  expect(first.track).toHaveLength(29)
  expect(first.track[0].alt).toBeCloseTo(first.a.alt, 0)
  expect(first.p.range).toBeGreaterThan(400)
})

test('passes come sorted by start time', () => {
  expect(passes.map(pass => pass.start.getTime())).toEqual(passes.map(pass => pass.start.getTime()).sort((a, b) => a - b))
})

test('drops passes fainter than 3.5', () => {
  expect(passes.every(pass => pass.mag <= 3.5)).toBe(true)
})

test('finds nothing for Hubble or Tiangong from Oslo', () => {
  const far = findPasses(saved, OSLO, FROM, 7)

  expect(far.filter(pass => pass.station !== 'iss')).toHaveLength(0)
})

test('skips a station with no orbit', () => {
  expect(findPasses({ ...saved, iss: null }, KANSAS_CITY, FROM, 10).some(pass => pass.station === 'iss')).toBe(false)
})


test('a broken orbit is skipped instead of breaking the page', () => {
  const broken = { ...saved, iss: { ...saved.iss, ECCENTRICITY: 0.9999, MEAN_MOTION: 0.5 } }

  expect(() => findPasses(broken, KANSAS_CITY, FROM, 2)).not.toThrow()
})
