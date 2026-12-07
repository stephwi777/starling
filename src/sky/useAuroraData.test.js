import { expect, test } from 'vitest'
import { cloudAt } from './auroraPlaces.js'
import { buildData, dueFeeds, weatherUrl } from './useAuroraData.js'



// HELPERS

const OVATION_SAMPLE = { 'Forecast Time': '2026-12-01T03:30:00Z', coordinates: [[0, 65, 10]] }
const NOW = new Date('2026-12-01T03:00:00Z')
const MINUTE = 60 * 1000



// DATA

test('the ring alone is enough to open the page', () => {
  const data = buildData({ ovation: OVATION_SAMPLE }, NOW)

  expect(data.kpRows).toEqual([])
  expect(data.kpNow).toBe(0)
  expect(data.weather).toBeNull()
  expect(data.forecastTime).toEqual(new Date('2026-12-01T03:30:00Z'))
  expect(buildData({}, NOW)).toBeNull()
})

test('Kp now prefers the 3-hour row, and the minute value is kept for Advanced', () => {
  const data = buildData({
    ovation: OVATION_SAMPLE,
    kp: [{ time_tag: '2026-12-01T03:00:00', kp: 1.67, noaa_scale: null }],
    minutes: [{ estimated_kp: 0 }],
    speed: [{ proton_speed: 320 }],
    field: [{ bz_gsm: -3 }],
  }, new Date('2026-12-01T03:20:00Z'))

  expect(data.kpNow).toBe(1.67)
  expect(data.minuteKp).toBe(0)
  expect(data.speed).toBe(320)
  expect(data.bz).toBe(-3)
})

test('one place’s weather is wrapped in a list like several places’', () => {
  expect(buildData({ ovation: OVATION_SAMPLE, weather: { hourly: {} } }, NOW).weather).toHaveLength(1)
})



// CLOUDS

test('clouds read from the nearest hour', () => {
  expect(cloudAt({ hourly: { time: ['2026-12-01T02:00', '2026-12-01T03:00'], cloud_cover: [80, 10] } }, new Date('2026-12-01T03:20:00Z'))).toBe(10)
  expect(cloudAt(null, NOW)).toBeNull()
})

test('the weather request asks for the place first, then the towns, in UTC', () => {
  const url = weatherUrl({ latitude: 39.1, longitude: -94.58 })

  expect(url).toMatch(/^https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=39\.10,64\.80/)
  expect(url).toContain('longitude=-94.58,-147.70')
  expect(url).toContain('hourly=cloud_cover&forecast_days=4&timezone=GMT')
})



// REFRESH

test('a visitor coming back reloads only the feeds past their normal wait', () => {
  const start = NOW.getTime()
  const askedAt = { ovation: start, minutes: start, speed: start, field: start, kp: start, weather: start }

  expect(dueFeeds(askedAt, start + 4 * MINUTE)).toEqual([])
  expect(dueFeeds(askedAt, start + 6 * MINUTE)).toEqual(['ovation', 'minutes', 'speed', 'field'])
  expect(dueFeeds(askedAt, start + 31 * MINUTE)).toEqual(['ovation', 'minutes', 'speed', 'field', 'kp'])
  expect(dueFeeds(askedAt, start + 61 * MINUTE)).toEqual(['ovation', 'minutes', 'speed', 'field', 'kp', 'weather'])
})

test('a feed asked again recently waits its full time', () => {
  const start = NOW.getTime()
  const askedAt = { ovation: start + 3 * MINUTE, minutes: start, speed: start, field: start, kp: start, weather: start }

  expect(dueFeeds(askedAt, start + 6 * MINUTE)).toEqual(['minutes', 'speed', 'field'])
})
