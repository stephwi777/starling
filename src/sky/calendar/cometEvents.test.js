import { expect, test } from 'vitest'
import { parseComets } from './cometOrbit.js'
import { cometNotes, cometSeason, sightings } from './cometEvents.js'
import { SAMPLE_COMETS } from './cometSample.js'
import { HARTLEY, LEMMON } from './__fixtures__/cometLines.js'



// PLACES

const seasonal = event => !/-(perihelion|closest)$/.test(event.id)
const KC = { name: 'Kansas City', latitude: 39.1, longitude: -94.58, timeZone: 'America/Chicago', country: 'US' }
const OSLO = { name: 'Oslo', latitude: 59.91, longitude: 10.75, timeZone: 'Europe/Oslo', country: 'NO' }



// SEASONS

test('Comet Lemmon in autumn 2025 arrives, peaks as naked eye and fades', () => {
  const events = cometSeason(parseComets(LEMMON), KC, new Date('2025-09-15T12:00:00Z')).filter(seasonal)
  const best = events[1]

  expect(events.map(event => event.name)).toEqual(['Comet Lemmon arrives', 'Comet Lemmon at its best', 'Last look at Comet Lemmon'])
  expect(best.day >= '2025-10-15' && best.day <= '2025-11-10').toBe(true)
  expect(best.tags).toContain('Just your eyes')
  expect(best.kinds).toEqual(['comet'])
  expect(best.group).toBe('comet')
  expect(best.tiny).toBe('Lemmon')
  expect(best.id).toBe('comet-CK25A060-best')
  expect(best.note).toMatch(/forecasts are often off/)
  expect(best.rows.some(([label]) => label === 'Brightness')).toBe(false)
})

test('a long comet name gets a short label for phone day boxes', () => {
  const [lemmon] = parseComets(LEMMON)
  const events = cometSeason([{ ...lemmon, name: 'Honda-Mrkos-Pajdusakova' }], KC, new Date('2025-09-15T12:00:00Z')).filter(seasonal)

  expect(events.map(event => event.tiny)).toEqual(['Honda', 'Honda', 'Honda'])
  expect(events[1].name).toBe('Comet Honda-Mrkos-Pajdusakova at its best')
})

test('a long name keeps its first word, or is cut short with an ellipsis', () => {
  const [lemmon] = parseComets(LEMMON)
  const tiny = name => cometSeason([{ ...lemmon, name }], KC, new Date('2025-09-15T12:00:00Z'))[0].tiny

  expect(tiny('Schwassmann Wachmann Long')).toBe('Schwassmann')
  expect(tiny('Abcdefghijklmnopqrstuvwxyz')).toBe('Abcdefghijklmnopqrs…')
})

test('a faint comet is a telescope comet', () => {
  const events = cometSeason(parseComets(HARTLEY), KC, new Date('2026-11-23T12:00:00Z'))

  expect(events.length).toBeGreaterThan(0)
  expect(events.every(event => event.kinds[0] === 'telescope-comet' && event.tags.includes('Telescope'))).toBe(true)
  expect(events.map(event => event.name)).not.toContain('Comet Hartley-IRAS arrives')
})

test('nothing before the current month or past 12 months', () => {
  expect(cometSeason(parseComets(LEMMON), KC, new Date('2026-11-23T12:00:00Z'))).toEqual([])
})



// EVENING OR MORNING

const at = (time, alt) => ({ date: new Date(`2026-12-0${time}:00Z`), alt, mag: 7 })

test('a comet seen at dusk and again before dawn gets the longer of the two windows', () => {
  const night = sightings([at('1T20:00', 15), at('1T20:30', 12), at('1T21:00', 11), at('2T04:30', 30), at('2T05:00', 35)])

  expect(night.window).toEqual({ from: new Date('2026-12-01T20:00:00Z'), to: new Date('2026-12-01T21:00:00Z') })
  expect(night.best.alt).toBe(15)
})

test('when both windows are as long, the higher one wins', () => {
  const night = sightings([at('1T20:00', 15), at('1T20:30', 12), at('2T04:30', 30), at('2T05:00', 35)])

  expect(night.window).toEqual({ from: new Date('2026-12-02T04:30:00Z'), to: new Date('2026-12-02T05:00:00Z') })
  expect(night.best.alt).toBe(35)
})

test('a single glimpse is not a window', () => {
  expect(sightings([at('1T20:00', 15), at('2T04:30', 30)])).toBe(null)
  expect(sightings([at('1T20:00', 15), at('1T20:30', 15), at('1T21:00', 15)]).window.to).toEqual(new Date('2026-12-01T21:00:00Z'))
})



// WORLDWIDE

