import { expect, test } from 'vitest'
import { clock } from '../sky/words.js'
import { HAWN, PLACES, ST_LOUIS, TZ } from './cloudFixtures.js'
import { candidatePlaces, clearRun, homeAnswer, hourRows, noPlaceAnswer, photoWords, placeAnswer, reachWords } from './cloudWords.js'



// FIXTURES

function fakeNight({ darkFrom = 1, darkTo = 11, hours = 12, dark = true } = {}) {
  const start = Date.parse('2026-12-06T00:00Z')
  const times = Array.from({ length: hours * 6 }, (_, i) => new Date(start + i * 600000))
  const sun = times.map((_, i) => (i >= darkFrom * 6 && i < darkTo * 6 ? -20 : -10))

  return { times, sun, astroDusk: dark ? times[darkFrom * 6] : null, astroDawn: dark ? times[darkTo * 6] : null }
}

const cover = (...values) => Array.from({ length: 12 }, (_, i) => values[i % values.length])
const at = time => new Date(`2026-12-06T${time}Z`)



// HOME ANSWER

test('clear all night', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: cover(10), timeZone: TZ })).toEqual({ kind: 'all-night', text: 'Clear skies here all night!' })
})

test('a clear spell that began in the middle of the night never says all night', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: [90, 90, 90, 90, 10, 10, 10, 10, 10, 10, 10, 10], timeZone: TZ, now: at('05:00') }).text).toBe('Clear skies here for the rest of the night!')
})

test('a clear spell that runs to dawn and is already under way is clear for the rest of the night', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: cover(10), timeZone: TZ, now: at('04:00') })).toEqual({ kind: 'all-night', text: 'Clear skies here for the rest of the night!' })
  expect(homeAnswer({ night: fakeNight(), clouds: cover(10), timeZone: TZ, now: at('00:30') }).text).toBe('Clear skies here all night!')
})

test('cloudy at dusk, clear later', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: [90, 90, 90, 90, 90, 90, 90, 10, 10, 10, 10, 10], timeZone: TZ }).text).toBe('Clouds should clear here around 1am.')
})

test('clear at dusk, clouds later', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: [10, 10, 10, 10, 10, 90, 90, 90, 90, 90, 90, 90], timeZone: TZ }).text).toBe('Clear here until about 11pm, then clouds move in.')
})

test('clear only in the middle of the night', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: [90, 90, 90, 90, 90, 90, 90, 90, 10, 10, 90, 90], timeZone: TZ }).text).toBe('Clear here from about 2am to 4am.')
})

test('cloudy all night leaves the text to the place search', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: cover(95), timeZone: TZ })).toEqual({ kind: 'cloudy', text: null })
})

test('never fully dark', () => {
  expect(homeAnswer({ night: fakeNight({ dark: false }), clouds: cover(10), timeZone: TZ }).text).toBe('It doesn’t get fully dark tonight.')
})

test('no forecast', () => {
  expect(homeAnswer({ night: fakeNight(), clouds: null, timeZone: TZ }).text).toBe('We couldn’t get the cloud forecast just now.')
})



// HOURS

test('hourRows lists only dark hours, with words and percents', () => {
  const rows = hourRows(fakeNight(), [5, 15, 35, 65, 85, 95, 0, 0, 0, 0, 0, 0], TZ)

  expect(rows[0]).toMatchObject({ hour: '7pm', word: 'Clear', percent: 15 })
  expect(rows.map(row => row.word).slice(0, 5)).toEqual(['Clear', 'Mostly clear', 'Partly cloudy', 'Mostly cloudy', 'Cloudy'])
  expect(rows).toHaveLength(10)
})

test('hourRows is empty when it never gets dark', () => {
  expect(hourRows(fakeNight({ dark: false, darkFrom: 0, darkTo: 0 }), cover(10), TZ)).toEqual([])
})

test('clearRun needs 2 clear hours', () => {
  expect(clearRun(fakeNight(), [90, 90, 90, 90, 10, 90, 90, 90, 90, 90, 90, 90], at('00:00'))).toBe(null)
  expect(clock(clearRun(fakeNight(), [90, 90, 90, 90, 90, 10, 10, 10, 90, 90, 90, 90], at('00:00')).from, TZ)).toBe('11pm')
})

test('a clear spell that starts later keeps its start time', () => {
  const run = clearRun(fakeNight(), [90, 90, 90, 90, 90, 10, 10, 10, 90, 90, 90, 90], at('02:30'))

  expect(clock(run.from, TZ)).toBe('11pm')
  expect(run.started).toBe(false)
})

