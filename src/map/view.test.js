import { expect, test } from 'vitest'
import { HOME_ZOOM, TOWN_ZOOM, WORLD, fitInside, goesHome, mapPadding, motionOff, moveMap, nudgeIntoView, onScreen, openingView, placeTarget, startView } from './view.js'



// HELPERS

const stLouis = { name: 'St. Louis', latitude: 38.63, longitude: -90.2 }



// START VIEW

test('a view link wins, then home, then the whole world when no place is set', () => {
  expect(startView({ place: stLouis, isSample: false, at: { lat: 10, lon: 20, zoom: 5 } })).toEqual({ center: [20, 10], zoom: 5 })
  expect(startView({ place: stLouis, isSample: false, at: null })).toEqual({ center: [-90.2, 38.63], zoom: HOME_ZOOM })
  expect(startView({ place: stLouis, isSample: true, at: null })).toEqual(WORLD)
})



// MOVING

test('a move with no zoom only slides the map there, keeping how far in you are', () => {
  const calls = []
  const map = { jumpTo: o => calls.push(['jump', o]), easeTo: o => calls.push(['ease', o]), flyTo: o => calls.push(['fly', o]) }
  const padding = mapPadding({ sheet: false, open: true })

  moveMap(map, { center: [1, 2] }, false, padding)
  moveMap(map, { center: [1, 2] }, true, padding)

  expect(calls.map(call => call[0])).toEqual(['ease', 'jump'])
  expect(calls[0][1]).toMatchObject({ center: [1, 2], padding })
  expect(calls[0][1]).not.toHaveProperty('zoom')
  expect(calls[1][1]).toEqual({ center: [1, 2], padding })
})

test('moves jump with no animation when motion is off, and fly otherwise, centering beside the panel', () => {
  const calls = []
  const map = { jumpTo: o => calls.push(['jump', o]), flyTo: o => calls.push(['fly', o]) }
  const padding = mapPadding({ sheet: false, open: true })

  moveMap(map, { center: [1, 2], zoom: 9 }, true, padding)
  moveMap(map, { center: [1, 2], zoom: 9 }, false, padding)

  expect(calls.map(call => call[0])).toEqual(['jump', 'fly'])
  expect(calls[0][1]).toEqual({ center: [1, 2], zoom: 9, padding })
})

test('an area fits the map with room around it, beside the panel (not added to the last move’s), never closer than town zoom', () => {
  const calls = []
  const map = { fitBounds: (bounds, o) => calls.push([bounds, o]) }
  const bounds = [20.26, 43.62, 29.69, 48.27]

  moveMap(map, { bounds }, true, mapPadding({ sheet: false, open: true }))
  moveMap(map, { bounds }, false, mapPadding({ sheet: true, open: true }))

  expect(calls[0]).toEqual([bounds, { padding: { top: 40, right: 40, bottom: 40, left: 426 }, absolutePadding: true, maxZoom: TOWN_ZOOM, animate: false }])
  expect(calls[1][1]).toMatchObject({ padding: { top: 40, right: 40, bottom: 190, left: 40 }, animate: true })
})



test('Pause animations and the reduced motion setting both turn motion off', () => {
  const root = still => ({ classList: { contains: name => still && name === 'still' } })
  const media = reduce => () => ({ matches: reduce })

  expect(motionOff(root(true), media(false))).toBe(true)
  expect(motionOff(root(false), media(true))).toBe(true)
  expect(motionOff(root(false), media(false))).toBe(false)
})



// PADDING

test('the map centers places beside the open panel, or above the phone sheet', () => {
  expect(mapPadding({ sheet: false, open: true })).toEqual({ top: 0, right: 0, bottom: 0, left: 386 })
  expect(mapPadding({ sheet: false, open: false })).toEqual({ top: 0, right: 0, bottom: 0, left: 0 })
  expect(mapPadding({ sheet: true, open: true })).toEqual({ top: 0, right: 0, bottom: 150, left: 0 })
})

test('above a tall phone sheet, the map keeps the place in the strip that still shows', () => {
  expect(mapPadding({ sheet: true, open: true, tall: true, height: 600 })).toEqual({ top: 0, right: 0, bottom: 428, left: 0 })
  expect(mapPadding({ sheet: false, open: true, tall: true, height: 600 })).toEqual({ top: 0, right: 0, bottom: 0, left: 386 })
})



