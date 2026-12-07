import { expect, test } from 'vitest'
import { colorsState, hazeAt, sleptLong, startState, stillFresh } from './useSkyColors.js'



// HAZE

const air = {
  utc_offset_seconds: 0,
  hourly: { time: ['2026-11-26T18:00', '2026-11-26T21:00'], aerosol_optical_depth: [0.12, null] },
}

test('haze comes from the nearest forecast hour', () => {
  expect(hazeAt(air, new Date('2026-11-26T18:40:00Z'))).toBe(0.12)
})

test('a missing haze value, a far-away time or no haze forecast gives nothing', () => {
  expect(hazeAt(air, new Date('2026-11-26T21:10:00Z'))).toBe(null)
  expect(hazeAt(air, new Date('2026-11-27T12:00:00Z'))).toBe(null)
  expect(hazeAt(null, new Date('2026-11-26T18:00:00Z'))).toBe(null)
})



// STATE

const KEY = '39.1 -94.58'

test('a failed refresh keeps the weather already shown for this place', () => {
  const shown = { key: KEY, weather: { times: [] }, status: 'ready', updated: new Date(0) }

  expect(colorsState(shown, KEY, { error: true })).toBe(shown)
})

test('a failed first request reports the failure', () => {
  expect(colorsState({ key: '', weather: null, status: 'loading' }, KEY, { error: true })).toMatchObject({ key: KEY, weather: null, status: 'failed' })
})

test('new weather is ready', () => {
  const weather = { times: [] }

  expect(colorsState({ key: '', weather: null, status: 'loading' }, KEY, { weather })).toMatchObject({ key: KEY, weather, status: 'ready' })
})

test('trying again shows loading, unless there is weather to keep showing', () => {
  const failed = { key: KEY, weather: null, status: 'failed', updated: null }
  const shown = { key: KEY, weather: { times: [] }, status: 'ready', updated: new Date(0) }

  expect(startState(failed, KEY)).toMatchObject({ key: KEY, weather: null, status: 'loading' })
  expect(startState(shown, KEY)).toBe(shown)
})



// FRESHNESS

const DAY = Date.parse('2026-11-26T06:00:00Z')
const MINUTE = 60 * 1000

test('a remembered forecast is reused only on the same day, for the same retry, while it is fresh', () => {
  const saved = { refresh: 0, day: DAY, at: 0 }

  expect(stillFresh(saved, 0, DAY, 30 * MINUTE)).toBe(true)
  expect(stillFresh(saved, 1, DAY, 30 * MINUTE)).toBe(false)
  expect(stillFresh(saved, 0, DAY + 24 * 60 * MINUTE, 30 * MINUTE)).toBe(false)
  expect(stillFresh(saved, 0, DAY, 90 * MINUTE)).toBe(false)
  expect(stillFresh(undefined, 0, DAY, 0)).toBe(false)
})

test('only a long sleep asks for a new forecast', () => {
  expect(sleptLong(5 * MINUTE)).toBe(false)
  expect(sleptLong(2 * 60 * MINUTE)).toBe(true)
})
