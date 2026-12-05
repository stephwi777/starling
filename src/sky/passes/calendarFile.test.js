import { expect, test } from 'vitest'
import { passEvent } from './calendarFile.js'



// HELPERS

const PASS = {
  id: 'iss-1', station: 'iss',
  start: new Date('2026-12-04T00:12:10Z'), peak: new Date('2026-12-04T00:15:20Z'), end: new Date('2026-12-04T00:18:00Z'),
  a: { az: 292, alt: 10 }, p: { az: 215, alt: 48, range: 560 }, e: { az: 125, alt: 22 }, ends: 'fades', mag: -3.4,
}



// EVENT

test('the calendar event starts 5 minutes early with a 10-minute reminder', () => {
  const text = passEvent(PASS, 'America/Chicago', new Date('2026-12-03T22:00:00Z'))

  expect(text).toContain('SUMMARY:Watch the ISS fly over')
  expect(text).toContain('DTSTART:20261204T000710Z')
  expect(text).toContain('DTEND:20261204T001800Z')
  expect(text).toContain('TRIGGER:-PT10M')
  expect(text.split('\r\n')[0]).toBe('BEGIN:VCALENDAR')
})

test('the steps go in the description, with commas escaped', () => {
  const text = passEvent(PASS, 'America/Chicago', new Date('2026-12-03T22:00:00Z'))

  expect(text).toContain('DESCRIPTION:6:12pm Appears low in the west-northwest\\n6:15pm Highest: about 5 fists up\\, in the southwest')
})
