import { expect, test } from 'vitest'
import { lookupCloud } from './cloudMath.js'
import { ringBounds } from './cloudStyle.js'
import { FRAME_WAIT_MS, FRESH_MS, RETRY_MS, SLEEP_GAP_MS, afterLoad, cloudLookup, cloudScene, keptPhoto, photosDue, photosFailed, photosFor, photosFresh, playStep, ringInView, ringPadding, shouldRefresh, shownAfterLoad, sleptFor } from './cloudScene.js'



// HELPERS

const HOME = { latitude: 38.63, longitude: -90.2 }
const FRAMES = Array.from({ length: 13 }, (_, i) => ({ time: 1_000_000 + i * 900_000, world: 1_000_000, worldNext: null, blend: 0, sharp: true }))
const BASE = { on: true, frames: FRAMES, wanted: 12, shown: FRAMES[12], preload: false, home: HOME, reach: 'near', light: 'normal' }
const NEAR_PLACE = { id: 'near', latitude: 38.2, longitude: -90.6 }
const FAR_PLACE = { id: 'far', latitude: 44.6, longitude: -110.5 }



// SCENE

test('cloudScene is null while clouds are off or before photos load', () => {
  expect(cloudScene({ on: false, frames: FRAMES, wanted: 12, shown: FRAMES[12], preload: false, home: HOME, reach: 'near', light: 'normal' })).toBe(null)
  expect(cloudScene({ on: true, frames: [], wanted: 0, shown: null, preload: false, home: HOME, reach: 'near', light: 'normal' })).toBe(null)
})

test('cloudScene loads only the wanted frame until Play, then all', () => {
  expect(cloudScene({ ...BASE, wanted: 12, shown: FRAMES[12], preload: false }).loading).toEqual([12])
  expect(cloudScene({ ...BASE, preload: true }).loading).toHaveLength(13)
})

test('cloudScene keeps showing the old frame until the wanted one loads', () => {
  expect(cloudScene({ ...BASE, wanted: 4, shown: FRAMES[12] })).toMatchObject({ shown: 12, shownFrame: FRAMES[12], loading: [4] })
})

test('cloudScene shows the wanted frame when nothing has been shown yet', () => {
  expect(cloudScene({ ...BASE, wanted: 12, shown: null })).toMatchObject({ shown: 12, shownFrame: FRAMES[12] })
})

