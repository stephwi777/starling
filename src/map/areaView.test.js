import { expect, test } from 'vitest'
import COUNTRY_BOUNDS from './countryBounds.json'
import { areaView } from './areaView.js'
import { TOWN_ZOOM } from './view.js'



// HELPERS

const KM_PER_DEGREE = 111.32
const result = (feature, country = '') => ({ feature, country, latitude: 46, longitude: 25 })
const widthKm = ({ bounds: [west, , east] }) => (east - west) * KM_PER_DEGREE * Math.cos((46 * Math.PI) / 180)



// COUNTRIES

test('a country fits its whole main area', () => {
  expect(areaView(result('PCLI', 'RO'))).toEqual({ bounds: COUNTRY_BOUNDS.RO })
  expect(areaView(result('TERR', 'PR'))).toEqual({ bounds: COUNTRY_BOUNDS.PR })
})

test('a country missing from the table still fits a country-sized box', () => {
  expect(widthKm(areaView(result('PCLI', 'ZZ')))).toBeCloseTo(1200, -1)
})



// OTHER AREAS

test('big areas fit a box sized by their kind, so any screen shows all of it', () => {
  expect(widthKm(areaView(result('MTS')))).toBeCloseTo(1000, -1)
  expect(widthKm(areaView(result('ADM1')))).toBeCloseTo(600, -1)
  expect(widthKm(areaView(result('ISL')))).toBeCloseTo(80, -1)
})

test('an area box is centered on the place and is as tall as it is wide', () => {
  const [west, south, east, north] = areaView(result('MTS')).bounds

  expect((west + east) / 2).toBeCloseTo(25)
  expect((south + north) / 2).toBeCloseTo(46)
  expect((north - south) * KM_PER_DEGREE).toBeCloseTo(1000, -1)
})

test('an area box near the poles stops short of them', () => {
  const [, south, , north] = areaView({ feature: 'CONT', country: '', latitude: 80, longitude: 0 }).bounds

  expect(north).toBeLessThanOrEqual(85)
  expect(south).toBeGreaterThanOrEqual(-85)
})

test('towns and anything unknown open at town zoom', () => {
  expect(areaView(result('PPL'))).toEqual({ center: [25, 46], zoom: TOWN_ZOOM })
  expect(areaView(result(''))).toEqual({ center: [25, 46], zoom: TOWN_ZOOM })
})



// COUNTRY TABLE

test('every country box is sensible and never wraps the whole world', () => {
  for (const [code, [west, south, east, north]] of Object.entries(COUNTRY_BOUNDS)) {
    expect(west, code).toBeLessThanOrEqual(east)
    expect(south, code).toBeLessThanOrEqual(north)
    expect(east - west, code).toBeLessThan(180)
  }
})

test('far-off islands and territories are left out of the main area', () => {
  expect(COUNTRY_BOUNDS.US[0]).toBeGreaterThan(-130)
  expect(COUNTRY_BOUNDS.FR[0]).toBeGreaterThan(-6)
  expect(COUNTRY_BOUNDS.ES[0]).toBeGreaterThan(-10)
  expect(COUNTRY_BOUNDS.RU[0]).toBeGreaterThan(25)
  expect(COUNTRY_BOUNDS.FJ[2] - COUNTRY_BOUNDS.FJ[0]).toBeLessThan(10)
})
