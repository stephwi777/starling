import { describe, expect, it, test } from 'vitest'
import { SAMPLE_PLACE } from '../../place/placeStorage.js'
import { bodyDay, nightOf, planetFacts, sunBands, sunDay, upRuns } from './events.js'



// SETTINGS

const ZONE = 'America/Chicago'
const NOV_26 = { year: 2026, month: 11, day: 26 }
const TROMSO = { name: 'Tromsø', latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }

function minutes(date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, hourCycle: 'h23', hour: 'numeric', minute: 'numeric' }).formatToParts(date)
  const value = type => Number(parts.find(part => part.type === type).value)

  return value('hour') * 60 + value('minute') + date.getSeconds() / 60
}

function near(date, hour, minute) {
  expect(Math.abs(minutes(date) - (hour * 60 + minute))).toBeLessThanOrEqual(1)
}



// SUN

describe('almanac sun', () => {
  it('matches the published Kansas City times for Nov 26, 2026', () => {
    const sun = sunDay(SAMPLE_PLACE, NOV_26)

    near(sun.astroDawn, 5, 39)
    near(sun.nauticalDawn, 6, 11)
    near(sun.civilDawn, 6, 44)
    near(sun.rise, 7, 13)
    near(sun.set, 16, 57)
    near(sun.civilDusk, 17, 26)
    near(sun.nauticalDusk, 17, 59)
    near(sun.astroDusk, 18, 31)
  })

  it('keeps the Sun up all day in a Tromsø June', () => {
    const sun = sunDay(TROMSO, { year: 2026, month: 6, day: 21 })
    const bands = sunBands(TROMSO, { year: 2026, month: 6, day: 21 })

    expect(sun.rise).toBeNull()
    expect(sun.set).toBeNull()
    expect(sun.length).toBeNull()
    expect(bands.map(band => band.id)).toEqual(['day'])
  })

  it('keeps the Sun down all day in a Tromsø December', () => {
    const bands = sunBands(TROMSO, { year: 2026, month: 12, day: 21 })

    expect(bands.some(band => band.id === 'day')).toBe(false)
  })
})



// MOON AND PLANETS

describe('almanac moon and planets', () => {
  it('has no moonrise on Nov 2, 2026 in Kansas City', () => {
    const moon = bodyDay(SAMPLE_PLACE, 'Moon', { year: 2026, month: 11, day: 2 })

    expect(moon.rise).toBeNull()
    expect(moon.set).not.toBeNull()
  })

  it('gives each event a direction', () => {
    const jupiter = bodyDay(SAMPLE_PLACE, 'Jupiter', NOV_26)

    expect(jupiter.riseAz).toBeGreaterThan(0)
    expect(jupiter.top.alt).toBeGreaterThan(0)
  })

  it('describes where a planet sits', () => {
    const facts = planetFacts(SAMPLE_PLACE, 'Venus', new Date('2026-12-07T18:00:00Z'))

    expect(facts.note).toBe('Morning sky')
    expect(facts.mag).toBeLessThan(-4)
    expect(facts.constellation).toBeTypeOf('string')
  })

  it('finds stretches above the horizon', () => {
    const runs = upRuns(SAMPLE_PLACE, 'Moon', NOV_26)

    expect(runs.length).toBeGreaterThan(0)
    expect(runs.every(run => run.to > run.from)).toBe(true)
  })
})



// NIGHT

describe('almanac night', () => {
  it('measures the night of Nov 26, 2026', () => {
    const { night, dark, moonlessTotal } = nightOf(SAMPLE_PLACE, NOV_26)

    expect((night.sunrise - night.sunset) / 3600000).toBeGreaterThan(14)
    near(dark.from, 18, 31)
    expect(moonlessTotal).toBeGreaterThanOrEqual(0)
  })
})



// AFTER-MIDNIGHT SUNSETS

const FAIRBANKS = { latitude: 64.84, longitude: -147.72, timeZone: 'America/Anchorage' }

test('a sunset after midnight still counts for the day it rose', () => {
  const length = sunDay(FAIRBANKS, { year: 2026, month: 6, day: 21 }).length / 3600000

  expect(length).toBeGreaterThan(21.5)
  expect(length).toBeLessThan(22.2)
})
