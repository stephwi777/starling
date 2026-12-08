import { beforeEach, expect, test } from 'vitest'
import { forgetForecasts } from '../sky/forecastStore.js'
import { placeWeather, spotClouds } from './spotClouds.js'



// HELPERS

const NOW = new Date('2026-11-19T21:00:00Z')

const time = Array.from({ length: 4 * 24 }, (_, i) => `2026-11-${18 + Math.floor(i / 24)}T${String(i % 24).padStart(2, '0')}:00`)
const clearNight = { timezone: 'America/Chicago', utc_offset_seconds: -21600, hourly_units: {}, hourly: { time, cloud_cover: time.map(() => 0) } }

beforeEach(forgetForecasts)



// CLOUDS

test('tonight’s clouds at a spot use the spot’s own time zone and Tonight’s wording', async () => {
  const asked = []
  const fetcher = async url => {
    asked.push(url)
    return { ok: true, json: async () => clearNight }
  }
  const sentence = await spotClouds({ latitude: 38.63, longitude: -90.2 }, NOW, { fetcher })

  expect(asked[0]).toContain('timezone=auto')
  expect(sentence).toMatch(/^Clear and dark from /)
})

test('if the forecast fails, the spot says so plainly', async () => {
  const fetcher = async () => ({ ok: false, status: 500 })

  await expect(spotClouds({ latitude: 38.63, longitude: -90.2 }, NOW, { fetcher })).resolves.toBe('Couldn’t get clouds right now.')
})

test('a spot that was left behind stops quietly instead of saying the forecast failed', async () => {
  const fetcher = async () => {
    throw new DOMException('Aborted', 'AbortError')
  }

  await expect(spotClouds({ latitude: 38.63, longitude: -90.2 }, NOW, { fetcher })).rejects.toThrow('Aborted')
})



// TIME ZONE

test('a place’s weather also says which time zone the place is in', async () => {
  const fetcher = async () => ({ ok: true, json: async () => clearNight })
  const found = await placeWeather({ latitude: 37.83, longitude: -90.2 }, NOW, { fetcher })

  expect(found.timeZone).toBe('America/Chicago')
  expect(found.clouds).toMatch(/^Clear and dark from /)
})

test('when the forecast fails, the time zone is unknown rather than guessed', async () => {
  const fetcher = async () => ({ ok: false, status: 500 })

  await expect(placeWeather({ latitude: 37.83, longitude: -90.2 }, NOW, { fetcher })).resolves.toEqual({ clouds: 'Couldn’t get clouds right now.', timeZone: null })
})
