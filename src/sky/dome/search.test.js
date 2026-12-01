import { expect, test } from 'vitest'
import { SAMPLE_PLACE } from '../../place/placeStorage.js'
import { prepareSky, skyAt } from './skyAt.js'
import { searchEntries, searchSky } from './search.js'



// HELPERS

const time = new Date('2026-11-27T03:40Z')
const prepared = prepareSky(time)
const sky = skyAt(time, SAMPLE_PLACE, prepared)
const entries = searchEntries(sky, prepared)



// TESTS

test('bootes finds Boötes, ignoring accents', () => {
  expect(searchSky('bootes', entries).map(entry => entry.name)).toContain('Boötes')
})

test('m31 finds the Andromeda Galaxy', () => {
  expect(searchSky('m31', entries)[0].name).toBe('Andromeda Galaxy')
})

test('SAT finds Saturn first', () => {
  expect(searchSky('SAT', entries)[0].name).toBe('Saturn')
})

test('results are capped at 8 and an empty query gives none', () => {
  expect(searchSky('a', entries).length).toBeLessThanOrEqual(8)
  expect(searchSky('  ', entries)).toEqual([])
})

test('entries cover bodies, stars, shapes and deep sky with a line', () => {
  expect(new Set(entries.map(entry => entry.item.kind))).toEqual(new Set(['body', 'star', 'shape', 'deep']))
  expect(entries.find(entry => entry.name === 'Sirius').line).toBe('White star in Canis Major')
})
