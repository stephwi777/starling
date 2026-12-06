import { expect, test } from 'vitest'
import { ringBounds } from './cloudStyle.js'
import { FRESH_MS, cloudLookup, cloudScene, photosFailed, photosFor, photosFresh, playStep, ringInView } from './cloudScene.js'



// HELPERS

const HOME = { latitude: 38.63, longitude: -90.2 }
const FRAMES = Array.from({ length: 13 }, (_, i) => ({ time: 1_000_000 + i * 900_000, world: 1_000_000, worldNext: null, blend: 0, sharp: true }))
const BASE = { on: true, frames: FRAMES, wanted: 12, shown: 12, preload: false, home: HOME, reach: 'near', light: 'normal' }
const NEAR_PLACE = { id: 'near', latitude: 38.2, longitude: -90.6 }
const FAR_PLACE = { id: 'far', latitude: 44.6, longitude: -110.5 }



// SCENE

test('cloudScene is null while clouds are off or before photos load', () => {
  expect(cloudScene({ on: false, frames: FRAMES, wanted: 12, shown: 12, preload: false, home: HOME, reach: 'near', light: 'normal' })).toBe(null)
  expect(cloudScene({ on: true, frames: [], wanted: 0, shown: null, preload: false, home: HOME, reach: 'near', light: 'normal' })).toBe(null)
})

test('cloudScene loads only the wanted frame until Play, then all', () => {
  expect(cloudScene({ ...BASE, wanted: 12, shown: 12, preload: false }).loading).toEqual([12])
  expect(cloudScene({ ...BASE, preload: true }).loading).toHaveLength(13)
})

test('cloudScene keeps showing the old frame until the wanted one loads', () => {
  expect(cloudScene({ ...BASE, wanted: 4, shown: 12 })).toMatchObject({ shown: 12, loading: [4] })
})

test('cloudScene shows the wanted frame when nothing has been shown yet', () => {
  expect(cloudScene({ ...BASE, wanted: 12, shown: null }).shown).toBe(12)
})

test('a Near you scene with a home carries the home for the ring, and the light mode', () => {
  expect(cloudScene({ ...BASE, light: 'red' })).toMatchObject({ near: HOME, light: 'red', frames: FRAMES })
})

test('Worldwide and no-home scenes have no ring', () => {
  expect(cloudScene({ ...BASE, reach: 'world' }).near).toBe(null)
  expect(cloudScene({ ...BASE, home: null }).near).toBe(null)
})



// MARKERS

test('cloudLookup fades only markers inside the ring in Near you mode', () => {
  const lookup = cloudLookup({ frame: FRAMES[12], home: HOME, reach: 'near', at: () => 0.9 })
  expect(lookup(NEAR_PLACE)).toBe(true)
  expect(lookup(FAR_PLACE)).toBe(null)
  expect(cloudLookup({ frame: FRAMES[12], home: HOME, reach: 'world', at: () => 0.9 })(FAR_PLACE)).toBe(true)
})

test('cloudLookup is clear under 0.35 and unknown before tiles load', () => {
  expect(cloudLookup({ frame: FRAMES[12], home: HOME, reach: 'near', at: () => 0.2 })(NEAR_PLACE)).toBe(false)
  expect(cloudLookup({ frame: FRAMES[12], home: HOME, reach: 'near', at: () => null })(NEAR_PLACE)).toBe(null)
})

test('cloudLookup asks about the marker’s own spot in the shown frame', () => {
  const asked = []

  cloudLookup({ frame: FRAMES[3], home: HOME, reach: 'near', at: (...args) => asked.push(args) && 0.5 })(NEAR_PLACE)

  expect(asked).toEqual([[FRAMES[3], NEAR_PLACE.longitude, NEAR_PLACE.latitude]])
})

test('without a home every marker is judged, as Worldwide', () => {
  expect(cloudLookup({ frame: FRAMES[12], home: null, reach: 'near', at: () => 0.9 })(FAR_PLACE)).toBe(true)
})

test('a marker on the next world copy inside the ring still counts as near', () => {
  const lookup = cloudLookup({ frame: FRAMES[12], home: HOME, reach: 'near', at: () => 0.9 })

  expect(lookup({ ...NEAR_PLACE, longitude: NEAR_PLACE.longitude + 360 })).toBe(true)
})



// VIEW

test('ringInView is false when the ring spills past the bounds', () => {
  expect(ringInView(ringBounds(HOME), HOME)).toBe(true)
  expect(ringInView([[HOME.longitude - 1, HOME.latitude - 1], [HOME.longitude + 1, HOME.latitude + 1]], HOME)).toBe(false)
})

test('ringInView finds the ring on a world copy of the view', () => {
  const [[w, s], [e, n]] = ringBounds(HOME)

  expect(ringInView([[w + 360, s], [e + 360, n]], HOME)).toBe(true)
})



// PHOTOS

const LOADED = { list: FRAMES, loadedAt: 5_000_000, key: 'home', failed: false }

test('photos belong to one home; another home starts with none', () => {
  expect(photosFor(LOADED, 'home')).toBe(LOADED)
  expect(photosFor(LOADED, 'away')).toEqual({ list: [], loadedAt: null, key: 'away', failed: false })
})

test('a failed reload keeps this home’s photos but drops another home’s', () => {
  expect(photosFailed(LOADED, 'home')).toEqual({ ...LOADED, failed: true })
  expect(photosFailed(LOADED, 'away')).toEqual({ list: [], loadedAt: null, key: 'away', failed: true })
})

test('photo times are reused for ten minutes, for the same home only', () => {
  expect(photosFresh(LOADED, 'home', LOADED.loadedAt + FRESH_MS - 1)).toBe(true)
  expect(photosFresh(LOADED, 'home', LOADED.loadedAt + FRESH_MS)).toBe(false)
  expect(photosFresh(LOADED, 'away', LOADED.loadedAt)).toBe(false)
  expect(photosFresh({ list: [], loadedAt: null, key: 'home', failed: true }, 'home', 0)).toBe(false)
})



// PLAY

test('Play waits on a photo until it is on screen', () => {
  expect(playStep({ index: 4, shown: 3, count: 13 })).toBe(4)
})

test('Play moves on once the wanted photo is shown, and stops after the newest', () => {
  expect(playStep({ index: 4, shown: 4, count: 13 })).toBe(5)
  expect(playStep({ index: 12, shown: 12, count: 13 })).toBe(null)
})
