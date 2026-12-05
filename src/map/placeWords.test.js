import { expect, test } from 'vitest'
import { answerLines, kindWord, markerName, nearPlaces, noneNear, placeLine } from './placeWords.js'



// HELPERS

const stLouis = { name: 'St. Louis', country: 'US', latitude: 38.63, longitude: -90.2 }
const hawn = { id: 'hawn', name: 'Hawn State Park', kind: 'park', latitude: 37.83, longitude: -90.2, step: 3 }
const stacy = { id: 'stacy', name: 'Stacy Park', kind: 'urban', latitude: 38.6708, longitude: -90.3922, step: 8 }
const bigBend = { id: 'big-bend', name: 'Big Bend National Park', kind: 'park', latitude: 29.25, longitude: -103.25, step: 1 }



// WORDS

test('kinds read as plain words', () => {
  expect(['reserve', 'park', 'sanctuary', 'community', 'urban'].map(kindWord)).toEqual(['Dark sky reserve', 'Dark sky park', 'Dark sky sanctuary', 'Dark sky community', 'Urban night sky place'])
})

test('a list line gives the kind, distance and direction', () => {
  expect(placeLine(hawn, stLouis)).toBe('Dark sky park · 55 mi south')
  expect(placeLine(hawn, null)).toBe('Dark sky park')
})

test('markers are named in full for screen readers', () => {
  expect(markerName(stacy, stLouis)).toBe('Stacy Park, urban night sky place, city, 11 mi west')
  expect(markerName({ ...hawn, step: null }, null)).toBe('Hawn State Park, dark sky park')
})



// NEAR YOU

test('places near you are the ones within 300 miles, nearest first, bright ones included', () => {
  expect(nearPlaces(stLouis, [bigBend, hawn, stacy]).map(place => place.id)).toEqual(['stacy', 'hawn'])
})



// ANSWER

test('with a dark place in reach, the answer names it and compares it with home', () => {
  expect(answerLines({ home: stLouis, homeStep: 8, places: [stacy, hawn, bigBend] })).toEqual({
    first: 'The nearest dark sky is Hawn State Park, 55 miles south.',
    second: 'Your sky in St. Louis is bright (8 of 9), so you’ll see about 200 stars and no Milky Way. At Hawn State Park you’d see it easily.',
  })
})

test('a dark home says so first', () => {
  expect(answerLines({ home: stLouis, homeStep: 3, places: [hawn] }).first).toBe('Your sky is already dark (3 of 9)! The Milky Way should be easy to see from home.')
})

test('with nothing dark within 300 miles, the answer names the nearest one however far', () => {
  expect(answerLines({ home: stLouis, homeStep: 8, places: [stacy, bigBend] }).first).toBe('The nearest dark sky is far away: Big Bend National Park, 988 miles southwest.')
  expect(answerLines({ home: stLouis, homeStep: 8, places: [stacy, bigBend] }).second).toBe('Your sky in St. Louis is bright (8 of 9), so you’ll see about 200 stars and no Milky Way.')
})

test('while home’s step is unknown, the answer still names the place, without the home line', () => {
  expect(answerLines({ home: stLouis, homeStep: null, places: [hawn] })).toEqual({ first: 'The nearest dark sky is Hawn State Park, 55 miles south.', second: null })
})

test('a dark place under a mile from a bright home reads as under a mile, never 0 miles', () => {
  const next = { ...hawn, latitude: 38.632, longitude: -90.2 }

  expect(answerLines({ home: stLouis, homeStep: 8, places: [next] }).first).toBe('The nearest dark sky is Hawn State Park, under 1 mile away.')
  expect(answerLines({ home: { ...stLouis, country: 'DE' }, homeStep: 8, places: [next] }).first).toBe('The nearest dark sky is Hawn State Park, under 1 kilometer away.')
})

test('the empty-list line uses the home’s own units, and kilometer homes look 500 km out', () => {
  expect(noneNear(stLouis)).toBe('No certified dark sky places within 300 miles yet.')
  expect(noneNear({ ...stLouis, country: 'DE' })).toBe('No certified dark sky places within 500 kilometers yet.')
  expect(nearPlaces({ ...stLouis, country: 'DE' }, [{ ...hawn, latitude: 34.3 }])).toHaveLength(1)
})

test('no home or no dark places means no answer', () => {
  expect(answerLines({ home: null, homeStep: null, places: [hawn] })).toBeNull()
  expect(answerLines({ home: stLouis, homeStep: 8, places: [stacy] })).toBeNull()
})
