import { expect, test } from 'vitest'
import { observerFor } from '../night.js'
import { closeness, planetEvents } from './planetEvents.js'
import { monthBounds } from './skyTools.js'



// HELPERS

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }

const cache = new Map()

function month(year, number) {
  const key = `${year}-${number}`

  if (!cache.has(key)) {
    const { start, end } = monthBounds(year, number, KC.timeZone)

    cache.set(key, planetEvents(start, end, KC, observerFor(KC)))
  }

  return cache.get(key)
}

const kind = (events, id) => events.filter(event => event.kinds.includes(id))



// TESTS

test('the 2020 Great Conjunction of Jupiter and Saturn shows as a close pair', () => {
  const [pair] = kind(month(2020, 12), 'planet-pair')

  expect(pair).toMatchObject({ day: '2020-12-21', time: 'Evening', name: 'Jupiter and Saturn together', here: true })
  expect(pair.note).toBe('Only 0.1° apart, so close they may look like one bright star.')
})

test('two pairs both shown as 0.5° apart get the same words', () => {
  expect(closeness(0.46)).toBe(closeness(0.54))
  expect(closeness(0.46)).toBe('so they fit together in binoculars.')
  expect(closeness(0.44)).toBe('so close they may look like one bright star.')
})

test('a pre-dawn pairing sits on its morning date', () => {
  const [pair] = kind(month(2025, 8), 'planet-pair')

  expect(pair).toMatchObject({ day: '2025-08-12', time: 'Before dawn', name: 'Venus and Jupiter together' })
})

test('Jupiter is at its best all night on February 10, 2027', () => {
  const [jupiter] = kind(month(2027, 2), 'opposition').filter(event => event.short.startsWith('Jupiter'))

  expect(jupiter).toMatchObject({ day: '2027-02-10', time: 'All night', here: true })
  expect(jupiter.rows.map(([label]) => label)).toEqual(['Best seen', 'Look', 'Brightness', 'In', 'Moon'])
})

test('the Moon passing Jupiter is found with its distance apart', () => {
  const [pass] = kind(month(2026, 12), 'moon-planet').filter(event => event.short.includes('Jupiter'))

  expect(pass).toMatchObject({ day: '2026-12-26', short: 'Moon & Jupiter', name: 'Moon meets Jupiter' })
  expect(pass.note).toMatch(/^The Moon and Jupiter come within 1\.4° of each other/)
})

test('Mercury and Venus at their best say which part of the sky to look in', () => {
  const [venus] = kind(month(2027, 1), 'opposition').filter(event => event.short.startsWith('Venus'))

  expect(venus).toMatchObject({ short: 'Venus at its best', time: 'Before dawn' })
  expect(venus.note).toBe('Venus swings 47° from the Sun, its easiest time to spot before sunrise.')
  expect(venus.rows.find(([label]) => label === 'Look')[1]).toMatch(/east/)
})

test('Venus at its brightest and Mars closest to Earth are found', () => {
  expect(kind(month(2026, 11), 'venus-brightest')).toHaveLength(1)
  expect(kind(month(2027, 2), 'mars-closest')[0].note).toMatch(/^Mars comes within 63 million mi of Earth/)
})

test('several nights with four planets up become one parade', () => {
  const [parade] = kind(month(2026, 11), 'parade')

  expect(parade).toMatchObject({ time: 'Before dawn', name: 'Planet parade: 4 planets' })
  expect(parade.note).toMatch(/each night through Dec 3\.$/)
})

test('turning points, conjunctions with the Sun and orbit extremes are listed', () => {
  const events = month(2026, 12)

  expect(kind(events, 'station').map(event => event.name)).toContain('Jupiter starts moving backward')
  expect(kind(month(2027, 1), 'solar-conjunction')[0].name).toBe('Mercury behind the Sun')
  expect(kind(events, 'planet-distance').length).toBeGreaterThan(0)
})



// FAINT PAIRS AND DISTANCE

test('Saturn and Neptune meet in February 2026 as a faint pair', () => {
  const pair = month(2026, 2).find(event => event.short === 'Saturn & Neptune')

  expect(pair.kinds).toEqual(['faint-pair'])
  expect(pair.note).toMatch(/Use binoculars or a telescope for Neptune\.$/)
})

test('the outer planets at their best say how far away they are', () => {
  const jupiter = month(2027, 2).find(event => event.name === 'Jupiter at its best')
  const neptune = Array.from({ length: 12 }, (_, i) => month(2026, i + 1)).flat().find(event => event.name === 'Neptune at its best')

  expect(jupiter.note).toMatch(/ It’s \d+ million mi away that night\.$/)
  expect(neptune.note).toMatch(/ It’s \d\.\d billion mi away that night\.$/)
})



// PARADES ACROSS MONTHS

test('a parade running from November into December is one event, in November only', () => {
  const november = month(2026, 11).filter(event => event.kinds.includes('parade') && event.range.from === '2026-11-10')
  const december = month(2026, 12).filter(event => event.kinds.includes('parade'))

  expect(november).toHaveLength(1)
  expect(november[0].range.to).toBe('2026-12-03')
  expect(november[0].note).toMatch(/each night through Dec 3\.$/)
  expect(december.filter(event => event.time === 'Before dawn')).toEqual([])
})
