import { describe, expect, it, test } from 'vitest'
import { addDays, addMonths, atHour, bounds, clockShift, daysIn, fromKey, keyOf, localMidnight, noonOf, skipped } from './days.js'



// SETTINGS

const ZONE = 'America/Chicago'
const HOUR = 60 * 60 * 1000



// DAYS

describe('almanac days', () => {
  it('finds local midnight on the day the clocks go back', () => {
    expect(localMidnight({ year: 2026, month: 11, day: 1 }, ZONE).toISOString()).toBe('2026-11-01T05:00:00.000Z')
  })

  it('makes the clock-change day 25 hours long', () => {
    const { start, end } = bounds({ year: 2026, month: 11, day: 1 }, ZONE)

    expect((end - start) / HOUR).toBe(25)
  })

  it('names which way the clocks change', () => {
    expect(clockShift({ year: 2026, month: 11, day: 1 }, ZONE)).toBe('back')
    expect(clockShift({ year: 2026, month: 3, day: 8 }, ZONE)).toBe('forward')
    expect(clockShift({ year: 2026, month: 11, day: 26 }, ZONE)).toBeNull()
  })

  it('reads and writes date keys inside 1900 to 2100 only', () => {
    expect(keyOf({ year: 2026, month: 3, day: 8 })).toBe('2026-03-08')
    expect(fromKey('2026-03-08')).toEqual({ year: 2026, month: 3, day: 8 })
    expect(fromKey('1850-01-01')).toBeNull()
    expect(fromKey('2101-01-01')).toBeNull()
    expect(fromKey('nonsense')).toBeNull()
    expect(fromKey('2026-02-30')).toBeNull()
  })

  it('steps days and months', () => {
    expect(addDays({ year: 2026, month: 12, day: 31 }, 1)).toEqual({ year: 2027, month: 1, day: 1 })
    expect(addMonths({ year: 2026, month: 1, day: 31 }, 1)).toEqual({ year: 2026, month: 2, day: 1 })
    expect(daysIn(2028, 2)).toBe(29)
  })

  it('finds local noon', () => {
    expect(noonOf({ year: 2026, month: 11, day: 26 }, ZONE).toISOString()).toBe('2026-11-26T18:00:00.000Z')
  })
})



// MIDNIGHT CLOCK CHANGES

test('a clock change at midnight still starts the day on that date', () => {
  const d = { year: 2026, month: 3, day: 29 }
  const { start, end } = bounds(d, 'Asia/Beirut')

  expect(end - start).toBe(23 * 60 * 60 * 1000)
  expect(clockShift(d, 'Asia/Beirut')).toBe('forward')
})



// SKIPPED DAYS

test('a date the clocks jumped over is a skipped day', () => {
  expect(skipped({ year: 2011, month: 12, day: 30 }, 'Pacific/Apia')).toBe(true)
  expect(skipped({ year: 2011, month: 12, day: 29 }, 'Pacific/Apia')).toBe(false)
  expect(skipped({ year: 2026, month: 11, day: 1 }, ZONE)).toBe(false)
})

test('a clock hour falls where the clock really shows it on a 25-hour day', () => {
  const d = { year: 2026, month: 11, day: 1 }

  expect(atHour(d, 6, ZONE).toISOString()).toBe('2026-11-01T12:00:00.000Z')
  expect(atHour(d, 24, ZONE).getTime()).toBe(bounds(d, ZONE).end.getTime())
})