test('a southern comet shows worldwide only from the north', () => {
  const southwind = SAMPLE_COMETS.filter(comet => comet.name === 'Southwind')
  const [event] = cometSeason(southwind, OSLO, new Date('2026-12-01T12:00:00Z'))

  expect(event.here).toBe(false)
  expect(event.where).toBe('Best seen from the Southern Hemisphere.')
})



// SAMPLES AND PLACES

test('the sample comets cover every case', () => {
  const events = cometSeason(SAMPLE_COMETS, KC, new Date('2026-12-01T12:00:00Z'))

  expect(events.some(event => event.tags.includes('Just your eyes'))).toBe(true)
  expect(events.some(event => event.kinds[0] === 'comet' && !event.tags.includes('Just your eyes'))).toBe(true)
  expect(events.some(event => event.kinds[0] === 'telescope-comet')).toBe(true)
})

test('a different place gets its own events', () => {
  const now = new Date('2026-12-01T12:00:00Z')

  expect(cometSeason(SAMPLE_COMETS, KC, now)).not.toBe(cometSeason(SAMPLE_COMETS, OSLO, now))
})

test('two comets with the same name get their designations added', () => {
  const [lemmon] = parseComets(LEMMON)
  const twin = { ...lemmon, id: 'CK25A061', designation: 'C/2025 A7' }
  const names = new Set(cometSeason([lemmon, twin], KC, new Date('2025-09-15T12:00:00Z')).map(event => event.name))

  expect(names).toContain('Comet Lemmon (C/2025 A6) at its best')
  expect(names).toContain('Comet Lemmon (C/2025 A7) at its best')
})

test('two comets with the same name keep separate favorites', () => {
  const [lemmon] = parseComets(LEMMON)
  const twin = { ...lemmon, id: 'CK25A061', designation: 'C/2025 A7' }
  const subjects = cometSeason([lemmon, twin], KC, new Date('2025-09-15T12:00:00Z')).map(event => event.subjects[0])

  expect(new Set(subjects.map(subject => subject.key))).toEqual(new Set(['comet:CK25A060', 'comet:CK25A061']))
  expect(new Set(subjects.map(subject => subject.label))).toEqual(new Set(['Comet Lemmon (C/2025 A6)', 'Comet Lemmon (C/2025 A7)']))
})



// CHECKLIST NOTES

const binocular = { kinds: ['comet'] }
const faint = { kinds: ['telescope-comet'] }
const BOTH = ['comet', 'telescope-comet']
const EMPTY = 'No upcoming comets of this type yet.'

test('no notes while comets are loading', () => {
  expect(cometNotes('loading', [], BOTH)).toEqual({ group: null, kinds: {} })
})

test('a failed load says so for the whole group', () => {
  expect(cometNotes('failed', [], BOTH)).toEqual({ group: 'Comet predictions couldn’t load right now.', kinds: {} })
})

test('each checked kind with nothing coming gets its own note', () => {
  expect(cometNotes('ready', [faint], BOTH).kinds).toEqual({ comet: EMPTY })
  expect(cometNotes('ready', [binocular], BOTH).kinds).toEqual({ 'telescope-comet': EMPTY })
  expect(cometNotes('ready', [], BOTH)).toEqual({ group: null, kinds: { comet: EMPTY, 'telescope-comet': EMPTY } })
})

test('unchecked kinds get no note', () => {
  expect(cometNotes('ready', [], ['comet']).kinds).toEqual({ comet: EMPTY })
  expect(cometNotes('ready', [binocular, faint], BOTH).kinds).toEqual({})
})



// CLOSEST TO THE SUN AND EARTH

test('a comet seen around perihelion gets one closest-to-the-Sun day and one closest-to-Earth day', () => {
  const events = cometSeason(SAMPLE_COMETS, KC, new Date('2026-10-01T12:00:00Z')).filter(event => event.subjects[0].key === 'comet:SAMPLE3')
  const best = events.find(event => event.id === 'comet-SAMPLE3-best')
  const sun = events.filter(event => event.id === 'comet-SAMPLE3-perihelion')
  const earth = events.filter(event => event.id === 'comet-SAMPLE3-closest')

  expect(sun).toHaveLength(1)
  expect(sun[0]).toMatchObject({ day: '2026-11-26', icon: 'comet-sun', name: 'Comet Wren closest to the Sun', short: 'Wren: near Sun', range: best.range })
  expect(earth).toHaveLength(1)
  expect(earth[0]).toMatchObject({ icon: 'comet', name: 'Comet Wren closest to Earth', short: 'Wren: closest' })
  expect(earth[0].note).toMatch(/ \d+(\.\d)? million mi away\./)
  expect(earth[0].day >= best.range.from && earth[0].day <= best.range.to).toBe(true)
})
