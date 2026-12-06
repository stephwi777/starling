import { expect, test } from 'vitest'
import * as Astronomy from 'astronomy-engine'
import { SAMPLE_PLACE } from '../../place/placeStorage.js'
import { observerFor } from '../night.js'
import { ofDate } from '../fastSky.js'
import { altAzOf } from './view.js'
import { prepareSky, skyAt, starGlow, starLimit, horizonVector, starItem } from './skyAt.js'



// HELPERS

const KANSAS_CITY = SAMPLE_PLACE
const SYDNEY = { ...SAMPLE_PLACE, latitude: -33.87, longitude: 151.21, timeZone: 'Australia/Sydney' }

function starVector(sky, prepared, hip) {
  const i = prepared.stars.hip.indexOf(hip)

  return [sky.stars[i * 3], sky.stars[i * 3 + 1], sky.stars[i * 3 + 2]]
}

function gap(a, b) {
  return Math.abs(((a - b + 540) % 360) - 180)
}



// TESTS

test('Polaris stands at the place’s latitude', () => {
  const time = new Date('2026-11-27T03:40Z')
  const prepared = prepareSky(time)
  const sky = skyAt(time, KANSAS_CITY, prepared)

  const alt = altAzOf(starVector(sky, prepared, 11767)).alt

  expect(Math.abs(alt - KANSAS_CITY.latitude)).toBeLessThan(0.8)
})

test('star positions match astronomy-engine within 0.1°', () => {
  const time = new Date('2026-11-27T03:40Z')
  const prepared = prepareSky(time)
  const rotation = Astronomy.Rotation_EQJ_EQD(time)

  for (const place of [KANSAS_CITY, SYDNEY]) {
    const sky = skyAt(time, place, prepared)

    for (const [name, hip, ra, dec] of [['Sirius', 32349, 6.7525, -16.716], ['Vega', 91262, 18.6156, 38.784]]) {
      const date = ofDate(ra, dec, rotation)
      const truth = Astronomy.Horizon(time, observerFor(place), date.ra, date.dec, null)
      const found = altAzOf(starVector(sky, prepared, hip))

      expect(Math.abs(found.alt - truth.altitude), name).toBeLessThan(0.1)
      if (Math.abs(truth.altitude) < 85) expect(gap(found.az, truth.azimuth), name).toBeLessThan(0.1)
    }
  }
})

test('from Sydney, Crux is up on a November morning', () => {
  const time = new Date('2026-11-26T18:00Z')
  const sky = skyAt(time, SYDNEY, prepareSky(time))

  expect(altAzOf(sky.shapes.find(s => s.item.id === 'Crux').label).alt).toBeGreaterThan(0)
})

test('a bright Moon hides faint stars', () => {
  expect(starLimit({ sunAlt: -30, moonAlt: 30, moonLit: 0.91 })).toBeCloseTo(4.6, 5)
  expect(starLimit({ sunAlt: -30, moonAlt: -5, moonLit: 0.91 })).toBe(6.2)
  expect(starLimit({ sunAlt: -30, moonAlt: 30, moonLit: 0.4 })).toBeGreaterThan(4.6)
  expect(starLimit({ sunAlt: -30, moonAlt: 30, moonLit: 0.4 })).toBeLessThan(6.2)
  expect(starLimit({ sunAlt: 10, moonAlt: 30, moonLit: 0.4 })).toBe(1.5)
})

test('stars come out a few at a time as the Sun sinks and the Moon sets', () => {
  let last = starLimit({ sunAlt: 5, moonAlt: -5, moonLit: 0 })

  for (let sunAlt = 5; sunAlt >= -24; sunAlt -= 0.25) {
    const next = starLimit({ sunAlt, moonAlt: -5, moonLit: 0 })

    expect(next).toBeGreaterThanOrEqual(last)
    expect(next - last).toBeLessThan(0.15)
    last = next
  }

  expect(starLimit({ sunAlt: -8, moonAlt: -5, moonLit: 0 })).toBeGreaterThan(2.5)
  expect(starLimit({ sunAlt: -8, moonAlt: -5, moonLit: 0 })).toBeLessThan(5)
})

test('stars fade out around sunrise instead of vanishing at once', () => {
  expect(starGlow(5)).toBe(0)
  expect(starGlow(-3)).toBe(1)
  expect(starGlow(0)).toBeGreaterThan(0)
  expect(starGlow(0)).toBeLessThan(1)
})

test('Jupiter’s four moons sit within 0.3° of Jupiter', () => {
  const time = new Date('2026-11-27T03:40Z')
  const sky = skyAt(time, KANSAS_CITY, prepareSky(time))
  const jupiter = sky.bodies.find(b => b.item.id === 'Jupiter').v

  expect(sky.jupiterMoons).toHaveLength(4)
  for (const moon of sky.jupiterMoons) {
    const dot = moon.v[0] * jupiter[0] + moon.v[1] * jupiter[1] + moon.v[2] * jupiter[2]

    expect(Math.acos(Math.min(1, dot)) * 180 / Math.PI, moon.name).toBeLessThan(0.3)
  }
})

test('Jupiter’s moons match astronomy-engine’s light-time method within 3 arcseconds', () => {
  const time = new Date('2026-11-27T10:00Z')
  const sky = skyAt(time, KANSAS_CITY, prepareSky(time))
  const jupiter = Astronomy.GeoVector('Jupiter', time, true)
  const seen = Astronomy.MakeTime(time).AddDays(-jupiter.Length() / Astronomy.C_AUDAY)
  const moons = Astronomy.JupiterMoons(seen)
  const rotation = Astronomy.Rotation_EQJ_EQD(time)
  const lst = (Astronomy.SiderealTime(time) + KANSAS_CITY.longitude / 15 + 24) % 24

  for (const key of ['io', 'europa', 'ganymede', 'callisto']) {
    const state = moons[key]
    const vector = new Astronomy.Vector(jupiter.x + state.x, jupiter.y + state.y, jupiter.z + state.z, jupiter.t)
    const equator = Astronomy.EquatorFromVector(Astronomy.RotateVector(rotation, vector))
    const expected = horizonVector(equator.ra, equator.dec, lst, KANSAS_CITY.latitude)
    const got = sky.jupiterMoons.find(moon => moon.name.toLowerCase() === key).v
    const dot = expected[0] * got[0] + expected[1] * got[1] + expected[2] * got[2]

    expect(Math.acos(Math.min(1, dot)) * 180 / Math.PI * 3600, key).toBeLessThan(3)
  }
})

test('the horizon vector and the items have the agreed shapes', () => {
  const time = new Date('2026-11-27T03:40Z')
  const prepared = prepareSky(time)
  const sky = skyAt(time, KANSAS_CITY, prepared)

  expect(horizonVector(0, 90, 0, 40)[2]).toBeCloseTo(Math.sin(40 * Math.PI / 180), 5)
  expect(sky.bodies.map(b => b.item.id)).toEqual(['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'])
  expect(sky.bodies.find(b => b.item.id === 'Moon').sizeDeg).toBeGreaterThan(0.45)
  expect(sky.bodies.find(b => b.item.id === 'Moon').sizeDeg).toBeLessThan(0.6)
  expect(starItem(prepared, prepared.stars.hip.indexOf(32349))).toMatchObject({ kind: 'star', id: 'HIP 32349', name: 'Sirius' })
  expect(starItem(prepared, 4000)).toMatchObject({ kind: 'faint' })
  expect(sky.stars).toHaveLength(prepared.stars.ra.length * 3)
  expect(sky.deep[0].item.kind).toBe('deep')
  expect(sky.borders.length).toBeGreaterThan(50)
})
