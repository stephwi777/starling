import { expect, test } from 'vitest'
import { flybyEvents } from './flybyEvents.js'



// HELPERS

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }
const LIST = { made: '2026-12-07', approaches: [{ name: 'Apophis', date: '2029-04-13T21:46:00Z', au: 0.000254, h: 19.09, km: 0.34, speed: 7.42 }, { name: '2020 AB', date: '2027-01-01T06:00:00Z', au: 0.04, h: 21.5, speed: 10.1 }] }



// TESTS

test('Apophis on April 13, 2029 passes inside the Moon’s orbit and can be seen by eye', () => {
  const [apophis] = flybyEvents(new Date('2029-04-01'), new Date('2029-05-01'), KC, null, LIST, new Date('2027-01-01'))

  expect(apophis).toMatchObject({ day: '2029-04-13', kinds: ['flyby'], group: 'asteroid', icon: 'flyby', name: 'Asteroid Apophis passes Earth', short: 'Apophis flyby', tags: ['Naked eye'] })
  expect(apophis.note).toBe('The asteroid Apophis, about 340 m wide, passes inside the Moon’s orbit, 23,600 mi from Earth.')
})

test('a farther flyby says how many Moon distances away it passes, with an estimated size', () => {
  const [flyby] = flybyEvents(new Date('2026-12-15'), new Date('2027-01-15'), KC, null, LIST, new Date('2027-01-01'))

  expect(flyby.note).toBe('The asteroid 2020 AB, roughly 180 m wide, passes 15.6 times the Moon’s distance from Earth.')
  expect(flyby.tags).toEqual([])
})

test('an old list says when it was made', () => {
  const [flyby] = flybyEvents(new Date('2029-04-01'), new Date('2029-05-01'), KC, null, LIST, new Date('2028-06-01'))

  expect(flyby.rows).toContainEqual(['List made', 'Dec 7, 2026'])
})