// GOING HOME

test('a newly found home only moves the map when no link or visitor has already placed it', () => {
  expect(goesHome({ isSample: false, linked: false, moved: false })).toBe(true)
  expect(goesHome({ isSample: false, linked: true, moved: false })).toBe(false)
  expect(goesHome({ isSample: false, linked: false, moved: true })).toBe(false)
  expect(goesHome({ isSample: true, linked: false, moved: false })).toBe(false)
})

test('a place opened before the map was ready is where the map starts, unless the link gave its own view', () => {
  const home = { center: [-90.2, 38.63], zoom: HOME_ZOOM }
  const park = { latitude: 37.83, longitude: -90.24 }

  expect(openingView({ view: home, opened: park })).toEqual({ center: [-90.24, 37.83], zoom: TOWN_ZOOM })
  expect(openingView({ view: home, opened: null })).toBe(home)
  expect(openingView({ view: home, opened: park, at: { lat: 1, lon: 2, zoom: 5 } })).toBe(home)
})



// CHOOSING FROM THE LIST

test('a place already on screen only slides into the middle, keeping the zoom', () => {
  expect(placeTarget({ center: [-90, 38], zoom: 7.2, seen: true })).toEqual({ center: [-90, 38] })
})

test('a place off screen flies there, zooming in no further than the home view', () => {
  expect(placeTarget({ center: [-90, 38], zoom: 3, seen: false })).toEqual({ center: [-90, 38], zoom: HOME_ZOOM })
  expect(placeTarget({ center: [-90, 38], zoom: 10, seen: false })).toEqual({ center: [-90, 38], zoom: 10 })
})

test('zoomed far out, even a place on screen gets the home view, so it can be found', () => {
  expect(placeTarget({ center: [-90, 38], zoom: 2, seen: true })).toEqual({ center: [-90, 38], zoom: HOME_ZOOM })
})

test('a point counts as on screen only outside the panel and away from the edges', () => {
  const size = { width: 1000, height: 600 }
  const padding = { top: 0, right: 0, bottom: 0, left: 386 }

  expect(onScreen({ x: 700, y: 300 }, size, padding)).toBe(true)
  expect(onScreen({ x: 300, y: 300 }, size, padding)).toBe(false)
  expect(onScreen({ x: 990, y: 300 }, size, padding)).toBe(false)
  expect(onScreen({ x: 700, y: 595 }, size, padding)).toBe(false)
})

test('a spot under the panel or sheet nudges the map just far enough to show it, and a seen spot stays put', () => {
  const size = { width: 1000, height: 600 }

  expect(nudgeIntoView({ x: 300, y: 300 }, size, { top: 0, right: 0, bottom: 0, left: 386 })).toEqual([-126, 0])
  expect(nudgeIntoView({ x: 200, y: 500 }, size, { top: 0, right: 0, bottom: 400, left: 0 })).toEqual([0, 340])
  expect(nudgeIntoView({ x: 700, y: 300 }, size, { top: 0, right: 0, bottom: 0, left: 386 })).toBe(null)
})



// FITTING INSIDE

test('padding that leaves room for the fit is kept as it is', () => {
  expect(fitInside({ top: 114, right: 0, bottom: 327, left: 0 }, { width: 375, height: 703 })).toEqual({ top: 114, right: 0, bottom: 327, left: 0 })
})

test('padding too big for a short screen shrinks so the fit still has room, edge room included', () => {
  const padding = fitInside({ top: 114, right: 0, bottom: 600, left: 0 }, { width: 375, height: 703 })

  expect(padding.top + padding.bottom + 2 * 40).toBeLessThanOrEqual(703 - 120)
  expect(padding.bottom).toBeGreaterThan(padding.top)
  expect(padding.top).toBeGreaterThanOrEqual(0)
})

test('the panel never squeezes a narrow wide-layout window past its width', () => {
  const padding = fitInside({ top: 0, right: 0, bottom: 152, left: 386 }, { width: 500, height: 375 })

  expect(padding.left + padding.right + 2 * 40).toBeLessThanOrEqual(500 - 120)
  expect(padding.bottom).toBe(152)
})

test('a canvas too small for any padding gets none', () => {
  expect(fitInside({ top: 50, right: 0, bottom: 150, left: 0 }, { width: 150, height: 150 })).toEqual({ top: 0, right: 0, bottom: 0, left: 0 })
})
