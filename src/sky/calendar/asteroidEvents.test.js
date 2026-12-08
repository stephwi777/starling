import { expect, test } from 'vitest'
import { observerFor } from '../night.js'
import { asteroidEvents, asteroidMagnitude } from './asteroidEvents.js'



// HELPERS

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }

const find = (place, from, to) => asteroidEvents(new Date(from), new Date(to), place, observerFor(place))



// TESTS

test('Vesta was at its best on May 2, 2025, at about magnitude 5.7', () => {
  const [vesta] = find(KC, '2025-04-01', '2025-06-01').filter(event => event.name === 'Vesta at its best')

  expect(vesta.day >= '2025-04-30' && vesta.day <= '2025-05-04').toBe(true)
  expect(vesta.mag).toBeGreaterThan(5.4)
  expect(vesta.mag).toBeLessThan(6)
  expect(vesta.note).toMatch(/by eye from a dark place/)
})

test('Ceres was at its best on October 2, 2025, a binocular sight', () => {
  const [ceres] = find(KC, '2025-09-01', '2025-11-01').filter(event => event.name === 'Ceres at its best')

  expect(ceres.day >= '2025-09-30' && ceres.day <= '2025-10-04').toBe(true)
  expect(ceres.note).toMatch(/Binoculars/)
})

test('asteroid events use their own kind, group, icon and chip', () => {
  const events = find(KC, '2026-01-01', '2028-01-01')

  expect(events.length).toBeGreaterThan(2)
  expect(events.every(event => event.kinds[0] === 'asteroid' && event.group === 'asteroid' && event.icon === 'asteroid')).toBe(true)
  expect(events.every(event => event.short === event.tiny && event.subjects[0].key === `asteroid:${event.tiny}`)).toBe(true)
})

test('brighter at full phase than at an angle', () => {
  expect(asteroidMagnitude(3.25, 0.32, 2.2, 1.2, 0)).toBeLessThan(asteroidMagnitude(3.25, 0.32, 2.2, 1.2, 20))
})
