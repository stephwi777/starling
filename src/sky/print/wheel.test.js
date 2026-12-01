import { expect, test } from 'vitest'
import * as Astronomy from 'astronomy-engine'
import { dateTicks, directionMarks, horizonPoint, hourName, meridianRa, midnightRa, standardOffset, wheelFrame, wheelRadius, wheelSizes, windowOutline } from './wheel.js'



// PLACES

const ST_LOUIS = { latitude: 38.63, longitude: -90.2 }
const SYDNEY = { latitude: -33.87, longitude: 151.21 }
const LETTER = { width: 612, height: 792 }



// HELPERS

function localSidereal(place, utc) {
  return ((Astronomy.SiderealTime(utc) + place.longitude / 15) * 15 + 720) % 360
}

function raGap(a, b) {
  return Math.abs(((a - b + 540) % 360) - 180)
}



// TIME ZONE

test('standard time is the smaller offset, and summer time is noticed', () => {
  expect(standardOffset('America/Chicago', 2026)).toEqual({ hours: -6, summerTime: true })
  expect(standardOffset('Australia/Sydney', 2026)).toEqual({ hours: 10, summerTime: true })
  expect(standardOffset('Asia/Tokyo', 2026)).toEqual({ hours: 9, summerTime: false })
})



// DIAL

test('turning the date to a time puts the right part of the sky on the meridian in St. Louis', () => {
  const frame = wheelFrame(ST_LOUIS.latitude)
  const tick = midnightRa(2026, 10, 26, ST_LOUIS, -6)
  const eightPm = new Date(Date.UTC(2026, 10, 27, 2))

  expect(raGap(meridianRa(frame, tick, -4), localSidereal(ST_LOUIS, eightPm))).toBeLessThan(0.3)
})

test('the dial works the other way round in the southern hemisphere', () => {
  const frame = wheelFrame(SYDNEY.latitude)
  const tick = midnightRa(2026, 5, 10, SYDNEY, 10)
  const tenPm = new Date(Date.UTC(2026, 5, 10, 12))

  expect(frame.south).toBe(true)
  expect(raGap(meridianRa(frame, tick, -2), localSidereal(SYDNEY, tenPm))).toBeLessThan(0.3)
})

test('a year of date ticks moves all the way around the wheel', () => {
  const ticks = dateTicks(ST_LOUIS, 2027, -6)

  expect(ticks).toHaveLength(365)
  expect(raGap(ticks[0].ra, ticks[182].ra)).toBeGreaterThan(175)
})



// WINDOW

test('the horizon window reaches from the north horizon to the south horizon', () => {
  const north = horizonPoint(38.63, 0)
  const south = horizonPoint(38.63, 180)

  expect(north.dec).toBeCloseTo(51.37, 1)
  expect(south.dec).toBeCloseTo(-51.37, 1)
  expect(Math.abs(north.hourAngle)).toBeCloseTo(180, 5)
})

test('the window stays inside the cover', () => {
  const sizes = wheelSizes(LETTER)
  const frame = wheelFrame(38.63)
  const far = Math.max(...windowOutline(sizes, frame).map(([x, y]) => Math.hypot(x - sizes.cx, y - sizes.cy)))

  expect(far).toBeLessThan(sizes.cover - 8)
  expect(wheelRadius(sizes, frame, 90)).toBe(0)
})

test('direction words swap in the southern hemisphere', () => {
  expect(directionMarks(wheelFrame(40)).map(mark => mark.word)).toEqual(['North', 'East', 'South', 'West'])
  expect(directionMarks(wheelFrame(-34)).map(mark => mark.word)).toEqual(['South', 'West', 'North', 'East'])
})



// HOURS

test('hour labels read like a clock', () => {
  expect([-7, -4, 0, 3, 7].map(hourName)).toEqual(['5 pm', '8', 'Midnight', '3', '7 am'])
})
