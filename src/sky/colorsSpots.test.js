import { expect, test } from 'vitest'
import { SAMPLE_PLACE } from '../place/placeStorage.js'
import { colorsUrl, destination, fetchColors, parseColors, spotsFor, valueAt } from './colorsSpots.js'



// HELPERS

function kmBetween(a, b) {
  const rad = Math.PI / 180
  const dLat = (b.latitude - a.latitude) * rad
  const dLon = (b.longitude - a.longitude) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2

  return 2 * 6371 * Math.asin(Math.sqrt(h))
}



// SPOTS

test('a point 111.2 km east of 0, 0 is about one degree of longitude away', () => {
  const point = destination(0, 0, 90, 111.2)

  expect(point.latitude).toBeCloseTo(0, 2)
  expect(point.longitude).toBeCloseTo(1, 2)
})

test('there is the place, a ring of eight, and two spots toward each of sunrise and sunset', () => {
  const spots = spotsFor(SAMPLE_PLACE, 120, 240)

  expect(spots).toHaveLength(13)
  expect(spots.map(spot => spot.id)).toEqual(['here', 'ring-0', 'ring-45', 'ring-90', 'ring-135', 'ring-180', 'ring-225', 'ring-270', 'ring-315', 'sunset-120', 'sunset-250', 'sunrise-120', 'sunrise-250'])
  expect(spots[0]).toMatchObject({ latitude: SAMPLE_PLACE.latitude, longitude: SAMPLE_PLACE.longitude })
  expect(spots.find(spot => spot.id === 'ring-90').longitude).toBeGreaterThan(SAMPLE_PLACE.longitude)
  expect(kmBetween(SAMPLE_PLACE, spots.find(spot => spot.id === 'sunset-250'))).toBeCloseTo(250, 0)
})



// REQUEST

test('one request asks for every spot and field in unix time', () => {
  const url = colorsUrl(spotsFor(SAMPLE_PLACE, 120, 240))
  const params = new URL(url).searchParams

  expect(url).toContain('https://api.open-meteo.com/v1/forecast')
  expect(params.get('latitude').split(',')).toHaveLength(13)
  expect(params.get('longitude').split(',')).toHaveLength(13)
  expect(params.get('hourly')).toBe('cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,showers,precipitation_probability,temperature_2m,relative_humidity_2m')
  expect(params.get('forecast_days')).toBe('4')
  expect(params.get('timeformat')).toBe('unixtime')
  expect(params.get('timezone')).toBe('GMT')
})

test('a failed request throws', async () => {
  const fetcher = async () => ({ ok: false, status: 500 })

  await expect(fetchColors(spotsFor(SAMPLE_PLACE, 120, 240), undefined, fetcher)).rejects.toThrow('500')
})



// PARSING

const spots = [{ id: 'here' }, { id: 'ring-0' }]
const json = [
  { hourly: { time: [1800000000, 1800003600], cloud_cover_low: [10, 20] } },
  { hourly: { time: [1800000000, 1800003600], cloud_cover_low: [30, null] } },
]

test('unix seconds become milliseconds and spots are keyed by id', () => {
  const weather = parseColors(json, spots)

  expect(weather.times).toEqual([1800000000000, 1800003600000])
  expect(weather.spots.here.cloud_cover_low).toEqual([10, 20])
  expect(weather.spots['ring-0'].cloud_cover_low).toEqual([30, null])
})

test('a single spot answer is accepted too', () => {
  expect(parseColors(json[0], [{ id: 'here' }]).spots.here.cloud_cover_low).toEqual([10, 20])
})

test('values come from the nearest hour, and nothing outside the data', () => {
  const weather = parseColors(json, spots)

  expect(valueAt(weather, 'here', 'cloud_cover_low', new Date(1800003600000 + 20 * 60000))).toBe(20)
  expect(valueAt(weather, 'ring-0', 'cloud_cover_low', new Date(1800003600000))).toBe(null)
  expect(valueAt(weather, 'here', 'cloud_cover_low', new Date(1800003600000 + 2 * 3600000))).toBe(null)
  expect(valueAt(weather, 'missing', 'cloud_cover_low', new Date(1800000000000))).toBe(null)
})
