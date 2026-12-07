import { describe, expect, it, test } from 'vitest'
import { brightness, clockWords, dayLengthWords, changeWords, flipNote, lengthWords, missingWords, span, sunMissing, time, twilightMissing, zoneWords } from './words.js'



// SETTINGS

const ZONE = 'America/Chicago'
const HOUR = 60 * 60 * 1000



// WORDS

describe('almanac words', () => {
  it('always shows minutes', () => {
    expect(time(new Date('2026-11-26T18:00:10Z'), ZONE)).toBe('12:00pm')
    expect(time(new Date('2026-11-26T13:13:20Z'), ZONE)).toBe('7:13am')
    expect(time(null, ZONE)).toBeNull()
    expect(span(new Date('2026-11-27T00:31:00Z'), new Date('2026-11-27T11:39:00Z'), ZONE)).toBe('6:31pm–5:39am')
  })

  it('writes day lengths and changes', () => {
    expect(lengthWords(9 * HOUR + 44 * 60000 + 4000, false)).toBe('9 hr 44 min')
    expect(lengthWords(9 * HOUR + 44 * 60000 + 4000, true)).toBe('9h 44m 04s')
    expect(changeWords(-20000, false)).toBe('About the same')
    expect(changeWords(-90000, false)).toBe('2 min shorter')
    expect(changeWords(-87000, true)).toBe('1 min 27 s shorter')
    expect(changeWords(120000, false)).toBe('2 min longer')
  })

  it('explains a set that comes before the rise', () => {
    const morning = new Date('2026-11-26T17:00:00Z')
    const evening = new Date('2026-11-27T02:00:00Z')

    expect(flipNote({ set: morning, rise: evening }, ZONE)).toBe('Sets first, rises again tonight')
    expect(flipNote({ set: new Date('2026-11-26T08:00:00Z'), rise: morning }, ZONE)).toBe('Sets first, rises again later')
    expect(flipNote({ rise: morning, set: evening }, ZONE)).toBeNull()
    expect(flipNote({ rise: null, set: evening }, ZONE)).toBeNull()
  })

  it('says what is missing', () => {
    expect(missingWords('rise', 'Sun')).toBe('No sunrise today')
    expect(missingWords('set', 'Moon')).toBe('No moonset today')
    expect(missingWords('rise', 'Mars')).toBe('Doesn’t rise today')
    expect(missingWords('set', 'Mars')).toBe('Doesn’t set today')
  })

  it('names brightness and time zones', () => {
    expect(brightness(-4.8)).toBe('Dazzling')
    expect(brightness(-0.5)).toBe('Very bright')
    expect(brightness(1.1)).toBe('Bright')
    expect(brightness(5.6)).toBe('Faint')
    expect(brightness(7.9)).toBe('Telescope only')
    expect(zoneWords(new Date('2026-11-26T18:00:00Z'), ZONE)).toBe('Central Standard Time')
  })
})



// DAY LENGTH

test('day length says up or down all day only when the Sun neither rises nor sets', () => {
  expect(dayLengthWords({ rise: 1, set: 2, length: 35040000, startBand: 'night' }, false)).toBe('9 hr 44 min')
  expect(dayLengthWords({ rise: null, set: null, length: null, startBand: 'day' }, false)).toBe('Up all day')
  expect(dayLengthWords({ rise: null, set: null, length: null, startBand: 'civil' }, false)).toBe('Down all day')
  expect(dayLengthWords({ rise: 1, set: null, length: null, startBand: 'civil' }, false)).toBe('Rises and stays up')
  expect(dayLengthWords({ rise: null, set: 1, length: null, startBand: 'day' }, false)).toBe('Sets and stays down')
})



// CLOCK CHANGES

test('the clock change says how big it really is', () => {
  expect(clockWords({ year: 2026, month: 11, day: 1 }, ZONE)).toBe('Clocks go back an hour today.')
  expect(clockWords({ year: 2026, month: 3, day: 8 }, ZONE)).toBe('Clocks go forward an hour today.')
  expect(clockWords({ year: 2026, month: 10, day: 4 }, 'Australia/Lord_Howe')).toBe('Clocks go forward half an hour today.')
  expect(clockWords({ year: 2026, month: 4, day: 5 }, 'Australia/Lord_Howe')).toBe('Clocks go back half an hour today.')
  expect(clockWords({ year: 2026, month: 11, day: 26 }, ZONE)).toBeNull()
  expect(clockWords({ year: 2011, month: 12, day: 30 }, 'Pacific/Apia')).toBeNull()
})



// MISSING TIMES

test('a missing time says why when the Sun never gets that high or low', () => {
  const up = { low: 3, high: 45 }
  const light = { low: -15, high: 50 }
  const dim = { low: -30, high: -10 }
  const dark = { low: -40, high: -20 }
  const crossing = { low: -30, high: 40 }

  expect(sunMissing(up)).toBe('Up all day')
  expect(sunMissing(dark)).toBe('Down all day')
  expect(sunMissing(crossing)).toBe('None')
  expect(twilightMissing(up, -6)).toBe('Up all day')
  expect(twilightMissing(light, -18)).toBe('Twilight all night')
  expect(twilightMissing(dim, -6)).toBe('Sun too low')
  expect(twilightMissing(dark, -6)).toBe('Dark all day')
  expect(twilightMissing(crossing, -18)).toBe('None')
})
