import { expect, test } from 'vitest'
import { observerFor } from '../night.js'
import { sunEvents } from './seasonEvents.js'
import { SHOWERS } from '../catalog/showers.js'
import { DEFAULT_KINDS } from './kinds.js'
import { showerEvents, showerKind } from './showerEvents.js'
import { monthBounds } from './skyTools.js'



// HELPERS

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }
const SYDNEY = { name: 'Sydney', latitude: -33.87, longitude: 151.21, timeZone: 'Australia/Sydney', country: 'AU' }

function range(year, month, place = KC) {
  return monthBounds(year, month, place.timeZone)
}



// SEASONS

test('the December 2026 solstice is the longest night in the north', () => {
  const { start, end } = range(2026, 12)
  const [solstice] = sunEvents(start, end, KC).filter(event => event.kinds.includes('season'))

  expect(solstice).toMatchObject({ day: '2026-12-21', time: '2:50pm', name: 'December solstice' })
  expect(solstice.note).toMatch(/^The longest night of the year, when the Sun/)
})

test('the same solstice is the longest day in the south', () => {
  const { start, end } = range(2026, 12, SYDNEY)
  const [solstice] = sunEvents(start, end, SYDNEY).filter(event => event.kinds.includes('season'))

  expect(solstice.note).toMatch(/^The longest day of the year, when the Sun/)
})

test('Earth is closest to the Sun in early January', () => {
  const { start, end } = range(2027, 1)
  const [close] = sunEvents(start, end, KC).filter(event => event.kinds.includes('earth-distance'))

  expect(close).toMatchObject({ day: '2027-01-02', short: 'Earth closest', name: 'Earth at its closest to the Sun' })
  expect(close.rows[0][1]).toMatch(/million mi$/)
})



// SHOWERS

test('December has the Geminids as a major shower and the Ursids as a minor one', () => {
  const { start, end } = range(2026, 12)
  const showers = showerEvents(start, end, KC, observerFor(KC))

  expect(showers.map(event => [event.name, event.kinds[0], event.day, event.here])).toEqual(expect.arrayContaining([
    ['Geminids peak', 'major-shower', '2026-12-13', true],
    ['Ursids peak', 'minor-shower', '2026-12-22', true],
    ['Monocerotids peak', 'faint-shower', '2026-12-08', true],
  ]))
})

test('a shower whose radiant never rises high enough is not visible from here', () => {
  const { start, end } = range(2027, 1, SYDNEY)
  const [quadrantids] = showerEvents(start, end, SYDNEY, observerFor(SYDNEY)).filter(event => event.name === 'Quadrantids peak')

  expect(quadrantids).toMatchObject({ name: 'Quadrantids peak', short: 'Quadrantids', here: false, where: 'Best seen from the Northern Hemisphere.' })
})

test('showers spanning the new year show the right active dates', () => {
  const { start, end } = range(2027, 1)
  const [quadrantids] = showerEvents(start, end, KC, observerFor(KC))

  expect(quadrantids.rows.find(([label]) => label === 'Active')[1]).toBe('Dec 28–Jan 12')
})



// IMO WORKING LIST

test('the IMO working list is in the catalog', () => {
  const names = SHOWERS.map(shower => shower.name)
  expect(names).toEqual(expect.arrayContaining(['Alpha Centaurids', 'Gamma Ursae Minorids', 'Sigma Hydrids', 'Comae Berenicids', 'September Epsilon Perseids']))
  expect(SHOWERS.length).toBeGreaterThan(30)
})

test('faint showers start off', () => {
  expect(showerKind({ name: 'Geminids', zhr: 150 })).toBe('major-shower')
  expect(showerKind({ name: 'Draconids', zhr: 10 })).toBe('minor-shower')
  expect(showerKind({ name: 'Gamma Ursae Minorids', zhr: 3 })).toBe('faint-shower')
  expect(DEFAULT_KINDS).not.toContain('faint-shower')
})

test('showers that sometimes burst say so', () => {
  const [draconids] = showerEvents(...Object.values(range(2026, 10)), KC, observerFor(KC)).filter(event => event.name === 'Draconids peak')
  expect(draconids.note).toMatch(/Rates vary a lot from year to year\.$/)
})

test('a shower with no known parent has no Comes from row', () => {
  const [hydrids] = showerEvents(...Object.values(range(2026, 12)), KC, observerFor(KC)).filter(event => event.name === 'Sigma Hydrids peak')
  expect(hydrids.rows.map(([label]) => label)).not.toContain('Comes from')
})



// NIGHT BY NIGHT

test('Geminid nights build to the peak and drop fast', () => {
  const event = showerEvents(...Object.values(range(2026, 12)), KC, observerFor(KC)).find(e => e.name === 'Geminids peak')
  const peak = event.nights.find(night => night.day === event.day)

  expect(event.nights.length).toBeLessThanOrEqual(11)
  expect(peak.rate).toBe(Math.max(...event.nights.map(night => night.rate)))
  expect(peak.label).toBe('Sun 13')
  expect(event.range.strength[event.day]).toBe(1)
  expect(event.range.strength['2026-12-07']).toBeLessThan(0.15)
})

test('a shower whose radiant never rises has no night list', () => {
  const event = showerEvents(...Object.values(range(2026, 12, SYDNEY)), SYDNEY, observerFor(SYDNEY)).find(e => e.name === 'Ursids peak')

  expect(event.nights).toBeUndefined()
  expect(event.range.strength).toBeUndefined()
})

test('Quadrantid nights run across New Year in order', () => {
  const event = showerEvents(...Object.values(range(2027, 1)), KC, observerFor(KC)).find(e => e.name === 'Quadrantids peak')
  const days = event.nights.map(night => night.day)

  expect(days).toEqual([...days].sort())
  expect(days[0] < '2027-01-01').toBe(true)
  expect(Object.keys(event.range.strength)[0]).toBe('2026-12-28')
})
