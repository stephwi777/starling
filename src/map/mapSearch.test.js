import { expect, test } from 'vitest'
import { SearchError } from '../place/placeApi.js'
import { MAX_PLACES, isNewSearch, searchMap } from './mapSearch.js'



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

test('only a few of our places show, best matches first, then nearest home, so towns aren’t buried', async () => {
  const park = (name, latitude) => ({ id: name, name, kindName: 'Park', latitude, longitude: -90.2 })
  const places = [
    park('Lake Park Far', 45),
    ...Array.from({ length: 20 }, (_, i) => park(`Big Lake ${i}`, 39 + i * 0.1)),
    park('Lake Park Near', 38.7),
    park('Lake', 44),
  ]
  const home = { country: 'US', latitude: 38.63, longitude: -90.2 }
  const results = await searchMap('lake', { places, home, findTowns: async () => [{ ...town, name: 'Lake Charles' }] })

  expect(MAX_PLACES).toBe(5)
  expect(results.map(r => r.name)).toEqual(['Lake', 'Lake Park Near', 'Lake Park Far', 'Big Lake 0', 'Big Lake 1', 'Lake Charles'])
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



// KINDS OF PLACE

const stLouis = { country: 'US', latitude: 38.63, longitude: -90.2 }
const spot = (id, kind, step, latitude) => ({ id, name: id, kind, kindName: kind, step, latitude, longitude: -90.2 })
const nearby = [
  spot('bright-park', 'local-park', 8, 38.7),
  spot('dark-park', 'state-park', 3, 38),
  spot('darker-camp', 'campground', 1, 37),
  spot('far-dark', 'national-park', 2, 30),
  spot('dark-dome', 'observatory', 2, 38.5),
  spot('city-dome', 'planetarium', 8, 38.6),
  spot('lookout', 'viewpoint', 5, 38.2),
]
const noTowns = async () => {
  throw new Error('towns asked')
}
const ids = results => results.map(result => result.id)

test('searching “stargazing” or “dark sky” lists the nearest dark places, not towns', async () => {
  expect(ids(await searchMap('stargazing', { places: nearby, home: stLouis, findTowns: noTowns }))).toEqual(['dark-park', 'darker-camp', 'far-dark'])
  expect(ids(await searchMap('Dark Sky', { places: nearby, home: stLouis, findTowns: noTowns }))).toEqual(['dark-park', 'darker-camp', 'far-dark'])
  expect(ids(await searchMap('night sky', { places: nearby, home: stLouis, findTowns: noTowns }))).toEqual(['dark-park', 'darker-camp', 'far-dark'])
})

test('searching “darkest” lists the nearest places at 1 of 9', async () => {
  expect(ids(await searchMap('darkest', { places: nearby, home: stLouis, findTowns: noTowns }))).toEqual(['darker-camp'])
})

test('searching a kind of place lists the nearest of that kind', async () => {
  expect(ids(await searchMap('camping', { places: nearby, home: stLouis, findTowns: noTowns }))).toEqual(['darker-camp'])
  expect(ids(await searchMap('observatories', { places: nearby, home: stLouis, findTowns: noTowns }))).toEqual(['city-dome', 'dark-dome'])
  expect(ids(await searchMap('planetarium', { places: nearby, home: stLouis, findTowns: noTowns }))).toEqual(['city-dome', 'dark-dome'])
  expect(ids(await searchMap('viewpoint', { places: nearby, home: stLouis, findTowns: noTowns }))).toEqual(['lookout'])
})

test('searching campground or campsite finds every campground', async () => {
  for (const word of ['campground', 'Campgrounds', 'campsite', 'campsites']) {
    expect(ids(await searchMap(word, { places: nearby, home: stLouis, findTowns: noTowns }))).toEqual(['darker-camp'])
  }
})

test('without a location, kind words are searched as names', async () => {
  const camp = { ...spot('camping-world', 'campground', 6, 38), name: 'Camping World' }

  expect(ids(await searchMap('camping', { places: [camp], findTowns: async () => [] }))).toEqual(['camping-world'])
})

test('with a location set, our places say how far away they are', async () => {
  const [result] = await searchMap('stacy', { places: [stacy], home: stLouis, findTowns: async () => [] })

  expect(result.detail).toBe('Urban night sky place · 11 mi west')
})
