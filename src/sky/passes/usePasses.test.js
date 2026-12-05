import { expect, test } from 'vitest'
import { isUrgent, searchFrom, withClouds } from './usePasses.js'



// HELPERS

function raw(cover) {
  return { utc_offset_seconds: -21600, hourly: { time: ['2026-12-03T17:00', '2026-12-03T18:00', '2026-12-03T19:00'], cloud_cover: cover } }
}

const PASSES = [
  { id: 'one', peak: new Date('2026-12-04T00:15:20Z') },
  { id: 'two', peak: new Date('2026-12-04T00:55:00Z') },
]



// CLOUDS

test('a pass is cloudy when cloud cover at its hour is 60% or more', () => {
  const marked = withClouds(PASSES, raw([10, 60, 59]))

  expect(marked.map(pass => pass.cloudy)).toEqual([true, false])
  expect(marked.map(pass => pass.cover)).toEqual([60, 59])
})

test('no forecast means we don’t know', () => {
  expect(withClouds(PASSES, null).every(pass => pass.cloudy === null)).toBe(true)
})

test('a pass past the end of the forecast gets no cloud note', () => {
  expect(withClouds([{ id: 'late', peak: new Date('2026-12-09T00:00:00Z') }], raw([90, 90, 90]))[0].cloudy).toBe(null)
})




// TIMING

test('the search starts half an hour before the hour, so a pass under way keeps its real start', () => {
  expect(searchFrom(new Date('2026-12-11T12:38:30Z')).toISOString()).toBe('2026-12-11T11:30:00.000Z')
})

test('the clock ticks fast only near or during a pass', () => {
  const now = new Date('2026-12-04T00:05:00Z')
  const soon = { start: new Date('2026-12-04T00:12:10Z'), end: new Date('2026-12-04T00:18:00Z') }
  const later = { start: new Date('2026-12-04T02:12:10Z'), end: new Date('2026-12-04T02:18:00Z') }

  expect(isUrgent([soon], now)).toBe(true)
  expect(isUrgent([later], now)).toBe(false)
  expect(isUrgent([soon], new Date('2026-12-04T00:15:00Z'))).toBe(true)
})