test('a clear spell already under way is clear from now', () => {
  expect(clearRun(fakeNight(), [90, 10, 10, 10, 10, 10, 90, 90, 90, 90, 90, 90], at('02:00'))).toEqual({ from: at('02:00'), to: at('06:00'), started: true })
})

test('a clear spell that ended before now does not count', () => {
  expect(clearRun(fakeNight(), [90, 10, 10, 10, 90, 90, 90, 90, 90, 90, 90, 90], at('05:00'))).toBe(null)
})

test('a clear spell under way needs 2 clear hours left after now', () => {
  expect(clearRun(fakeNight(), [90, 10, 10, 10, 10, 10, 90, 90, 90, 90, 90, 90], at('04:30'))).toBe(null)
})

test('a later clear spell still counts after an earlier one has passed', () => {
  const run = clearRun(fakeNight(), [90, 10, 10, 10, 90, 90, 90, 10, 10, 10, 90, 90], at('05:00'))

  expect(clock(run.from, TZ)).toBe('1am')
  expect(run.started).toBe(false)
})



// PLACES

test('candidatePlaces puts certified places first, then parks and forests, nearest first', () => {
  expect(candidatePlaces(PLACES, ST_LOUIS).map(place => place.id)).toEqual(['certified-far', 'state-park-near', 'forest-far', 'viewpoint-near'])
})

test('candidatePlaces leaves out observatories, bright places and places beyond 150 miles', () => {
  const ids = candidatePlaces(PLACES, ST_LOUIS).map(place => place.id)

  expect(ids).not.toContain('observatory')
  expect(ids).not.toContain('bright-park')
  expect(ids).not.toContain('too-far')
})

test('placeAnswer names the place, its distance and direction, and the start time', () => {
  expect(placeAnswer({ place: HAWN, home: ST_LOUIS, from: new Date('2026-12-06T05:00Z'), timeZone: TZ })).toEqual({
    text: 'Cloudy here all night. Clear and dark at Hawn State Park, 55 mi south, from 11pm.',
    note: 'Check it’s open at night before you go.',
    place: HAWN,
  })
})

test('a place whose clear spell is under way is clear and dark now', () => {
  expect(placeAnswer({ place: HAWN, home: ST_LOUIS, from: at('05:00'), started: true, timeZone: TZ }).text).toBe('Cloudy here all night. Clear and dark now at Hawn State Park, 55 mi south.')
})

test('once the night has begun, a cloudy home says for the rest of the night', () => {
  expect(placeAnswer({ place: HAWN, home: ST_LOUIS, from: at('05:00'), started: true, begun: true, timeZone: TZ }).text).toBe('Cloudy here for the rest of the night. Clear and dark now at Hawn State Park, 55 mi south.')
  expect(noPlaceAnswer(ST_LOUIS, true).text).toBe('Cloudy here and within 150 miles for the rest of the night.')
})

test('a certified place gets no note', () => {
  expect(placeAnswer({ place: { ...HAWN, kind: 'park' }, home: ST_LOUIS, from: new Date('2026-12-06T05:00Z'), timeZone: TZ }).note).toBe('')
})

test('kilometer countries read 240 km', () => {
  expect(reachWords({ country: 'DE' })).toBe('240 km')
  expect(noPlaceAnswer({ country: 'DE' }).text).toBe('Cloudy here and within 240 km all night.')
  expect(noPlaceAnswer(ST_LOUIS)).toEqual({ text: 'Cloudy here and within 150 miles all night.', link: { to: '/tonight', text: 'Maybe tomorrow?' } })
})



// PHOTO WORDS

test('photoWords for the newest and an older photo', () => {
  const now = Date.parse('2026-12-05T23:06:00Z')

  expect(photoWords({ time: Date.parse('2026-12-05T22:58:00Z'), latest: true, now, timeZone: TZ })).toEqual({ title: 'Latest satellite photo of clouds', taken: 'Taken at 4:58pm · 8 minutes ago', spoken: '4:58pm, 8 minutes ago', when: '4:58pm', age: '8 minutes ago' })
  expect(photoWords({ time: now - 2.9 * 3600000, latest: false, now, timeZone: TZ }).taken).toMatch(/· 2.9 hours ago$/)
  expect(photoWords({ time: now - 3600000, latest: false, now, timeZone: TZ }).taken).toMatch(/· 1 hour ago$/)
})
