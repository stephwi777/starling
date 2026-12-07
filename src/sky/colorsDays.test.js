import { expect, test } from 'vitest'
import { SAMPLE_PLACE } from '../place/placeStorage.js'
import { bestWords, buildDays, highlightText, levelWord, pickHighlight } from './colorsDays.js'



// HELPERS

const HOUR = 60 * 60 * 1000
const IDS = ['here', 'ring-0', 'ring-45', 'ring-90', 'ring-135', 'ring-180', 'ring-225', 'ring-270', 'ring-315', 'sunset-120', 'sunset-250', 'sunrise-120', 'sunrise-250']
const CALM = { cloud_cover: 30, cloud_cover_low: 10, cloud_cover_mid: 20, cloud_cover_high: 45, showers: 0, precipitation_probability: 0, temperature_2m: 8, relative_humidity_2m: 60 }
const START = Date.parse('2026-11-26T00:00:00Z')

function weather(override = () => ({})) {
  const times = Array.from({ length: 120 }, (_, i) => START + i * HOUR)
  const spots = Object.fromEntries(IDS.map(id => {
    const rows = times.map(time => ({ ...CALM, ...override(id, time) }))

    return [id, Object.fromEntries(Object.keys(CALM).map(field => [field, rows.map(row => row[field])]))]
  }))

  return { times, spots }
}

function localHour(date) {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).format(date))
}

function quietSky(place, date) {
  const hour = localHour(date)
  const day = hour >= 7 && hour < 17

  return { sunAlt: day ? 60 : -30, sunAz: 180, moonAlt: -20, moonAz: 90, moonLit: 0.2 }
}

const all = days => days.flatMap(day => day.shows)



// DAYS

test('three days: Today, Tomorrow and a weekday, with this morning’s sunrise already gone at 2pm', () => {
  const days = buildDays(SAMPLE_PLACE, new Date('2026-11-26T20:00:00Z'), weather(), () => null, quietSky)

  expect(days.map(day => day.title)).toEqual(['Today', 'Tomorrow', 'Saturday'])
  expect(days[0].date).toBe('Thursday, Nov 26')
  expect(days[2].date).toBe('Nov 28')
  expect(days[0].shows.map(show => show.kind)).toEqual(['sunset'])
  expect(days[0].shows[0].when).toMatch(/^4:\d\dpm$/)
  expect(days[0].shows[0].face).toMatch(/^Face (west-)?southwest · best from \d:\d\d to \d:\d\d$/)
  expect(days[1].shows.map(show => show.kind)).toEqual(['sunrise', 'sunset'])
})

test('without weather, only sunrise and sunset times show, with no level', () => {
  const shows = all(buildDays(SAMPLE_PLACE, new Date('2026-11-26T20:00:00Z'), null, () => null, quietSky))

  expect(shows.every(show => ['sunrise', 'sunset'].includes(show.kind) && show.level === null)).toBe(true)
})

test('two rainbow hours in a row merge into one window with the better level', () => {
  const afternoon = date => date >= Date.parse('2026-11-26T20:00:00Z') && date < Date.parse('2026-11-26T22:00:00Z')
  const sky = (place, date) => (afternoon(date.getTime()) ? { sunAlt: 26, sunAz: 225, moonAlt: -20, moonAz: 90, moonLit: 0.2 } : quietSky(place, date))
  const rain = weather((id, time) => {
    if (id === 'ring-45' && afternoon(time)) return { showers: 0.4 }
    if (id === 'here' && time === Date.parse('2026-11-26T21:00:00Z')) return { showers: 0.2, cloud_cover: 60 }
    return {}
  })
  const rainbow = buildDays(SAMPLE_PLACE, new Date('2026-11-26T19:00:00Z'), rain, () => null, sky)[0].shows.find(show => show.kind === 'rainbow')

  expect(rainbow.level).toBe(3)
  expect(rainbow.when).toBe('2–4pm')
  expect(rainbow.face).toBe('Face northeast, with the Sun behind you')
  expect(rainbow.word).toBe('Good chance')
})

test('a moonbow still running just after midnight is listed under Today as happening now', () => {
  const late = date => date >= Date.parse('2026-11-27T05:00:00Z') && date < Date.parse('2026-11-27T07:00:00Z')
  const sky = (place, date) => (late(date.getTime()) ? { sunAlt: -40, sunAz: 0, moonAlt: 20, moonAz: 225, moonLit: 0.9 } : quietSky(place, date))
  const rain = weather((id, time) => (id === 'ring-45' && late(time) ? { showers: 0.5 } : {}))
  const days = buildDays(SAMPLE_PLACE, new Date('2026-11-27T06:30:00Z'), rain, () => null, sky)
  const moonbow = days[0].shows.find(show => show.kind === 'moonbow')

  expect(days[0].date).toBe('Friday, Nov 27')
  expect(moonbow.when).toBe('Now until 1am')
  expect(moonbow.word).toBe('Maybe (rare)')
})

test('a night show after midnight belongs to the evening it starts in', () => {
  const late = date => date >= Date.parse('2026-11-28T08:00:00Z') && date < Date.parse('2026-11-28T09:00:00Z')
  const sky = (place, date) => (late(date.getTime()) ? { sunAlt: -40, sunAz: 0, moonAlt: 40, moonAz: 120, moonLit: 0.8 } : quietSky(place, date))
  const veil = weather((id, time) => (id === 'here' && late(time) ? { cloud_cover_high: 55, cloud_cover_mid: 15, cloud_cover_low: 10 } : {}))
  const days = buildDays(SAMPLE_PLACE, new Date('2026-11-26T20:00:00Z'), veil, () => null, sky)
  const halo = days[1].shows.find(show => show.kind === 'moonhalo')

  expect(halo.when).toBe('Friday night, 2am')
})

