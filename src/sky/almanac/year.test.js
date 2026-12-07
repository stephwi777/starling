import { describe, expect, it, test } from 'vitest'
import { SAMPLE_PLACE } from '../../place/placeStorage.js'
import { sunDay } from './events.js'
import { segments, yearCsv, yearDays, yearLine, yearSummary } from './year.js'



// YEAR

describe('almanac year', () => {
  it('splits a day into night, twilight and day', () => {
    const parts = segments(sunDay(SAMPLE_PLACE, { year: 2026, month: 11, day: 26 }), SAMPLE_PLACE.timeZone)

    expect(parts[0]).toMatchObject({ id: 'night', from: 0 })
    expect(parts.at(-1)).toMatchObject({ id: 'night', to: 1440 })
    expect(parts.map(part => part.id)).toContain('day')
  })

  it('keeps a midnight-Sun day as daylight all day', () => {
    const tromso = { latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }
    const parts = segments(sunDay(tromso, { year: 2026, month: 6, day: 21 }), tromso.timeZone)

    expect(parts).toEqual([{ id: 'day', from: 0, to: 1440 }])
  })

  it('finds the longest and shortest days', () => {
    const days = yearDays(SAMPLE_PLACE, 2026)
    const summary = yearSummary(SAMPLE_PLACE, days)

    expect(days).toHaveLength(365)
    expect(summary.longest.d).toMatchObject({ month: 6 })
    expect(summary.shortest.d).toMatchObject({ month: 12 })
    expect(summary.months).toHaveLength(12)
    expect(summary.months[10].name).toBe('November')
  })

  it('sums up an ordinary year with its longest and shortest days', () => {
    const summary = yearSummary(SAMPLE_PLACE, yearDays(SAMPLE_PLACE, 2026))

    expect(yearLine(summary, SAMPLE_PLACE.timeZone, false)).toBe('Longest day Jun 21 (14 hr 55 min). Shortest day Dec 21 (9 hr 25 min).')
  })

  it('sums up a polar year by when the Sun never sets and never rises', () => {
    const tromso = { latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }
    const summary = yearSummary(tromso, yearDays(tromso, 2026))

    expect(yearLine(summary, tromso.timeZone, false)).toMatch(/^The Sun never sets from May 1\d to Jul 2\d, and never rises from Nov 2\d to Jan 1\d\.$/)
  })

  it('writes the whole year as a spreadsheet', () => {
    const csv = yearCsv(SAMPLE_PLACE, yearDays(SAMPLE_PLACE, 2026))

    expect(csv.split('\n')[0]).toBe('Date,Astronomical dawn,Nautical dawn,Civil dawn,Sunrise,Sunset,Civil dusk,Nautical dusk,Astronomical dusk,Day length')
    expect(csv.trim().split('\n')).toHaveLength(366)
  })
})



// AFTER-MIDNIGHT SUNSETS

test('a sunset just after midnight counts as the latest sunset of the month', () => {
  const reykjavik = { latitude: 64.15, longitude: -21.94, timeZone: 'Atlantic/Reykjavik' }
  const summary = yearSummary(reykjavik, yearDays(reykjavik, 2026))

  expect(summary.months[5].set).toMatch(/^12:0\dam on 2\d$/)
  expect(summary.months[5].rise).toMatch(/^2:5\dam on \d+$/)
})
