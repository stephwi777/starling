import { beforeEach, expect, test } from 'vitest'
import { forgetForecasts } from '../sky/forecastStore.js'
import { cloudAnswer } from './cloudAnswer.js'
import { gridPoints } from './cloudGrid.js'
import { memoryStorage, PLACES, ST_LOUIS } from './cloudFixtures.js'



// HELPERS

const HOME = ST_LOUIS
const NOW = new Date('2026-12-05T21:10:00Z')
const LATE = new Date('2026-12-06T03:30:00Z')
const HOUR = 3600000
const OFFSET = -21600
const first = Math.floor(+NOW / HOUR) * HOUR - 48 * HOUR
const hours = Array.from({ length: 10 * 24 }, (_, i) => first + i * HOUR)

const cover = percent => () => percent
const clearSouth = point => (point.latitude < HOME.latitude ? 10 : 95)
const clearEverywhere = cover(10)
const clearEarly = hour => (hour < Date.parse('2026-12-06T03:00:00Z') ? 10 : 95)
const clearLate = hour => (hour >= Date.parse('2026-12-06T06:00:00Z') ? 10 : 95)
const lateNearHome = (point, hour) => (Math.abs(point.latitude - HOME.latitude) < 0.5 ? clearLate(hour) : clearEarly(hour))

function singlePoint(rule) {
  return {
    timezone: 'America/Chicago',
    utc_offset_seconds: OFFSET,
    hourly_units: {},
    hourly: {
      time: hours.map(hour => new Date(hour + OFFSET * 1000).toISOString().slice(0, 16)),
      cloud_cover: hours.map(hour => rule(hour)),
    },
  }
}

function gridJson(rule) {
  return gridPoints(HOME).map(point => ({ hourly: { time: hours.map(hour => hour / 1000), cloud_cover: hours.map(hour => rule(point, hour)) } }))
}

function fakeOpenMeteo({ home, grid, places = {} }) {
  const asked = { grid: 0, places: 0 }
  const reply = value => (value === 'fail' ? { ok: false, status: 500 } : { ok: true, json: async () => value })

  const fetcher = async (url, { signal } = {}) => {
    if (signal?.aborted) throw new DOMException('stop', 'AbortError')

    const params = new URL(url).searchParams

    if (params.get('hourly') === 'cloud_cover') {
      asked.grid += 1

      return reply(gridJson(grid))
    }

    const latitude = Number(params.get('latitude'))

    if (Math.abs(latitude - HOME.latitude) < 1e-6) return reply(home === 'fail' ? 'fail' : singlePoint(home))

    asked.places += 1

    const place = PLACES.find(candidate => Math.abs(candidate.latitude - latitude) < 1e-6)
    const own = places[place.id]

    return reply(own === 'fail' ? 'fail' : singlePoint(own ?? cover(95)))
  }

  return { fetcher, asked }
}

const ask = (fetcher, now = NOW) => cloudAnswer({ home: HOME, places: PLACES, now, fetcher, storage: memoryStorage() })

beforeEach(forgetForecasts)



// ANSWERS

test('a clear night answers from home’s own forecast and never asks for the grid', async () => {
  const { fetcher, asked } = fakeOpenMeteo({ home: cover(10) })
  const answer = await ask(fetcher)

  expect(answer.text).toBe('Clear skies here all night!')
  expect(answer.rows.length).toBeGreaterThan(0)
  expect(asked.grid).toBe(0)
})

test('cloudy all night names the first candidate that its own forecast confirms', async () => {
  const { fetcher } = fakeOpenMeteo({ home: cover(95), grid: clearSouth, places: { 'state-park-near': cover(10) } })
  const answer = await ask(fetcher)

  expect(answer.text).toMatch(/^Cloudy here all night\. Clear and dark at /)
  expect(answer.place.id).toBe('state-park-near')
})

test('a candidate whose own forecast is cloudy or fails is skipped', async () => {
  const { fetcher } = fakeOpenMeteo({ home: cover(95), grid: clearEverywhere, places: { 'certified-far': 'fail', 'state-park-near': cover(95), 'forest-far': cover(10) } })

  expect((await ask(fetcher)).place.id).toBe('forest-far')
})

test('no more than 3 candidates are double-checked', async () => {
  const { fetcher, asked } = fakeOpenMeteo({ home: cover(95), grid: clearEverywhere, places: {} })
  const answer = await ask(fetcher)

  expect(asked.places).toBe(3)
  expect(answer.link).toEqual({ to: '/tonight', text: 'Maybe tomorrow?' })
})

test('a place that is clear right now says so instead of naming a past start time', async () => {
  const { fetcher } = fakeOpenMeteo({ home: cover(95), grid: clearEverywhere, places: { 'certified-far': cover(10) } })

  expect((await ask(fetcher, LATE)).text).toBe('Cloudy here for the rest of the night. Clear and dark now at certified-far, 120 mi north.')
})

test('places whose clear spell has passed are neither named nor double-checked', async () => {
  const { fetcher, asked } = fakeOpenMeteo({ home: cover(95), grid: lateNearHome, places: { 'certified-far': clearEarly, 'forest-far': clearEarly, 'viewpoint-near': clearLate } })
  const answer = await ask(fetcher, LATE)

  expect(answer.place.id).toBe('viewpoint-near')
  expect(answer.text).toMatch(/^Cloudy here for the rest of the night\. Clear and dark at viewpoint-near, 20 mi east, from /)
  expect(asked.places).toBe(2)
})

test('a failed home forecast says so and keeps no rows', async () => {
  const { fetcher } = fakeOpenMeteo({ home: 'fail' })

  expect(await ask(fetcher)).toEqual({ text: 'Couldn’t get the cloud forecast right now.', rows: [] })
})

test('a failed grid says it is cloudy here and keeps the rows', async () => {
  const fetcher = async url => (new URL(url).searchParams.get('hourly') === 'cloud_cover' ? { ok: false, status: 429 } : { ok: true, json: async () => singlePoint(cover(95)) })
  const answer = await ask(fetcher)

  expect(answer.text).toBe('Cloudy here all night.')
  expect(answer.rows.length).toBeGreaterThan(0)
})

test('a failed grid late in the night says cloudy here for the rest of the night', async () => {
  const fetcher = async url => (new URL(url).searchParams.get('hourly') === 'cloud_cover' ? { ok: false, status: 429 } : { ok: true, json: async () => singlePoint(cover(95)) })

  expect((await ask(fetcher, LATE)).text).toBe('Cloudy here for the rest of the night.')
})

test('no clear place late in the night says for the rest of the night', async () => {
  const { fetcher } = fakeOpenMeteo({ home: cover(95), grid: clearEverywhere, places: {} })

  expect((await ask(fetcher, LATE)).text).toBe('Cloudy here and within 150 miles for the rest of the night.')
})



// ABORTING

test('an aborted check rejects with AbortError instead of answering', async () => {
  const controller = new AbortController()

  controller.abort()

  const fetcher = async (_, { signal }) => {
    if (signal.aborted) throw new DOMException('stop', 'AbortError')
  }

  await expect(cloudAnswer({ home: HOME, places: PLACES, now: NOW, signal: controller.signal, fetcher, storage: memoryStorage() })).rejects.toMatchObject({ name: 'AbortError' })
})
