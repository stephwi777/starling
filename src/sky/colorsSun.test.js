import { expect, test } from 'vitest'
import { SAMPLE_PLACE } from '../place/placeStorage.js'
import { localParts } from './night.js'
import { compass } from './words.js'
import { dayStarts, opposite, skyAt, sunEvents } from './colorsSun.js'



// PLACES

const SYDNEY = { latitude: -33.87, longitude: 151.21, timeZone: 'Australia/Sydney' }
const TROMSO = { latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }
const HOUR = 60 * 60 * 1000



// DAYS

test('three local midnights, starting at or before now', () => {
  const now = new Date('2026-11-26T20:00:00Z')
  const days = dayStarts(SAMPLE_PLACE, now)

  expect(days).toHaveLength(3)
  expect(days[0].getTime()).toBeLessThanOrEqual(now.getTime())
  expect(localParts(days[0], SAMPLE_PLACE.timeZone)).toMatchObject({ day: 26, hour: 0, minute: 0 })
  expect(days[1] - days[0]).toBe(24 * HOUR)
  expect(localParts(days[2], SAMPLE_PLACE.timeZone)).toMatchObject({ day: 28, hour: 0 })
})



// SUN

test('the Kansas City sunset in late November is around 5pm toward the southwest', () => {
  const [today] = dayStarts(SAMPLE_PLACE, new Date('2026-11-26T20:00:00Z'))
  const { sunrise, sunset } = sunEvents(SAMPLE_PLACE, today)
  const local = localParts(sunset.time, SAMPLE_PLACE.timeZone)

  expect(local.hour).toBe(16)
  expect(local.minute).toBeGreaterThan(50)
  expect(compass(sunset.az)).toMatch(/southwest/)
  expect(localParts(sunrise.time, SAMPLE_PLACE.timeZone).hour).toBe(7)
})

test('Sydney sunsets swing from southwest in December to northwest in June', () => {
  const december = sunEvents(SYDNEY, dayStarts(SYDNEY, new Date('2026-12-21T02:00:00Z'))[0]).sunset
  const june = sunEvents(SYDNEY, dayStarts(SYDNEY, new Date('2026-06-21T02:00:00Z'))[0]).sunset

  expect(december.az).toBeGreaterThan(235)
  expect(december.az).toBeLessThan(250)
  expect(june.az).toBeGreaterThan(290)
  expect(june.az).toBeLessThan(305)
})

test('a polar night has no sunrise or sunset, without failing', () => {
  const [today] = dayStarts(TROMSO, new Date('2026-12-21T12:00:00Z'))

  expect(sunEvents(TROMSO, today)).toEqual({ sunrise: null, sunset: null })
})



// SKY

test('the Moon is nearly fully lit at the November full Moon', () => {
  const sky = skyAt(SAMPLE_PLACE, new Date('2026-11-24T06:00:00Z'))

  expect(sky.moonLit).toBeGreaterThan(0.95)
  expect(sky).toHaveProperty('sunAlt')
  expect(sky).toHaveProperty('moonAz')
})

test('the opposite direction wraps around north', () => {
  expect(opposite(225)).toBe(45)
  expect(opposite(90)).toBe(270)
})



// AFTER-MIDNIGHT SUNSETS

test('a sunset just after midnight belongs to the evening before it', () => {
  const reykjavik = { latitude: 64.15, longitude: -21.94, timeZone: 'Atlantic/Reykjavik' }
  const [june22] = dayStarts(reykjavik, new Date('2026-06-22T12:00:00Z'), 1)
  const { sunrise, sunset } = sunEvents(reykjavik, june22)

  expect(localParts(sunrise.time, reykjavik.timeZone)).toMatchObject({ day: 22, hour: 2 })
  expect(localParts(sunset.time, reykjavik.timeZone)).toMatchObject({ day: 23, hour: 0 })
})
