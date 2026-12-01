import { expect, test } from 'vitest'
import * as Astronomy from 'astronomy-engine'
import { diskPoint, moonView, project, sunOnMoon } from './moonMap.js'



// HELPERS

const RAD = Math.PI / 180
const KC = { latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }
const SYDNEY = { latitude: -33.87, longitude: 151.21, timeZone: 'Australia/Sydney', country: 'AU' }
const DATE = new Date('2026-12-17T09:00:00Z')

const degLat = v => Math.asin(v[2]) / RAD
const degLon = v => Math.atan2(v[1], v[0]) / RAD



// FACE AND SUN

test('the Moon’s face toward us matches astronomy-engine’s libration', () => {
  for (const iso of ['2026-11-24T14:53Z', '2026-12-01T06:08Z', '2026-12-08T18:51Z']) {
    const date = new Date(iso)
    const view = moonView(date, date, KC)
    const lib = Astronomy.Libration(date)
    const facing = view.forward.map(v => -v)

    expect(Math.abs(degLat(facing) - lib.elat)).toBeLessThan(1.5)
    expect(Math.abs(degLon(facing) - lib.elon)).toBeLessThan(1.5)
  }
})

test('the Sun sits over the same Moon spot NASA’s Dial-A-Moon gives', () => {
  const sun = sunOnMoon(new Date('2026-11-27T00:00:00Z'))

  expect(Math.abs(degLon(sun) - -31.35)).toBeLessThan(0.5)
  expect(Math.abs(degLat(sun) - -1.5)).toBeLessThan(0.5)
})



// LABELS

test('labels land where the pixel math draws the feature', () => {
  for (const place of [KC, SYDNEY]) {
    const view = moonView(DATE, DATE, place)
    const { left, top } = project({ lat: -43.3, lon: -11.2 }, view, 1, { x: 0, y: 0 })
    const back = diskPoint(left * 2 - 1, 1 - top * 2, view)

    expect(back.lat / RAD).toBeCloseTo(-43.3, 1)
    expect(back.lon / RAD).toBeCloseTo(-11.2, 1)
  }
})

test('zooming and panning move labels with the picture', () => {
  const view = moonView(DATE, DATE, KC)
  const tycho = { lat: -43.3, lon: -11.2 }
  const flat = project(tycho, view, 1, { x: 0, y: 0 })
  const pan = { x: (flat.left * 2 - 1), y: (1 - flat.top * 2) }
  const centered = project(tycho, view, 2, pan)

  expect(centered.left).toBeCloseTo(0.5, 5)
  expect(centered.top).toBeCloseTo(0.5, 5)
})

test('Sydney sees the Moon upside down compared to Kansas City', () => {
  const north = moonView(DATE, DATE, KC)
  const south = moonView(DATE, DATE, SYDNEY)

  expect(Math.sign(north.up[2])).toBe(-Math.sign(south.up[2]))
})
