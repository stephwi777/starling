import { expect, test } from 'vitest'
import { bestWindow, nightBegun, shortVerdict, verdict } from './best.js'



// HELPERS

const START = Date.parse('2026-11-14T00:00:00Z')
const STEP = 10 * 60 * 1000
const ZONE = 'America/Chicago'

function makeNight(sun = Array(24).fill(-30), extra = {}) {
  return {
    times: sun.map((_, i) => new Date(START + i * STEP)),
    sun,
    hours: 4,
    astroDusk: new Date(START),
    astroDawn: new Date(START + 4 * 60 * 60 * 1000),
    moonLit: 0.2,
    ...extra,
  }
}

function saturn(alt) {
  return { name: 'Saturn', gear: 1, mag: 0.8, track: Array(24).fill({ alt, az: 180 }) }
}

function say(night, clouds, planets = []) {
  return verdict({ night, clouds, best: bestWindow(night, clouds), planets, timeZone: ZONE })
}



// TESTS

test('without weather the window is all of full darkness', () => {
  const night = makeNight()
  expect(bestWindow(night, null)).toEqual({ from: 0, to: 23 })
  expect(say(night, null)).toBe('Dark from 6pm to 10pm. Check the sky for clouds.')
})

test('clouds end the window at the start of the cloudy hour', () => {
  const night = makeNight()
  expect(bestWindow(night, [0, 0, 0, 80])).toEqual({ from: 0, to: 17 })
  expect(say(night, [0, 0, 0, 80])).toBe('Clear and dark from 6pm to 9pm.')
})

test('a window shorter than 30 minutes does not count', () => {
  const sun = Array(24).fill(-10)
  sun[5] = -20
  sun[6] = -20
  expect(bestWindow(makeNight(sun), null)).toBeNull()
})

test('clouds all night', () => {
  expect(say(makeNight(), [90, 90, 90, 90])).toBe('Cloudy all night. A good night to plan instead.')
})

test('patchy clouds with no clear window', () => {
  expect(say(makeNight(), [50, 45, 50, 45])).toBe('Clouds come and go all night. Watch for clear breaks.')
})

test('a bright Moon is mentioned', () => {
  expect(say(makeNight(undefined, { moonLit: 0.8 }), [0, 0, 0, 0])).toBe('Clear and dark from 6pm to 10pm, but the Moon is bright.')
})

test('the brightest planet up is named', () => {
  expect(say(makeNight(), [0, 0, 0, 0], [saturn(40)])).toBe('Clear and dark from 6pm to 10pm. Saturn is the brightest planet up.')
  expect(say(makeNight(), [0, 0, 0, 0], [saturn(10)])).toBe('Clear and dark from 6pm to 10pm.')
})

test('a night that never gets fully dark says so', () => {
  const night = makeNight(Array(24).fill(-10), { astroDusk: null, astroDawn: null })
  expect(bestWindow(night, null)).toBeNull()
  expect(say(night, null)).toBe('It doesn’t get fully dark tonight.')
})

test('a short dark spell with no weather says to check for clouds', () => {
  const sun = Array(24).fill(-10)
  sun[5] = -20
  sun[6] = -20
  expect(say(makeNight(sun), null)).toBe('Not dark for long tonight. Check the sky for clouds.')
})

test('the short verdict is one brief line', () => {
  const short = night => shortVerdict({ night, clouds: [0, 0, 0, 0], best: bestWindow(night, [0, 0, 0, 0]), timeZone: ZONE })
  expect(short(makeNight(undefined, { moonLit: 0.8 }))).toBe('Clear and dark from 6pm to 10pm.')
  expect(shortVerdict({ night: makeNight(), clouds: null, best: bestWindow(makeNight(), null), timeZone: ZONE })).toBe('Dark from 6pm to 10pm.')
  expect(shortVerdict({ night: makeNight(), clouds: [90, 90, 90, 90], best: null, timeZone: ZONE })).toBe('Cloudy all night.')
  expect(shortVerdict({ night: makeNight(), clouds: [50, 45, 50, 45], best: null, timeZone: ZONE })).toBe('Patchy clouds all night.')
  expect(shortVerdict({ night: makeNight(Array(24).fill(-10), { astroDusk: null, astroDawn: null }), clouds: null, best: null, timeZone: ZONE })).toBe('No full darkness tonight.')
})

