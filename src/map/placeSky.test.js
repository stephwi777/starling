import { expect, test } from 'vitest'
import { placeTonight } from './placeSky.js'



// TONIGHT

test('the Moon and full darkness at a place use its own time zone', () => {
  const stacy = { latitude: 38.6708, longitude: -90.3922, timeZone: 'America/Chicago' }

  expect(placeTonight(stacy, new Date('2026-12-10T18:00:00Z'))).toEqual({ moon: 'Sets at 5:54pm', dark: '6:15pm' })
})

test('a place in midnight sun says so instead of a time', () => {
  const svalbard = { latitude: 78.22, longitude: 15.65, timeZone: 'Arctic/Longyearbyen' }

  expect(placeTonight(svalbard, new Date('2026-06-21T12:00:00Z')).dark).toBe('Daylight')
})
