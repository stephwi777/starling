import { expect, test } from 'vitest'
import * as Astronomy from 'astronomy-engine'
import { observerFor } from '../night.js'
import { highestEvents } from './highestEvents.js'



// HELPERS

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }
const DAY = 24 * 60 * 60 * 1000

const events = highestEvents(new Date('2026-01-01'), new Date('2028-01-01'), KC, observerFor(KC))

function elongations(body) {
  const found = []
  let cursor = new Date('2026-01-01')

  for (;;) {
    const next = Astronomy.SearchMaxElongation(body, cursor)

    if (next.time.date >= new Date('2027-11-01')) return found

    if (next.time.date > new Date('2026-02-15')) found.push(next)
    cursor = new Date(next.time.date.getTime() + 20 * DAY)
  }
}



// TESTS

test('every Mercury appearance in 2026 and 2027 has a highest night near its greatest elongation', () => {
  const mercury = events.filter(event => event.subjects[0].key === 'highest:Mercury')

  for (const found of elongations('Mercury')) {
    const side = found.visibility === 'evening' ? 'After sunset' : 'Before dawn'
    const near = mercury.filter(event => event.time === side && Math.abs(event.date - found.time.date) < 40 * DAY)

    expect(near, found.time.date.toISOString()).toHaveLength(1)
  }
})

test('highest notes give the height and direction', () => {
  expect(events.length).toBeGreaterThan(10)
  expect(events.every(event => /^(Mercury|Venus) stands \d+° up in the [a-z]+ at (dusk|dawn), its easiest (night|morning) to find\.$/.test(event.note))).toBe(true)
  expect(events.every(event => event.kinds[0] === 'highest' && event.icon === 'highest' && /^(Mercury|Venus) highest$/.test(event.short))).toBe(true)
  expect(events.every(event => event.rows.map(([label]) => label).join() === 'Best seen,Look')).toBe(true)
})
