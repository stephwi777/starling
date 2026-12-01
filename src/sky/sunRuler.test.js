import { expect, test } from 'vitest'
import { sunRuler } from './sunRuler.js'



// HELPERS

const NOW = new Date('2026-11-27T00:45:00Z')



// RULER

test('a notch every hour for the past week, ending exactly at the newest picture', () => {
  const { notches, home } = sunRuler(NOW, 'America/Chicago')

  expect(notches.length).toBe(7 * 24 + 2)
  expect(notches.at(-1).time).toEqual(NOW)
  expect(notches.at(-2).time).toEqual(new Date('2026-11-27T00:00:00Z'))
  expect(home).toBe(notches.length - 1)
})

test('no extra notch when the newest picture is on the hour', () => {
  const { notches } = sunRuler(new Date('2026-11-27T00:00:00Z'), 'America/Chicago')

  expect(notches.length).toBe(7 * 24 + 1)
})

test('days split at local midnight and are labeled at local noon', () => {
  const { notches, days, today } = sunRuler(NOW, 'America/Chicago')
  const midnights = notches.filter(notch => notch.kind === 'noon')
  const labels = notches.filter(notch => notch.kind === 'midnight')

  expect(midnights[0].time.toISOString()).toMatch(/T06:00:00/)
  expect(labels.every(notch => notch.time.toISOString().includes('T18:00:00'))).toBe(true)
  expect(today).toBe(days.length - 1)
  expect(days[today].day).toBe(26)
})

test('in half-hour time zones, the newest notch just after midnight starts a new day', () => {
  const { notches, days, today } = sunRuler(new Date('2026-11-26T18:45:00Z'), 'Asia/Kolkata')

  expect(notches.at(-1).night).toBe(today)
  expect(days[today].day).toBe(27)
})

test('days follow the visitor’s time zone', () => {
  const { notches } = sunRuler(NOW, 'Asia/Tokyo')

  expect(notches.find(notch => notch.kind === 'noon').time.toISOString()).toMatch(/T15:00:00/)
})
