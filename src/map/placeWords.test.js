import { expect, test } from 'vitest'
import { checkLine, isNearHome, nearRule, isObservatory, kindWord, markerName, nearObservatories, nearPlaces, noneNear, placeLine, skyPicks } from './placeWords.js'



// HELPERS

const stLouis = { name: 'St. Louis', country: 'US', latitude: 38.63, longitude: -90.2 }
const hawn = { id: 'hawn', name: 'Hawn State Park', kind: 'park', latitude: 37.83, longitude: -90.2, step: 3 }
const stacy = { id: 'stacy', name: 'Stacy Park', kind: 'urban', latitude: 38.6708, longitude: -90.3922, step: 8 }
const hawnOsm = { id: 'hawn-state-park-35n95w-w1', name: 'Hawn State Park', kind: 'state-park', source: 'osm', latitude: 37.83, longitude: -90.2, step: 3 }
const observatory = { id: 'hill-observatory-35n95w-n2', name: 'Hill Observatory', kind: 'observatory', source: 'osm', latitude: 38.5, longitude: -90.4, step: 7 }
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



// PICKS

const picked = picks => picks.map(({ label, place }) => [label, place.id])

test('a bright home gets the nearest dark sky and the nearest darkest sky, however far', () => {
  expect(picked(skyPicks({ home: stLouis, homeStep: 8, places: [stacy, hawn, bigBend] }))).toEqual([['Nearest dark sky', 'hawn'], ['Nearest darkest sky', 'big-bend']])
})

test('the picks prefer parks, forests and certified places people travel to over a small site or lone campground nearer by', () => {
  const at = (id, kind, step, latitude) => ({ id, name: id, kind, source: 'osm', step, latitude, longitude: -90.2 })
  const places = [at('historic-site', 'local-park', 4, 38.05), at('state-park', 'state-park', 4, 37.97), at('lone-camp', 'campground', 1, 37.52), at('forest', 'forest', 1, 37.45)]

  expect(picked(skyPicks({ home: stLouis, homeStep: 8, places }))).toEqual([['Nearest dark sky', 'state-park'], ['Nearest darkest sky', 'forest']])
})

test('with no park or forest dark enough, the picks fall back to any dark place', () => {
  const site = { id: 'site', name: 'Site', kind: 'local-park', source: 'osm', step: 1, latitude: 38, longitude: -90.2 }

  expect(picked(skyPicks({ home: stLouis, homeStep: 8, places: [site] }))).toEqual([['Nearest dark sky, and the darkest', 'site']])
})

test('when the nearest dark sky is also the darkest, it shows once and says both', () => {
  expect(picked(skyPicks({ home: stLouis, homeStep: 8, places: [{ ...hawn, step: 1 }, bigBend] }))).toEqual([['Nearest dark sky, and the darkest', 'hawn']])
})

test('a dark home skips the nearest dark sky, and the darkest home skips both', () => {
  expect(picked(skyPicks({ home: stLouis, homeStep: 3, places: [hawn, bigBend] }))).toEqual([['Nearest darkest sky', 'big-bend']])
  expect(skyPicks({ home: stLouis, homeStep: 1, places: [hawn, bigBend] })).toEqual([])
})

test('while home’s step is unknown, both picks still show', () => {
  expect(picked(skyPicks({ home: stLouis, homeStep: null, places: [hawn, bigBend] }))).toEqual([['Nearest dark sky', 'hawn'], ['Nearest darkest sky', 'big-bend']])
})

test('no home or no dark places means no picks', () => {
  expect(skyPicks({ home: null, homeStep: null, places: [hawn] })).toEqual([])
  expect(skyPicks({ home: stLouis, homeStep: 8, places: [stacy] })).toEqual([])
})

test('the empty-list line uses the home’s own units, and kilometer homes look 500 km out', () => {
  expect(noneNear(stLouis)).toBe('No stargazing places within 300 miles yet.')
  expect(noneNear({ ...stLouis, country: 'DE' })).toBe('No stargazing places within 500 kilometers yet.')
  expect(nearPlaces({ ...stLouis, country: 'DE' }, [{ ...hawn, latitude: 34.3 }])).toHaveLength(1)
})



// PARKS AND OBSERVATORIES

test('park kinds read as plain words', () => {
  expect(['national-park', 'state-park', 'provincial-park', 'local-park', 'reserve-area', 'forest', 'campground', 'viewpoint', 'observatory', 'planetarium'].map(kindWord)).toEqual(['National park', 'State park', 'Provincial park', 'Park', 'Nature reserve', 'Forest', 'Campground', 'Viewpoint', 'Observatory', 'Planetarium'])
})

test('campgrounds are called campsites outside the US and Canada', () => {
  const camp = (latitude, longitude, more = {}) => ({ id: 'camp', name: 'Lakeside', kind: 'campground', source: 'osm', latitude, longitude, ...more })

  expect(kindWord('campground', camp(44.4, -110.6))).toBe('Campground')
  expect(kindWord('campground', camp(49.3, -123.1))).toBe('Campground')
  expect(kindWord('campground', camp(52.9, 173.2))).toBe('Campground')
  expect(kindWord('campground', camp(54.6, -3.1))).toBe('Campsite')
  expect(kindWord('campground', camp(53.3, -9.1))).toBe('Campsite')
  expect(kindWord('campground', camp(-42.9, 147.3))).toBe('Campsite')
  expect(kindWord('campground', camp(-45, 168.7))).toBe('Campsite')
  expect(kindWord('campground', camp(0, 0, { country: 'US' }))).toBe('Campground')
  expect(kindWord('viewpoint', camp(54.6, -3.1))).toBe('Viewpoint')
  expect(placeLine(camp(54.6, -3.1), { country: 'GB', latitude: 54.6, longitude: -3.2 })).toMatch(/^Campsite · /)
  expect(markerName(camp(-42.9, 147.3), null)).toBe('Lakeside, campsite')
})

