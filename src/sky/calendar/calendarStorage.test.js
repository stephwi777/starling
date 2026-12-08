import { expect, test } from 'vitest'
import { DEFAULT_CALENDAR, loadCalendar, saveCalendar } from './calendarStorage.js'
import { DEFAULT_KINDS, GROUPS, groupKinds } from './kinds.js'



// HELPERS

function memory(text = null) {
  let value = text

  return {
    getItem: () => value,
    setItem: (_, next) => {
      value = next
    },
  }
}



// TESTS

test('a first visit gets the suggested kinds and Visible from here', () => {
  expect(loadCalendar(memory())).toEqual(DEFAULT_CALENDAR)
})

test('choices are saved and loaded back', () => {
  const storage = memory()

  saveCalendar({ kinds: ['full-moon', 'station'], world: true }, storage)

  expect(loadCalendar(storage)).toEqual({ kinds: ['full-moon', 'station'], world: true, favoritesOnly: false })
})

test('kinds added after a save start in their suggested state', () => {
  const storage = memory(JSON.stringify({ version: 1, known: ['full-moon'], kinds: ['full-moon'], world: false }))

  expect(loadCalendar(storage).kinds).toEqual(['full-moon', ...DEFAULT_KINDS.filter(id => id !== 'full-moon')])
})

test('unknown kinds and broken saves are ignored', () => {
  expect(loadCalendar(memory(JSON.stringify({ version: 1, known: [], kinds: ['nope'], world: 'yes' }))).world).toBe(false)
  expect(loadCalendar(memory('{broken'))).toEqual(DEFAULT_CALENDAR)
  expect(loadCalendar({ getItem: () => { throw new Error('blocked') } })).toEqual(DEFAULT_CALENDAR)
})

test('only my favorites is saved and loaded back', () => {
  const storage = memory()

  saveCalendar({ kinds: ['full-moon'], world: false, favoritesOnly: true }, storage)

  expect(loadCalendar(storage).favoritesOnly).toBe(true)
})

test('an old or odd save leaves only my favorites off', () => {
  expect(loadCalendar(memory(JSON.stringify({ version: 1, known: [], kinds: [], world: false }))).favoritesOnly).toBe(false)
  expect(loadCalendar(memory(JSON.stringify({ version: 1, known: [], kinds: [], world: false, favoritesOnly: 'yes' }))).favoritesOnly).toBe(false)
})



// VERSION 2

const OLD_IDS = ['full-moon', 'new-moon', 'supermoon', 'blue-moon', 'moon-star', 'occultation', 'star-occultation', 'quarter-moon', 'micromoon', 'black-moon', 'moon-distance', 'moon-node', 'solar-eclipse', 'lunar-eclipse', 'transit', 'opposition', 'venus-brightest', 'mars-closest', 'planet-pair', 'moon-planet', 'planet-star', 'parade', 'station', 'solar-conjunction', 'planet-distance', 'major-shower', 'minor-shower', 'season', 'milky-way', 'earth-distance', 'comet', 'telescope-comet']
const OLD_DEFAULTS = ['full-moon', 'new-moon', 'supermoon', 'blue-moon', 'occultation', 'solar-eclipse', 'lunar-eclipse', 'transit', 'opposition', 'venus-brightest', 'mars-closest', 'planet-pair', 'moon-planet', 'planet-star', 'parade', 'major-shower', 'minor-shower', 'season', 'milky-way', 'comet']

test('version 1 checklists gain the new defaults and keep what was turned off', () => {
  const storage = memory(JSON.stringify({ version: 1, known: OLD_IDS, kinds: OLD_DEFAULTS.filter(id => id !== 'parade'), world: false }))
  const { kinds } = loadCalendar(storage)

  expect(kinds).toEqual(expect.arrayContaining(['star-occultation', 'earthshine', 'highest', 'asteroid', 'flyby', 'famous']))
  expect(kinds).not.toContain('parade')
  expect(kinds).not.toContain('algol')
  expect(kinds).not.toContain('faint-shower')
})

test('each group lists the kinds that start on first, then Other', () => {
  const moon = groupKinds('moon')

  expect(moon.main.map(kind => kind.id)).toEqual(['full-moon', 'new-moon', 'supermoon', 'blue-moon', 'occultation', 'star-occultation', 'earthshine'])
  expect(moon.other.map(kind => kind.name)).toContain('Moon near a bright star')
  expect(moon.other).toHaveLength(6)
  expect(groupKinds('eclipse').other).toEqual([])
  expect(GROUPS.map(group => group.id)).toEqual(['moon', 'eclipse', 'planet', 'meteor', 'sun', 'comet', 'asteroid', 'deep'])
})

