import { expect, test } from 'vitest'
import { STALE_DAYS, STAR_NIGHTS, starNightsFor } from './starNights.js'



// HELPERS

const nights = { stacy: { line: 'Free public telescope nights about once a month with the St. Louis Astronomical Society.', club: 'St. Louis Astronomical Society', link: 'https://www.slasonline.org', checked: '2026-12-05' } }



// STAR NIGHTS

test('a place with star nights gets its line and club link', () => {
  expect(starNightsFor({ id: 'stacy' }, new Date('2027-01-01'), nights)).toEqual({ line: nights.stacy.line, club: 'St. Louis Astronomical Society', link: 'https://www.slasonline.org' })
})

test('a line not rechecked for a year is hidden until someone checks it again', () => {
  expect(STALE_DAYS).toBe(365)
  expect(starNightsFor({ id: 'stacy' }, new Date('2027-12-04'), nights)).not.toBeNull()
  expect(starNightsFor({ id: 'stacy' }, new Date('2027-12-06'), nights)).toBeNull()
})

test('places without star nights get nothing', () => {
  expect(starNightsFor({ id: 'hawn' }, new Date('2027-01-01'), nights)).toBeNull()
})

test('every saved line has its words, club, link and a checked date', () => {
  const all = Object.values(STAR_NIGHTS)

  expect(all.length).toBeGreaterThan(0)
  for (const entry of all) {
    expect(entry.line).toMatch(/\.$/)
    expect(entry.club).toBeTruthy()
    expect(entry.link).toMatch(/^https:\/\//)
    expect(entry.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  }
})
