import { expect, test } from 'vitest'
import { darkSpan, darkWords, firstBlock, hourWord, kpNow, makeBlocks, moonTonight, parseKp, stormSentence, sunAltitude } from './auroraTimes.js'



// HELPERS

const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago' }
const TROMSO = { name: 'Tromsø', latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }
const ALERT = { name: 'Alert', latitude: 82.5, longitude: -62.35, timeZone: 'America/Toronto' }
const FAIRBANKS = { name: 'Fairbanks', latitude: 64.84, longitude: -147.72, timeZone: 'America/Anchorage' }

function fakeRows(startIso) {
  const start = new Date(startIso).getTime()
  return Array.from({ length: 24 }, (_, i) => ({
    time_tag: new Date(start + i * 3 * 3600000).toISOString().slice(0, 19),
    kp: 2,
    observed: 'predicted',
    noaa_scale: null,
  }))
}

function stormRows() {
  const json = fakeRows('2026-12-01T00:00:00Z')
  json.find(row => row.time_tag === '2026-12-02T03:00:00').noaa_scale = 'G1'
  return parseKp(json)
}



// WORDS

test('hours read the way people say them', () => {
  expect(hourWord(new Date('2026-12-02T03:00:00Z'), KC.timeZone)).toBe('9pm')
  expect(hourWord(new Date('2026-12-02T04:30:00Z'), KC.timeZone)).toBe('10:30pm')
  expect(hourWord(new Date('2026-12-02T06:00:00Z'), KC.timeZone)).toBe('midnight')
})



// BLOCKS

test('the strip keeps only dark hours, grouped by night', () => {
  const blocks = makeBlocks(stormRows(), new Date('2026-12-01T20:00:00Z'), 2, KC)

  expect(blocks[0]).toMatchObject({ id: 'now', time: 'Now', isNow: true })
  expect(blocks.slice(1, 5).map(block => block.time)).toEqual(['6pm', '9pm', 'midnight', '3am'])
  expect(blocks[1].night).toBe('Tonight')
  expect(blocks.find(block => block.night !== 'Tonight')).toMatchObject({ night: 'Wednesday night', time: '6pm' })
})

test('a daytime visit opens on tonight’s first dark block', () => {
  const now = new Date('2026-12-01T19:00:00Z')
  const blocks = makeBlocks(stormRows(), now, 2, KC)

  expect(firstBlock(blocks, now, KC)).toBe(blocks[1].id)
})

test('a visit after dark opens on now', () => {
  const now = new Date('2026-12-02T04:00:00Z')

  expect(firstBlock(makeBlocks(stormRows(), now, 2, KC), now, KC)).toBe('now')
})

test('a night that never gets dark keeps only Now', () => {
  const now = new Date('2026-06-21T12:00:00Z')
  const blocks = makeBlocks(parseKp(fakeRows('2026-06-21T00:00:00Z')), now, 2, TROMSO)

  expect(blocks).toHaveLength(1)
  expect(firstBlock(blocks, now, TROMSO)).toBe('now')
  expect(darkSpan(TROMSO, now).begin).toBeNull()
})



// KP

test('Kp now comes from the 3-hour row, not the jumpy minute value', () => {
  expect(kpNow([{ start: new Date('2026-12-01T00:00:00Z'), kp: 1.67 }], new Date('2026-12-01T02:46:00Z'), 0)).toBe(1.67)
  expect(kpNow([], new Date('2026-12-01T02:46:00Z'), 0.33)).toBe(0.33)
})

test('storm sentence', () => {
  expect(stormSentence(stormRows(), new Date('2026-12-01T20:00:00Z'), KC.timeZone)).toBe('NOAA expects a minor storm (G1) around 9pm Tuesday.')
  expect(stormSentence([], new Date(), KC.timeZone)).toBe('No storms expected in the next 3 days. The Sun’s been fairly calm.')
})



// TONIGHT

test('tonight’s darkness and Moon in Kansas City', () => {
  const now = new Date('2026-12-01T20:00:00Z')
  const span = darkSpan(KC, now)
  const moon = moonTonight(KC, span, now)

  expect(hourWord(span.begin, KC.timeZone)).toMatch(/^(5|6):\d\dpm$/)
  expect(span.end > span.begin).toBe(true)
  expect(moon.lit).toBeGreaterThanOrEqual(0)
  expect(moon.lit).toBeLessThanOrEqual(100)
  expect(typeof moon.name).toBe('string')
  expect(darkWords(span, KC.timeZone)).toMatch(/^(5|6):\d\dpm to (6|7):\d\dam$/)
})

test('in true polar night it is dark all day, and the Moon row stays', () => {
  const now = new Date('2026-12-21T17:00:00Z')
  const span = darkSpan(ALERT, now)

  expect(span.allDark).toBe(true)
  expect(darkWords(span, ALERT.timeZone)).toBe('Dark all day')
  expect(moonTonight(ALERT, span, now)).not.toBeNull()
})

test('under the midnight sun it never gets dark enough, and the Moon row stays', () => {
  const now = new Date('2026-06-21T12:00:00Z')
  const span = darkSpan(TROMSO, now)

  expect(span.allDark).toBe(false)
  expect(darkWords(span, TROMSO.timeZone)).toBe('Not dark enough tonight')
  expect(moonTonight(TROMSO, span, now)).not.toBeNull()
})



// FIXES

test('a storm happening right now is said, not called calm', () => {
  const rows = parseKp(fakeRows('2026-12-01T00:00:00Z'))
  rows[1].scale = 'G3'

  expect(stormSentence(rows, new Date('2026-12-01T04:00:00Z'), KC.timeZone)).toBe('NOAA says a strong storm (G3) is happening now.')
})

test('a morning visit still calls tonight Tonight', () => {
  const blocks = makeBlocks(stormRows(), new Date('2026-12-01T16:00:00Z'), 2, KC)

  expect(blocks[1].night).toBe('Tonight')
  expect(blocks[1].time).toBe('6pm')
})

test('a short night keeps the block its dark spell falls in', () => {
  const now = new Date('2026-04-15T20:00:00Z')
  const blocks = makeBlocks(parseKp(fakeRows('2026-04-15T00:00:00Z')), now, 2, FAIRBANKS)
  const tonight = blocks.filter(block => !block.isNow && block.night === 'Tonight')

  expect(tonight.map(block => block.time)).toEqual(['10pm', '1am'])
  tonight.forEach(block => expect(sunAltitude(block.mid, FAIRBANKS.latitude, FAIRBANKS.longitude)).toBeLessThan(-12))
})



// MOON NAMES

test('a Moon 41% lit and growing is a waxing crescent, as on the rest of the site', () => {
  const moon = moonTonight(KC, { begin: new Date('2026-12-16T07:00:00Z') }, new Date('2026-12-16T07:00:00Z'))

  expect(moon.lit).toBe(41)
  expect(moon.name).toBe('Waxing crescent')
})
