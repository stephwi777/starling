import { expect, test } from 'vitest'
import { MAX_TIME, MIN_TIME, clampTime, farWords, longDate, pickWords, stepTime, sunWords } from './solarWords.js'



// HELPERS

const CHICAGO = 'America/Chicago'
const TOKYO = 'Asia/Tokyo'

function inZone(time, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(time))

  return Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]))
}



// STEPS

test('stepping a month from the 31st lands on the last day of the next month', () => {
  const next = stepTime(Date.UTC(2027, 0, 31, 18), 'months', 1, CHICAGO)

  expect(inZone(next, CHICAGO)).toMatchObject({ month: 2, day: 28 })
})

test('stepping a year from February 29 lands on February 28', () => {
  const next = stepTime(Date.UTC(2028, 1, 29, 18), 'years', 1, CHICAGO)

  expect(inZone(next, CHICAGO)).toMatchObject({ month: 2, day: 28 })
})

test('stepping keeps the time of day, even across a clock change', () => {
  const next = stepTime(Date.UTC(2026, 2, 7, 3, 15), 'days', 3, CHICAGO)

  expect(inZone(next, CHICAGO)).toMatchObject({ month: 3, day: 9, hour: 21, minute: 15 })
})

test('steps count days where your place is, not where your computer is', () => {
  const late = Date.UTC(2026, 11, 31, 16)

  expect(inZone(stepTime(late, 'months', 1, TOKYO), TOKYO)).toMatchObject({ year: 2027, month: 2, day: 1 })
  expect(inZone(stepTime(late, 'months', 1, CHICAGO), CHICAGO)).toMatchObject({ year: 2027, month: 1, day: 31 })
})

test('dates stop at 1900 and 2100', () => {
  expect(stepTime(Date.UTC(1900, 0, 3, 12), 'days', -10, CHICAGO)).toBe(MIN_TIME)
  expect(stepTime(Date.UTC(2100, 11, 1, 12), 'years', 1, CHICAGO)).toBe(MAX_TIME)
  expect(clampTime(MAX_TIME + 1)).toBe(MAX_TIME)
  expect(clampTime(MIN_TIME - 1)).toBe(MIN_TIME)
})

test('the first and last dates read as January 1, 1900 and December 31, 2100 from Hawaii to Japan', () => {
  for (const zone of ['Pacific/Honolulu', CHICAGO, 'Europe/London', TOKYO]) {
    expect(longDate(MIN_TIME, zone)).toBe('Monday, January 1, 1900')
    expect(longDate(MAX_TIME, zone)).toBe('Friday, December 31, 2100')
  }
})



// WORDS

test('distances in plain words', () => {
  expect(sunWords(0.39)).toBe('Less than half as far out as Earth')
  expect(sunWords(0.72)).toBe('About three-quarters as far out as Earth')
  expect(sunWords(1)).toBe('About as far out as Earth')
  expect(sunWords(1.52)).toBe('About 1.5 times as far out as Earth')
  expect(sunWords(5.2)).toBe('About 5 times as far out as Earth')
  expect(farWords(1)).toBe('150 million\u00a0km')
  expect(farWords(30)).toBe('4.5 billion\u00a0km')
  expect(farWords(1, 'US')).toBe('93 million\u00a0mi')
  expect(farWords(30, 'GB')).toBe('2.8 billion\u00a0mi')
})

test('the date reads in full words', () => {
  expect(longDate(Date.UTC(2026, 10, 26, 18), CHICAGO)).toBe('Thursday, November 26, 2026')
})

test('the date is the one at your place, not on your computer', () => {
  const evening = Date.UTC(2026, 11, 7, 3, 30)

  expect(longDate(evening, CHICAGO)).toBe('Sunday, December 6, 2026')
  expect(longDate(evening, TOKYO)).toBe('Monday, December 7, 2026')
})

test('picking a planet says its name and how far out it is, once', () => {
  expect(pickWords('Jupiter', 5.2)).toBe('Jupiter. About 5 times as far out as Earth.')
  expect(pickWords('Earth', 1)).toBe('Earth. About 150 million\u00a0km from the Sun.')
  expect(pickWords('Earth', 1, 'US')).toBe('Earth. About 93 million\u00a0mi from the Sun.')
})