test('protected landscapes like areas of outstanding natural beauty read as plain words', () => {
  expect(kindWord('landscape')).toBe('Protected landscape')
})

test('a UK home sees parks in miles and an Australian home in kilometers', () => {
  const keswick = { name: 'Keswick', country: 'GB', latitude: 54.6, longitude: -3.13 }
  const sydney = { name: 'Sydney', country: 'AU', latitude: -33.87, longitude: 151.21 }
  const kielder = { id: 'kielder', name: 'Kielder Forest Park', kind: 'forest', source: 'osm', latitude: 55.2, longitude: -2.5, step: 1 }
  const warrumbungle = { id: 'warrumbungle', name: 'Warrumbungle National Park', kind: 'national-park', source: 'osm', latitude: -31.27, longitude: 149, step: 1 }

  expect(placeLine(kielder, keswick)).toMatch(/^Forest · \d+ mi northeast$/)
  expect(placeLine(warrumbungle, sydney)).toMatch(/^National park · \d+ km northwest$/)
})

test('markers name parks the way the spec shows', () => {
  expect(markerName(hawnOsm, stLouis)).toBe('Hawn State Park, state park, dark, 55 mi south')
})

test('observatories get their own list and stay out of the stargazing list and the picks', () => {
  expect(isObservatory(observatory)).toBe(true)
  expect(isObservatory({ kind: 'planetarium' })).toBe(true)
  expect(isObservatory(hawnOsm)).toBe(false)
  expect(nearPlaces(stLouis, [hawnOsm, observatory]).map(place => place.id)).toEqual([hawnOsm.id])
  expect(nearObservatories(stLouis, [hawnOsm, observatory, { ...observatory, id: 'far', latitude: 30 }]).map(place => place.id)).toEqual([observatory.id])
  expect(skyPicks({ home: stLouis, homeStep: 8, places: [{ ...observatory, step: 1 }] })).toEqual([])
})

test('the nearest dark place can be a park, and certified places win ties', () => {
  expect(picked(skyPicks({ home: stLouis, homeStep: 8, places: [hawnOsm] }))).toEqual([['Nearest dark sky', hawnOsm.id]])
  expect(picked(skyPicks({ home: stLouis, homeStep: 8, places: [{ ...hawnOsm, name: 'Twin' }, hawn] }))).toEqual([['Nearest dark sky', 'hawn']])
})

test('parks and campgrounds say to check they’re open, observatories say to check hours, certified places say nothing', () => {
  expect(checkLine(hawnOsm)).toBe('Check it’s open at night before you go.')
  expect(checkLine(observatory)).toBe('Check visiting hours.')
  expect(checkLine(hawn)).toBeNull()
})



// NEAR HOME

test('a place is near home within 300 miles, or 500 kilometers where home uses kilometers', () => {
  const stLouis = { country: 'US', latitude: 38.63, longitude: -90.2 }
  const toronto = { country: 'CA', latitude: 43.65, longitude: -79.38 }

  expect(isNearHome(stLouis, { latitude: 37.6, longitude: -89.2 })).toBe(true)
  expect(isNearHome(stLouis, { latitude: 32.2, longitude: -110.9 })).toBe(false)
  expect(isNearHome(toronto, { latitude: 45.84, longitude: -78.38 })).toBe(true)
  expect(isNearHome(toronto, { latitude: 47.5, longitude: -84.6 })).toBe(false)
  expect(isNearHome(null, { latitude: 38, longitude: -90 })).toBe(false)
})

test('the near rule says how far parks and observatories reach, or asks for a location', () => {
  expect(nearRule({ country: 'US', latitude: 38.63, longitude: -90.2 })).toBe('Parks, campgrounds, viewpoints and observatories show within 300 miles of your location.')
  expect(nearRule({ country: 'CA', latitude: 43.65, longitude: -79.38 })).toBe('Parks, campgrounds, viewpoints and observatories show within 500 kilometers of your location.')
  expect(nearRule(null)).toBe('Set your location to see parks, campgrounds, viewpoints and observatories near you.')
  expect(nearRule({ country: 'GB', latitude: 54.6, longitude: -3.13 })).toBe('Parks, campsites, viewpoints and observatories show within 300 miles of your location.')
  expect(nearRule({ country: 'AU', latitude: -33.87, longitude: 151.21 })).toBe('Parks, campsites, viewpoints and observatories show within 500 kilometers of your location.')
})



// CLOUDS

test('markerName says cloudy or clear in this photo', () => {
  expect(markerName(hawn, stLouis, true)).toMatch(/, cloudy in this photo$/)
  expect(markerName(hawn, stLouis, false)).toMatch(/, clear in this photo$/)
  expect(markerName(hawn, stLouis)).not.toMatch(/this photo/)
})