test('a place where the Sun never sets today says so', () => {
  const tromso = { name: 'Tromsø', latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }
  const days = buildDays(tromso, new Date('2026-12-21T10:00:00Z'), null, () => null, quietSky)

  expect(days[0].note).toBe('The Sun doesn’t rise here today.')
  expect(days[0].shows).toEqual([])
})

test('a midnight-sun day says the Sun doesn’t set, not that it stays dark', () => {
  const tromso = { name: 'Tromsø', latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }
  const days = buildDays(tromso, new Date('2026-06-21T08:00:00Z'), null, () => null, quietSky)

  expect(days[0].note).toBe('The Sun doesn’t set here today.')
})

test('later cards name their own day when the Sun doesn’t set', () => {
  const tromso = { name: 'Tromsø', latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }
  const days = buildDays(tromso, new Date('2026-06-21T08:00:00Z'), null, () => null, quietSky)

  expect(days[1].note).toBe('The Sun doesn’t set here tomorrow.')
  expect(days[2].note).toBe('The Sun doesn’t set here on Tuesday.')
})

test('just after midnight, one card never calls two different nights tonight', () => {
  const early = date => date >= Date.parse('2026-11-27T08:00:00Z') && date < Date.parse('2026-11-27T09:00:00Z')
  const late = date => date >= Date.parse('2026-11-28T04:00:00Z') && date < Date.parse('2026-11-28T05:00:00Z')
  const night = date => early(date) || late(date)
  const sky = (place, date) => (night(date.getTime()) ? { sunAlt: -40, sunAz: 0, moonAlt: 40, moonAz: 120, moonLit: 0.8 } : quietSky(place, date))
  const veil = weather((id, time) => (id === 'here' && night(time) ? { cloud_cover_high: 55, cloud_cover_mid: 15, cloud_cover_low: 10 } : {}))
  const days = buildDays(SAMPLE_PLACE, new Date('2026-11-27T06:30:00Z'), veil, () => null, sky)
  const halos = days[0].shows.filter(show => show.kind === 'moonhalo')

  expect(halos.map(show => show.when)).toEqual(['Before dawn, 2am', 'Tonight, 10pm'])
  expect(highlightText({ show: halos[0], day: days[0] }).title).toMatch(/before dawn!$/)
})

test('the best-light window keeps am and pm when it crosses noon or midnight', () => {
  const zone = 'America/Chicago'

  expect(bestWords(new Date('2026-11-26T22:31:00Z'), new Date('2026-11-26T23:01:00Z'), zone)).toBe('best from 4:31 to 5:01')
  expect(bestWords(new Date('2026-11-26T17:50:00Z'), new Date('2026-11-26T18:20:00Z'), zone)).toBe('best from 11:50am to 12:20pm')
  expect(bestWords(new Date('2026-11-27T05:50:00Z'), new Date('2026-11-27T06:20:00Z'), zone)).toBe('best from 11:50pm to 12:20am')
})

test('without weather, an empty Today makes no claim that there is nothing to see', () => {
  const days = buildDays(SAMPLE_PLACE, new Date('2026-11-27T03:00:00Z'), null, () => null, quietSky)

  expect(days[0].shows).toEqual([])
  expect(days[0].note).toBe(null)
})



// HIGHLIGHT

test('a lovely sunset wins over an earlier maybe rainbow, and plain days have no highlight', () => {
  const sunset = { kind: 'sunset', level: 3, start: 3 }
  const rainbow = { kind: 'rainbow', level: 2, start: 1 }
  const days = [{ title: 'Today', shows: [rainbow, sunset] }]

  expect(pickHighlight(days).show).toBe(sunset)
  expect(pickHighlight([{ title: 'Today', shows: [{ kind: 'sunrise', level: 2, start: 1 }, { kind: 'sunset', level: 1, start: 2 }] }])).toBe(null)
})

test('the highlight speaks about tonight in plain words', () => {
  const show = { kind: 'sunset', level: 3, when: '4:41pm', face: 'Face southwest · best from 4:31 to 5:01' }

  expect(highlightText({ show, day: { title: 'Today' } })).toEqual({ title: 'Tonight’s sunset could be lovely!', line: '4:41pm · face southwest · best from 4:31 to 5:01' })
  expect(highlightText({ show: { ...show, kind: 'sunrise' }, day: { title: 'Tomorrow' } }).title).toBe('Tomorrow’s sunrise could be lovely!')
})

test('levels are words, never numbers', () => {
  expect(levelWord('sunset', 1)).toBe('Not much color')
  expect(levelWord('sunrise', 3)).toBe('Could be lovely')
  expect(levelWord('rainbow', 2)).toBe('Maybe')
  expect(levelWord('moonhalo', 3)).toBe('Good chance')
  expect(levelWord('moonbow', 2)).toBe('Maybe (rare)')
})

test('after tonight’s sunset, Today says there is nothing more to look for', () => {
  const days = buildDays(SAMPLE_PLACE, new Date('2026-11-27T03:00:00Z'), weather(), () => null, quietSky)

  expect(days[0].shows).toEqual([])
  expect(days[0].note).toBe('Nothing more to look for today. Check back tomorrow!')
})
