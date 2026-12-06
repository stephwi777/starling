import * as Astronomy from 'astronomy-engine'
import { expect, test } from 'vitest'
import { SAMPLE_PLACE } from '../../place/placeStorage.js'
import { buildNight } from '../night.js'
import { daytimeWords, openingTime, rulerMarks, rulerRange, sunNeverSets, timeLine } from './domeTime.js'

const TROMSO = { name: 'Tromsø', latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }



// OPENING

test('daytime opens at astronomical dusk', () => {
  const now = new Date('2026-11-26T20:00Z')
  const night = buildNight(SAMPLE_PLACE, 0, now)
  const opening = openingTime(SAMPLE_PLACE, now)

  expect(opening.daytime).toBe(true)
  expect(opening.time.getTime()).toBe(night.astroDusk.getTime())
})

test('after dark it opens at now', () => {
  const now = new Date('2026-11-27T03:40Z')
  const opening = openingTime(SAMPLE_PLACE, now)

  expect(opening.daytime).toBe(false)
  expect(opening.time.getTime()).toBe(now.getTime())
})

test('midsummer Tromso opens without throwing and marks have no null times', () => {
  const now = new Date('2026-06-21T12:00Z')
  const opening = openingTime(TROMSO, now)
  const night = buildNight(TROMSO, 0, now)

  expect(opening.time).toBeInstanceOf(Date)
  expect(rulerMarks(night, night.observer).every(mark => mark.time instanceof Date)).toBe(true)
})



// RANGE

test('polar night range is at least 12 hours', () => {
  const night = buildNight(TROMSO, 0, new Date('2026-12-21T12:00Z'))
  const { start, end } = rulerRange(night)

  expect(end - start).toBeGreaterThanOrEqual(12 * 3600000)
})

test('range reaches 30 minutes past sunset and sunrise', () => {
  const night = buildNight(SAMPLE_PLACE, 0, new Date('2026-11-26T20:00Z'))
  const { start, end } = rulerRange(night)

  expect(start.getTime()).toBe(night.sunset.getTime() - 30 * 60000)
  expect(end.getTime()).toBe(night.sunrise.getTime() + 30 * 60000)
})



// MARKS

test('marks are sorted and labelled', () => {
  const night = buildNight(SAMPLE_PLACE, 0, new Date('2026-11-26T20:00Z'))
  const marks = rulerMarks(night, night.observer)
  const keys = marks.map(mark => mark.key)

  expect(keys).toContain('sunset')
  expect(keys).toContain('dark')
  expect(keys).toContain('dawn')
  expect(keys).toContain('sunrise')
  expect(marks.find(mark => mark.key === 'dark').label).toBe('Dark')
  expect(marks.map(mark => mark.time.getTime())).toEqual(marks.map(mark => mark.time.getTime()).sort((a, b) => a - b))
})



// TIME LINE

test('timeLine is null at now and Tonight two hours later', () => {
  const now = new Date('2026-11-27T03:40Z')
  const night = buildNight(SAMPLE_PLACE, 0, now)

  expect(timeLine(now, now, night, SAMPLE_PLACE.timeZone, SAMPLE_PLACE)).toBeNull()
  expect(timeLine(new Date(now.getTime() + 2 * 3600000), now, night, SAMPLE_PLACE.timeZone, SAMPLE_PLACE)).toBe('Tonight')
})

test('timeLine names another night by its day', () => {
  const now = new Date('2026-11-27T03:40Z')
  const night = buildNight(SAMPLE_PLACE, 0, now)
  const later = new Date('2026-11-30T03:40Z')

  expect(timeLine(later, now, night, SAMPLE_PLACE.timeZone, SAMPLE_PLACE)).toMatch(/November 29/)
})

test('mid-morning, the opening time still reads Tonight', () => {
  const now = new Date('2026-12-01T15:00Z')
  const night = buildNight(SAMPLE_PLACE, 0, now)

  expect(timeLine(openingTime(SAMPLE_PLACE, now).time, now, night, SAMPLE_PLACE.timeZone, SAMPLE_PLACE)).toBe('Tonight')
})

test('just before sunrise it never opens in the past', () => {
  const sunrise = Astronomy.SearchRiseSet('Sun', new Astronomy.Observer(SAMPLE_PLACE.latitude, SAMPLE_PLACE.longitude, 0), 1, new Date('2026-11-28T00:00Z'), 1).date
  const now = new Date(sunrise.getTime() - 2 * 60000)

  expect(openingTime(SAMPLE_PLACE, now).time.getTime()).toBeGreaterThanOrEqual(now.getTime())
})

test('times inside the ruler padding read Tonight', () => {
  const now = new Date('2026-11-27T03:40Z')
  const night = buildNight(SAMPLE_PLACE, 0, now)

  expect(timeLine(new Date(night.sunset.getTime() - 20 * 60000), now, night, SAMPLE_PLACE.timeZone, SAMPLE_PLACE)).toBe('Tonight')
  expect(timeLine(new Date(night.sunset.getTime() + 20 * 60000), now, night, SAMPLE_PLACE.timeZone, SAMPLE_PLACE)).toBe('Tonight')
})

test('only tonight reads Tonight, later nights read their day', () => {
  const nows = ['2026-11-27T03:40Z', '2026-11-27T15:00Z', '2026-11-27T22:00Z']

  nows.forEach(text => {
    const now = new Date(text)

    ;[0, 1, 2].forEach(index => {
      const night = buildNight(SAMPLE_PLACE, index, now)
      const time = new Date(night.sunset.getTime() + 60 * 60000)
      const line = timeLine(time, now, night, SAMPLE_PLACE.timeZone, SAMPLE_PLACE)

      if (index === 0) expect(line).toBe('Tonight')
      else expect(line).toMatch(/\d/)
    })
  })
})



test('midsummer in Tromsø is a night when the Sun never sets, and Kansas City is not', () => {
  expect(sunNeverSets(buildNight(TROMSO, 0, new Date('2026-06-21T10:00Z')))).toBe(true)
  expect(sunNeverSets(buildNight(SAMPLE_PLACE, 0, new Date('2026-06-21T18:00Z')))).toBe(false)
})



test('a daytime opening is explained in words for screen readers', () => {
  expect(daytimeWords(false, '6:31pm')).toBe('It’s daytime, so the dome shows tonight at 6:31pm.')
  expect(daytimeWords(true, '12:40am')).toBe('The Sun doesn’t set here tonight, so the dome shows the darkest part of the night.')
})
