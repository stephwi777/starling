import { expect, test } from 'vitest'
import { MAX_TIME, MIN_TIME, clampTime, farWords, longDate, pickWords, stepTime, sunWords } from './solarWords.js'



// STEPS

test('stepping a month from the 31st lands on the last day of the next month', () => {
  const next = new Date(stepTime(new Date(2027, 0, 31, 12).getTime(), 'months', 1))

  expect([next.getMonth(), next.getDate()]).toEqual([1, 28])
})

test('stepping a year from February 29 lands on February 28', () => {
  const next = new Date(stepTime(new Date(2028, 1, 29, 12).getTime(), 'years', 1))

  expect([next.getMonth(), next.getDate()]).toEqual([1, 28])
})

test('stepping keeps the time of day', () => {
  const next = new Date(stepTime(new Date(2026, 10, 26, 21, 15).getTime(), 'days', 3))

  expect([next.getDate(), next.getHours(), next.getMinutes()]).toEqual([29, 21, 15])
})

test('dates stop at 1900 and 2100', () => {
  expect(stepTime(new Date(1900, 0, 3).getTime(), 'days', -10)).toBe(MIN_TIME)
  expect(stepTime(new Date(2100, 11, 1).getTime(), 'years', 1)).toBe(MAX_TIME)
  expect(clampTime(MAX_TIME + 1)).toBe(MAX_TIME)
  expect(clampTime(MIN_TIME - 1)).toBe(MIN_TIME)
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
  expect(longDate(new Date(2026, 10, 26).getTime())).toBe('Thursday, November 26, 2026')
})

test('picking a planet says its name and how far out it is, once', () => {
  expect(pickWords('Jupiter', 5.2)).toBe('Jupiter. About 5 times as far out as Earth.')
  expect(pickWords('Earth', 1)).toBe('Earth. About 150 million\u00a0km from the Sun.')
  expect(pickWords('Earth', 1, 'US')).toBe('Earth. About 93 million\u00a0mi from the Sun.')
})
