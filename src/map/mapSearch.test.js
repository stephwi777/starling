import { expect, test } from 'vitest'
import { SearchError } from '../place/placeApi.js'
import { isNewSearch, searchMap } from './mapSearch.js'



// HELPERS

const stacy = { id: 'stacy-park', name: 'Stacy Park', kindName: 'Urban night sky place', latitude: 38.67, longitude: -90.39 }
const cote = { id: 'cote-park', name: 'Côté Park', kindName: 'Park', latitude: 45, longitude: -73 }
const town = { name: 'Stacyville', region: 'Maine', country: 'US', feature: 'PPL', latitude: 46.1, longitude: -68.5 }



// SEARCH

test('our own places come before towns', async () => {
  const results = await searchMap('stacy', { places: [stacy], findTowns: async () => [town] })

  expect(results.map(r => r.kind)).toEqual(['place', 'town'])
  expect(results[0]).toMatchObject({ id: 'stacy-park', detail: 'Urban night sky place' })
  expect(results[1]).toMatchObject({ id: 'Stacyville 46.1 -68.5', name: 'Stacyville', detail: 'Maine, US', country: 'US', feature: 'PPL', latitude: 46.1, longitude: -68.5 })
})

test('place names match without accents or capitals', async () => {
  expect((await searchMap('COTE', { places: [cote], findTowns: async () => [] }))[0].id).toBe('cote-park')
})

test('one letter searches nothing', async () => {
  let asked = false

  expect(await searchMap('s', { places: [stacy], findTowns: async () => { asked = true; return [] } })).toEqual([])
  expect(asked).toBe(false)
})

test('when town search fails, our places still show, and with none it says search failed', async () => {
  const broken = async () => { throw new SearchError() }

  expect((await searchMap('stacy', { places: [stacy], findTowns: broken })).length).toBe(1)
  await expect(searchMap('zzz', { places: [stacy], findTowns: broken })).rejects.toBeInstanceOf(SearchError)
})

test('a search replaced by a newer one stops quietly', async () => {
  const aborted = async () => { throw new DOMException('stop', 'AbortError') }

  await expect(searchMap('stacy', { findTowns: aborted })).rejects.toMatchObject({ name: 'AbortError' })
})



// REPEATS

test('the same words are searched once, so Enter after typing doesn’t ask twice', () => {
  expect(isNewSearch('romania', '')).toBe(true)
  expect(isNewSearch('romania', 'romania')).toBe(false)
  expect(isNewSearch('romani', 'romania')).toBe(true)
  expect(isNewSearch('r', '')).toBe(false)
})
