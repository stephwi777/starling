import { expect, test } from 'vitest'
import { FEATURES } from './moonFeatures.js'
import { moonView, sunOnMoon, sunHeight } from './moonMap.js'
import { moonAt } from './moonFacts.js'
import { notchesFor, rulerNights, tonightIndex } from './moonNights.js'
import { MOON_FACTS, crescentBack, featureState, moonFact, moonLine, openingIndex, sizeWords, tiltMoment, tonightPicks } from './moonTonight.js'



// HELPERS

const KC = { latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }
const TROMSO = { latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo', country: 'NO' }
const HOUR = 60 * 60 * 1000

const byId = id => FEATURES.find(feature => feature.id === id)

function statesAt(iso) {
  const date = new Date(iso)
  const view = moonView(date, date, KC)

  return Object.fromEntries(FEATURES.map(feature => [feature.id, featureState(feature, view)]))
}

function picksAt(iso) {
  return tonightPicks(statesAt(iso), Math.round(moonAt(new Date(iso)).lit * 100))
}

function lineAt(iso, when = 'tonight') {
  const moon = moonAt(new Date(iso))

  return moonLine(Math.round(moon.lit * 100), statesAt(iso), when)
}

function openingAt(place, day, nowIso = `${day}T18:00:00Z`) {
  const now = new Date(nowIso)
  const nights = rulerNights(place, now)
  const notches = notchesFor(nights, place.timeZone)

  return notches[openingIndex(notches, tonightIndex(nights, place, now), place, now)]
}



// PICKS

test('last quarter lights the classic craters', () => {
  expect(picksAt('2026-12-01T12:00:00Z')).toEqual(expect.arrayContaining(['plato', 'apennines', 'ptolemaeus']))
})

test('the list never holds more than five', () => {
  expect(picksAt('2026-12-01T12:00:00Z').length).toBeLessThanOrEqual(5)
})

test('the shadow line crosses the Sea of Fertility two days after full', () => {
  expect(lineAt('2026-11-27T08:00:00Z')).toContain('The shadow line is crossing the Sea of Fertility tonight.')
})

test('mountain ranges get “the” in the line, single mountains don’t', () => {
  const states = statesAt('2026-12-01T12:00:00Z')
  const only = id => Object.fromEntries(Object.entries(states).map(([key, state]) => [key, key === id ? { ...state, height: 0 } : { ...state, height: 30 }]))

  expect(moonLine(45, only('alps'), 'tonight')).toContain('crossing the Alps tonight.')
  expect(moonLine(45, only('schickard'), 'tonight')).toContain('crossing Schickard tonight.')
})

test('near New Moon nothing is picked and the line says why', () => {
  expect(picksAt('2026-12-08T18:00:00Z')).toEqual([])
  expect(lineAt('2026-12-08T18:00:00Z')).toContain('The Moon is too close to the Sun to see tonight. Light the whole Moon to explore!')
})

test('near New Moon the line says when the thin crescent is back', () => {
  const now = new Date('2026-12-08T18:00:00Z')
  const nights = rulerNights(KC, now)
  const tonight = tonightIndex(nights, KC, now)
  const back = crescentBack(nights, tonight, tonight, KC)

  expect(back).toBe('Look for a thin crescent low in the west after sunset on Thursday.')
  expect(moonLine(1, statesAt('2026-12-08T18:00:00Z'), 'tonight', back)).toBe('The Moon is too close to the Sun to see tonight. Look for a thin crescent low in the west after sunset on Thursday. Light the whole Moon to explore!')
})

test('the crescent’s return follows the chosen night’s tense', () => {
  const now = new Date('2026-12-08T18:00:00Z')
  const nights = rulerNights(KC, now)
  const tonight = tonightIndex(nights, KC, now)

  expect(crescentBack(nights, tonight, tonight + 2, KC)).toBe('Look for a thin crescent low in the west after sunset tonight.')
  expect(crescentBack(nights, tonight, tonight + 5, KC)).toBe('It came back as a thin crescent low in the west after sunset on Thursday.')
  expect(crescentBack(nights, tonight, tonight - 7, KC)).toBe('Look for a thin crescent low in the west after sunset on Thursday, December 10.')
})

test('where the Sun doesn’t set, no return evening is promised', () => {
  const now = new Date('2026-12-08T18:00:00Z')
  const nights = rulerNights(TROMSO, now)
  const tonight = tonightIndex(nights, TROMSO, now)

  expect(crescentBack(nights, tonight, tonight, TROMSO)).toBeNull()
  expect(moonLine(1, statesAt('2026-12-08T18:00:00Z'), 'tonight', null)).toBe('The Moon is too close to the Sun to see tonight. Light the whole Moon to explore!')
})

test('the list stays empty whenever the line says the Moon is too close to the Sun', () => {
  for (const iso of ['2026-07-15T14:00:00Z', '2026-08-14T02:00:00Z']) expect(picksAt(iso)).toEqual([])

  for (let t = Date.parse('2026-12-07T00:00:00Z'); t < Date.parse('2026-12-11T00:00:00Z'); t += 2 * HOUR) {
    const iso = new Date(t).toISOString()

    if (Math.round(moonAt(new Date(t)).lit * 100) < 3) expect(picksAt(iso), iso).toEqual([])
  }
})

test('the Lunar X is at its best within a day of first quarter', () => {
  const quarter = new Date('2026-12-17T05:42:00Z').getTime()
  let best = 0

  for (let t = quarter - 24 * HOUR; t <= quarter + 24 * HOUR; t += HOUR) {
    const height = sunHeight(byId('lunarx'), sunOnMoon(new Date(t)))

    if (height > 1 && height < 18) best++
  }

  expect(best).toBeGreaterThan(0)
})



// OPENING MOMENT

test('a night with the Moon down through the dark opens at midnight', () => {
  expect(openingAt(KC, '2026-12-08').kind).toBe('midnight')
})

test('a night that never gets dark opens at midnight', () => {
  expect(openingAt(TROMSO, '2026-06-21').kind).toBe('midnight')
})

test('a night with the Moon up opens when it’s highest in the dark', () => {
  expect(openingAt(KC, '2026-11-24').kind).not.toBe('noon')
})

test('when it’s dark and the Moon is up right now, the page opens now', () => {
  expect(openingAt(KC, '2026-11-24', '2026-11-25T04:00:00Z').time.toISOString()).toBe('2026-11-25T04:00:00.000Z')
})

test('a night whose clocks skip midnight still opens on a real notch', () => {
  const now = new Date('2026-12-08T18:00:00Z')
  const nights = rulerNights(KC, now)
  const notches = notchesFor(nights, KC.timeZone).filter(notch => notch.kind !== 'midnight')

  expect(openingIndex(notches, tonightIndex(nights, KC, now), KC, now)).toBeGreaterThanOrEqual(0)
})



// WORDS

test('sizes follow the visitor’s country', () => {
  expect(sizeWords(byId('tycho'), 'US')).toBe('53\u00a0mi across')
  expect(sizeWords(byId('tycho'), 'GB')).toBe('53\u00a0mi across')
  expect(sizeWords(byId('tycho'), 'FR')).toBe('85\u00a0km across')
  expect(sizeWords(byId('apennines'), 'US')).toBe('373\u00a0mi long')
  expect(sizeWords(byId('apollo11'), 'US')).toBeNull()
})



// TILT

test('the Moon keeps one tilt through a whole night', () => {
  const now = new Date('2026-11-30T18:00:00Z')
  const nights = rulerNights(KC, now)
  const notches = notchesFor(nights, KC.timeZone)
  const night = tonightIndex(nights, KC, now)
  const tilts = notches.flatMap((notch, i) => (notch.night === night ? [tiltMoment(notches, i, KC).getTime()] : []))

  expect(new Set(tilts).size).toBe(1)
})



// TENSE

test('other nights don’t say “tonight”', () => {
  expect(lineAt('2026-11-27T08:00:00Z', 'later')).toBe('The shadow line will be crossing the Sea of Fertility.')
  expect(lineAt('2026-11-27T08:00:00Z', 'earlier')).toBe('The shadow line was crossing the Sea of Fertility.')
  expect(lineAt('2026-12-08T18:00:00Z', 'later')).toBe('The Moon will be too close to the Sun to see. Light the whole Moon to explore!')
})

test('feature words follow the chosen night', () => {
  const date = new Date('2026-12-01T12:00:00Z')
  const view = moonView(date, date, KC)
  const plato = FEATURES.find(feature => feature.id === 'plato')

  expect(featureState(plato, view, 'tonight').words).toBe('On the shadow line tonight. Great time to look!')
  expect(featureState(plato, view, 'later').words).toBe('On the shadow line that night. A great night to look!')
  expect(featureState(plato, view, 'earlier').words).toBe('On the shadow line that night.')
})

test('the tilt barely changes from one night to the next', () => {
  const now = new Date('2026-11-30T18:00:00Z')
  const nights = rulerNights(KC, now)
  const notches = notchesFor(nights, KC.timeZone)
  const turns = []

  for (let night = 1; night < nights.length; night++) {
    const tilt = index => {
      const at = notches.findIndex(notch => notch.night === index)
      const view = moonView(notches[at].time, tiltMoment(notches, at, KC), KC)

      return Math.atan2(view.right[2], view.up[2]) * 180 / Math.PI
    }

    const change = Math.abs(tilt(night) - tilt(night - 1))

    turns.push(Math.min(change, 360 - change))
  }

  expect(Math.max(...turns)).toBeLessThan(10)
})



// FACTS

test('a new Moon fact each day, the same all day', () => {
  const morning = moonFact(new Date('2026-12-01T09:00:00Z'))

  expect(MOON_FACTS).toContain(morning)
  expect(moonFact(new Date('2026-12-01T20:00:00Z'))).toBe(morning)
  expect(moonFact(new Date('2026-12-02T09:00:00Z'))).not.toBe(morning)
})