test('after a refresh the photo on screen is found by its time, or is -1 once it has left the list', () => {
  const list = [...FRAMES.slice(1), { ...FRAMES[12], time: FRAMES[12].time + 900_000 }]

  expect(cloudScene({ ...BASE, frames: list, wanted: 12, shown: FRAMES[12] })).toMatchObject({ shown: 11, shownFrame: FRAMES[12], loading: [12] })
  expect(cloudScene({ ...BASE, frames: list, wanted: 12, shown: FRAMES[0] })).toMatchObject({ shown: -1, shownFrame: FRAMES[0] })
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

test('a far-north marker under the faded world picture is neither cloudy nor clear', () => {
  const tromso = { latitude: 69.65, longitude: 18.96 }
  const lookup = cloudLookup({ frame: 'f', home: null, reach: 'world', at: (frame, lon, lat) => lookupCloud(25, lat, lon) })

  expect(lookup(tromso)).toBe(null)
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

test('the ring fit keeps clear of the bottom bar and its offset from the map’s edge', () => {
  expect(ringPadding({ top: 0, right: 0, bottom: 0, left: 386 }, { offset: 40, height: 180, timeline: 112, loaded: true, sheet: false })).toEqual({ top: 0, right: 0, bottom: 220, left: 386 })
})

test('before the timeline has its full height, the ring fit reserves it', () => {
  const none = { top: 0, right: 0, bottom: 0, left: 0 }

  expect(ringPadding(none, { offset: 16, height: 0, timeline: 0, loaded: false, sheet: false }).bottom).toBe(136)
  expect(ringPadding(none, { offset: 16, height: 30, timeline: 30, loaded: false, sheet: false }).bottom).toBe(136)
  expect(ringPadding(none, { offset: 16, height: 60, timeline: 0, loaded: false, sheet: false }).bottom).toBe(196)
  expect(ringPadding(none, { offset: 16, height: 60, timeline: 0, loaded: true, sheet: false }).bottom).toBe(196)
})

test('on phones the bar above the sheet sets the ring’s room, never less than the sheet’s', () => {
  const sheet = { top: 0, right: 0, bottom: 150, left: 0 }

  expect(ringPadding(sheet, { offset: 140, height: 64, timeline: 64, loaded: true, sheet: true }).bottom).toBe(204)
  expect(ringPadding(sheet, { offset: 140, height: 0, timeline: 0, loaded: false, sheet: true }).bottom).toBe(210)
  expect(ringPadding({ ...sheet, bottom: 500 }, { offset: 140, height: 187, timeline: 187, loaded: true, sheet: true }).bottom).toBe(500)
})

test('on a 375 × 703 phone canvas the ring fits between the top buttons and the bar above the sheet', () => {
  const sheet = { top: 0, right: 0, bottom: 150, left: 0 }
  const canvasTop = 109
  const barTop = 485 - canvasTop
  const padding = ringPadding(sheet, { offset: canvasTop + 703 - 672, height: 187, timeline: 187, loaded: true, sheet: true, controls: 223 - canvasTop })

  expect(padding).toEqual({ top: 114, right: 0, bottom: 703 - barTop, left: 0 })
  expect(703 - padding.top - padding.bottom - 2 * 40).toBeGreaterThan(120)
})

test('top controls only lift the ring when they reach lower than the padding already does', () => {
  expect(ringPadding({ top: 0, right: 0, bottom: 0, left: 386 }, { offset: 40, height: 112, timeline: 112, loaded: true, sheet: false, controls: 0 }).top).toBe(0)
  expect(ringPadding({ top: 200, right: 0, bottom: 0, left: 0 }, { offset: 40, height: 112, timeline: 112, loaded: true, sheet: true, controls: 114 }).top).toBe(200)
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

test('Play moves on from a photo that never finishes loading after 4 seconds', () => {
  expect(FRAME_WAIT_MS).toBe(4000)
  expect(playStep({ index: 4, shown: 3, count: 13, waited: FRAME_WAIT_MS - 1 })).toBe(4)
  expect(playStep({ index: 4, shown: 3, count: 13, waited: FRAME_WAIT_MS })).toBe(5)
  expect(playStep({ index: 12, shown: 11, count: 13, waited: FRAME_WAIT_MS })).toBe(null)
})



// REFRESH

test('photos refresh once the newest is older than the freshness limit', () => {
  expect(shouldRefresh({ newest: 1_000_000, now: 1_000_000 + FRESH_MS, hiddenFor: 0 })).toBe(false)
  expect(shouldRefresh({ newest: 1_000_000, now: 1_000_000 + FRESH_MS + 1, hiddenFor: 0 })).toBe(true)
})

test('photos refresh when the page wakes after being hidden longer than the freshness limit', () => {
  expect(shouldRefresh({ newest: 1_000_000, now: 1_000_000, hiddenFor: FRESH_MS + 1 })).toBe(true)
  expect(shouldRefresh({ newest: 1_000_000, now: 1_000_000, hiddenFor: FRESH_MS })).toBe(false)
  expect(shouldRefresh({ newest: null, now: 1_000_000, hiddenFor: FRESH_MS + 1 })).toBe(true)
})

test('with no photos yet only a long sleep asks again', () => {
  expect(shouldRefresh({ newest: null, now: 1_000_000_000, hiddenFor: 0 })).toBe(false)
})

test('after a refresh a slider on the newest photo moves to the new newest', () => {
  const list = [...FRAMES.slice(1), { ...FRAMES[12], time: FRAMES[12].time + 900_000 }]

  expect(keptPhoto({ before: FRAMES, index: 12, list })).toBe(12)
  expect(keptPhoto({ before: FRAMES, index: 12, list: [...list, { ...FRAMES[12], time: FRAMES[12].time + 1_800_000 }] })).toBe(13)
})

test('after a refresh an older photo stays put by its time, or falls back to the newest once gone', () => {
  const list = [...FRAMES.slice(1), { ...FRAMES[12], time: FRAMES[12].time + 900_000 }]

  expect(keptPhoto({ before: FRAMES, index: 5, list })).toBe(4)
  expect(keptPhoto({ before: FRAMES, index: 0, list })).toBe(12)
})

test('a first load, or a refresh that found nothing, starts on the newest', () => {
  expect(keptPhoto({ before: [], index: 0, list: FRAMES })).toBe(12)
  expect(keptPhoto({ before: FRAMES, index: 3, list: [] })).toBe(0)
})

test('a refresh keeps the photo on screen until the new one loads; a first load shows the wanted photo as it arrives', () => {
  const list = [...FRAMES.slice(1), { ...FRAMES[12], time: FRAMES[12].time + 900_000 }]

  expect(shownAfterLoad({ before: FRAMES, shown: FRAMES[12], wanted: list[12] })).toBe(FRAMES[12])
  expect(shownAfterLoad({ before: [], shown: FRAMES[12], wanted: list[12] })).toBe(list[12])
  expect(shownAfterLoad({ before: FRAMES, shown: null, wanted: list[12] })).toBe(list[12])
})

test('after a refresh only the wanted and shown photos reload, unless Play is running', () => {
  const list = FRAMES.map(frame => ({ ...frame, time: frame.time + 900_000 }))
  const stopped = afterLoad({ before: FRAMES, index: 12, shown: FRAMES[12], list, playing: false })
  const played = afterLoad({ before: FRAMES, index: 5, shown: FRAMES[5], list, playing: true })

  expect(stopped).toEqual({ wanted: 12, shown: FRAMES[12], preload: false })
  expect(played).toEqual({ wanted: 4, shown: FRAMES[5], preload: true })
  expect(cloudScene({ ...BASE, frames: list, wanted: stopped.wanted, shown: stopped.shown, preload: stopped.preload }).loading).toEqual([12])
})



// WAKING

test('a tick that comes more than 2 minutes late means the computer slept, for that long', () => {
  expect(SLEEP_GAP_MS).toBe(2 * 60 * 1000)
  expect(sleptFor(60_000)).toBe(0)
  expect(sleptFor(SLEEP_GAP_MS)).toBe(0)
  expect(sleptFor(SLEEP_GAP_MS + 1)).toBe(SLEEP_GAP_MS + 1)
  expect(sleptFor(3 * 60 * 60 * 1000)).toBe(3 * 60 * 60 * 1000)
})

test('photos are due again when the newest is stale, but not until ten minutes after the last ask', () => {
  const now = 10_000_000
  const stale = now - FRESH_MS - 1

  expect(photosDue({ newest: stale, askedAt: now - FRESH_MS, failed: false, now, hiddenFor: 0 })).toBe(true)
  expect(photosDue({ newest: stale, askedAt: now - 60_000, failed: false, now, hiddenFor: 0 })).toBe(false)
  expect(photosDue({ newest: now - 60_000, askedAt: now - FRESH_MS, failed: false, now, hiddenFor: 0 })).toBe(false)
  expect(photosDue({ newest: now - 60_000, askedAt: now - 60_000, failed: false, now, hiddenFor: FRESH_MS + 1 })).toBe(true)
})

test('a first load that failed is tried again after a short wait while the page stays open', () => {
  const now = 10_000_000

  expect(RETRY_MS).toBeGreaterThanOrEqual(2 * 60 * 1000)
  expect(photosDue({ newest: null, askedAt: now - RETRY_MS, failed: true, now, hiddenFor: 0 })).toBe(true)
  expect(photosDue({ newest: null, askedAt: now - RETRY_MS + 1, failed: true, now, hiddenFor: 0 })).toBe(false)
  expect(photosDue({ newest: null, askedAt: now - RETRY_MS, failed: false, now, hiddenFor: 0 })).toBe(false)
  expect(photosDue({ newest: null, askedAt: now, failed: false, now, hiddenFor: FRESH_MS + 1 })).toBe(true)
})