test('the short verdict says when clouds shape the clear window', () => {
  const short = clouds => shortVerdict({ night: makeNight(), clouds, best: bestWindow(makeNight(), clouds), timeZone: ZONE })
  expect(short([80, 0, 0, 0])).toBe('Clouds clear by 7pm, then dark until 10pm.')
  expect(short([0, 0, 0, 80])).toBe('Clear and dark from 6pm until clouds return at 9pm.')
  expect(short([80, 0, 0, 80])).toBe('Clear and dark between clouds, 7pm to 9pm.')
})



// PAST CLEAR SPELLS

const SPELL = Array(36).fill(-30)
const EVENING = [0, 0, 80, 80, 80, 80]

function at(minutes) {
  return new Date(START + minutes * 60 * 1000)
}

test('a spell that is already over is not chosen', () => {
  const night = makeNight(SPELL)
  expect(bestWindow(night, EVENING, at(240))).toBeNull()
  expect(bestWindow(night, EVENING, at(125))).toBeNull()
})

test('a spell in progress counts from now', () => {
  const night = makeNight(SPELL)
  expect(bestWindow(night, EVENING, at(0))).toEqual({ from: 0, to: 11 })
  expect(bestWindow(night, EVENING, at(5))).toEqual({ from: 1, to: 11, started: true })
  expect(bestWindow(night, EVENING, at(30))).toEqual({ from: 3, to: 11, started: true })
})

test('a spell not yet started or a night not yet begun is as before', () => {
  const night = makeNight(SPELL)
  expect(bestWindow(night, EVENING, at(-60))).toEqual({ from: 0, to: 11 })
  expect(bestWindow(night, EVENING, undefined)).toEqual({ from: 0, to: 11 })
})

test('what is left of a spell must still be long enough', () => {
  const night = makeNight(SPELL)
  expect(bestWindow(night, EVENING, at(80))).toEqual({ from: 8, to: 11, started: true })
  expect(bestWindow(night, EVENING, at(100))).toBeNull()
})

test('a spell in progress reads as clear now', () => {
  const night = makeNight(SPELL)
  const best = bestWindow(night, EVENING, at(5))
  expect(verdict({ night, clouds: EVENING, best, planets: [], timeZone: ZONE, now: at(5) })).toBe('Clear and dark now until 8pm.')
  expect(shortVerdict({ night, clouds: EVENING, best, timeZone: ZONE, now: at(5) })).toBe('Clear and dark now until clouds return at 8pm.')
})

test('with nothing left, only the hours ahead are averaged', () => {
  const night = makeNight(SPELL)
  const clouds = [0, 0, 90, 90, 90, 90]
  const now = at(130)
  expect(verdict({ night, clouds, best: bestWindow(night, clouds, now), planets: [], timeZone: ZONE, now })).toBe('Cloudy for the rest of the night. A good night to plan instead.')
  expect(shortVerdict({ night, clouds, best: null, timeZone: ZONE, now })).toBe('Cloudy for the rest of the night.')
  expect(shortVerdict({ night, clouds, best: null, timeZone: ZONE, now: at(-60) })).toBe('Patchy clouds all night.')
})

test('once full dark has begun, a night with no clear spell left says for the rest of the night', () => {
  const night = makeNight(SPELL)
  const patchy = [0, 0, 50, 45, 50, 45]
  const now = at(130)
  expect(verdict({ night, clouds: patchy, best: null, planets: [], timeZone: ZONE, now })).toBe('Clouds come and go for the rest of the night. Watch for clear breaks.')
  expect(shortVerdict({ night, clouds: patchy, best: null, timeZone: ZONE, now })).toBe('Patchy clouds for the rest of the night.')
  expect(shortVerdict({ night, clouds: patchy, best: null, timeZone: ZONE, now: at(-60) })).toBe('Patchy clouds all night.')
  expect(nightBegun(night, at(-60))).toBe(false)
  expect(nightBegun(night, null)).toBe(false)
  expect(nightBegun(night, at(30))).toBe(true)
})
