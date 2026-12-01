import { expect, test } from 'vitest'
import { SAMPLE_PLACE } from '../../place/placeStorage.js'
import { prepareSky, skyAt, starItem } from './skyAt.js'
import * as Astronomy from 'astronomy-engine'
import { observerFor } from '../night.js'
import { clock } from '../words.js'
import { STARS } from '../catalog/stars.js'
import { brightnessWords, cardFacts, fitWords, kindLine } from './facts.js'
import { searchEntries } from './search.js'



// HELPERS

const time = new Date('2026-11-27T03:40Z')
const prepared = prepareSky(time)
const sky = skyAt(time, SAMPLE_PLACE, prepared)

function body(name) {
  return sky.bodies.find(entry => entry.item.name === name).item
}

function row(facts, label) {
  return facts.rows.find(entry => entry.label === label)
}



// TESTS

test('Saturn’s Where row starts with Southwest', () => {
  const facts = cardFacts(body('Saturn'), sky, SAMPLE_PLACE, { mode: 'hobbyist' })

  expect(row(facts, 'Where').lines[0]).toMatch(/^Southwest, about \d+ fists? up$/)
  expect(facts.title).toBe('Saturn')
  expect(facts.icon).toBe(body('Saturn').object)
})

test('Hobbyist has 4 rows and Advanced 8', () => {
  const saturn = body('Saturn')

  expect(cardFacts(saturn, sky, SAMPLE_PLACE, { mode: 'hobbyist' }).rows.map(entry => entry.label)).toEqual(['Where', 'Tonight', 'Brightness', 'See it with'])
  expect(cardFacts(saturn, sky, SAMPLE_PLACE, { mode: 'advanced' }).rows.map(entry => entry.label)).toEqual(['Where', 'Tonight', 'Brightness', 'See it with', 'Magnitude', 'Distance', 'RA / Dec', 'Az / Alt'])
})

test('a gear row is added by kind', () => {
  const gear = { id: 'a', name: '10x50', kind: 'binoculars', power: 10, field: 6.5 }
  const facts = cardFacts(body('Saturn'), sky, SAMPLE_PLACE, { mode: 'hobbyist', gear })

  expect(row(facts, 'In your binoculars').lines).toEqual(['Yes, with room around it'])
})

test('fitWords compares size with the field', () => {
  expect(fitWords(110 / 60, 6.5)).toBe('Yes, with room around it')
  expect(fitWords(5, 6.5)).toBe('Just fits, edge to edge')
  expect(fitWords(3.2, 1.08)).toBe('Too big: you’ll see part of it at a time')
  expect(fitWords(undefined, 1.08)).toBe('Fits easily')
})

test('below the horizon says when it rises', () => {
  const sun = cardFacts(body('Sun'), sky, SAMPLE_PLACE, { mode: 'hobbyist' })

  expect(row(sun, 'Where').lines[0]).toMatch(/^Below the horizon now\. Rises at \d+:\d+am in the \w+\.$/)
})

test('a faint star gets its title, kind and hint', () => {
  const index = prepared.stars.mag.findIndex((mag, i) => mag > 5.5 && mag < 5.9 && prepared.stars.hip[i] > 0 && !prepared.stars.named.has(prepared.stars.hip[i]))
  const facts = cardFacts(starItem(prepared, index), sky, SAMPLE_PLACE, { mode: 'hobbyist' })

  expect(facts.title).toMatch(/^Star of magnitude 5\.\d$/)
  expect(facts.kind).toMatch(/^A faint star in [A-Z]/)
  expect(facts.hint).toBe('One of about 5,000 stars you can see from a dark place.')
  expect(row(facts, 'Brightness').lines[0]).toBe('Needs a dark sky')
})

test('a named star and a constellation have their words', () => {
  const index = prepared.stars.hip.indexOf(32349)
  const sirius = cardFacts(starItem(prepared, index), sky, SAMPLE_PLACE, { mode: 'hobbyist' })

  expect(sirius.kind).toBe('White star in Canis Major')
  expect(sirius.icon).toEqual({ kind: 'star', tint: 'white', mag: -1.44 })

  const orion = cardFacts(sky.shapes.find(shape => shape.item.name === 'Orion').item, sky, SAMPLE_PLACE, { mode: 'hobbyist' })

  expect(row(orion, 'Brightest stars').lines).toEqual(['Rigel', 'Betelgeuse', 'Bellatrix'])
  expect(orion.icon.kind).toBe('shape')
})

test('brightness words follow magnitude', () => {
  const facts = cardFacts(body('Moon'), sky, SAMPLE_PLACE, { mode: 'hobbyist' })

  expect(row(facts, 'Brightness').lines[0]).toBe('Very easy to see')
  expect(row(facts, 'See it with').lines[0]).toBe('Just your eyes')
})



// POLAR AND PRECESSION

test('the Sun never gets an empty Tonight row in Tromsø', () => {
  const tromso = { ...SAMPLE_PLACE, latitude: 69.65, longitude: 18.96, timeZone: 'Europe/Oslo' }

  function sunLines(iso) {
    const when = new Date(iso)
    const polar = skyAt(when, tromso, prepareSky(when))

    return row(cardFacts(polar.bodies[0].item, polar, tromso, { mode: 'hobbyist' }), 'Tonight').lines
  }

  expect(sunLines('2026-12-21T12:00Z')).toEqual(['Doesn’t rise tonight'])
  expect(sunLines('2026-06-21T22:00Z')[0]).toMatch(/^Up all night/)
})

test('Vega’s Highest time uses J2000 coordinates', () => {
  const vega = STARS.find(star => star.id === 'Vega')
  const item = starItem(prepared, prepared.stars.hip.indexOf(vega.hip))
  const lines = row(cardFacts(item, sky, SAMPLE_PLACE, { mode: 'hobbyist' }), 'Tonight').lines

  Astronomy.DefineStar(Astronomy.Body.Star1, vega.ra, vega.dec, 1000)

  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Star1, observerFor(SAMPLE_PLACE), 1, new Date(time - 12 * 3600e3), 1.5)
  const high = Astronomy.SearchHourAngle(Astronomy.Body.Star1, observerFor(SAMPLE_PLACE), 0, rise.date)

  expect(lines).toContain(`Highest ${clock(high.time.date, SAMPLE_PLACE.timeZone)}`)
})



// KIND LINE

test('a faint item’s kind line names its magnitude', () => {
  const faint = prepared.stars.hip.findIndex(hip => !prepared.stars.named.has(hip))
  const item = starItem(prepared, faint)

  expect(item.kind).toBe('faint')
  expect(kindLine(item)).toMatch(/^Faint star, magnitude \d/)
})



// EVERY OBJECT

test('every searchable object and a sample of faint stars get a card in both modes, with and without gear', () => {
  const gear = { id: 'b1050', name: 'Binoculars 10×50', kind: 'binoculars', power: 10, field: 6.5 }
  const dusk = new Date('2026-11-26T23:20Z')
  const duskSky = skyAt(dusk, SAMPLE_PLACE, prepared)
  const faints = [0, 1000, 2500, 4000, 5000].map(index => starItem(prepared, index))

  for (const shown of [sky, duskSky]) {
    const items = [...searchEntries(shown, prepared).map(entry => entry.item), ...faints]

    for (const item of items) {
      for (const mode of ['hobbyist', 'advanced']) {
        for (const chosen of [undefined, gear]) {
          const facts = cardFacts(item, shown, SAMPLE_PLACE, { mode, gear: chosen })
          const text = facts.rows.flatMap(entry => [entry.label, ...entry.lines]).join(' ')

          expect(text, `${item.id} ${mode}`).not.toMatch(/null|undefined|NaN/)
        }
      }
    }
  }
})



// THE SUN

test('the Sun’s card warns instead of suggesting gear', () => {
  const gear = { id: 'b1050', name: 'Binoculars 10×50', kind: 'binoculars', power: 10, field: 6.5 }
  const facts = cardFacts(body('Sun'), sky, SAMPLE_PLACE, { mode: 'hobbyist', gear })
  const labels = facts.rows.map(entry => entry.label)

  expect(row(facts, 'Safety').lines).toEqual(['Never look at the Sun directly, or through binoculars or a telescope, without a proper solar filter.'])
  expect(labels).not.toContain('See it with')
  expect(labels).not.toContain('In your binoculars')
  expect(facts.icon).toEqual({ kind: 'star', tint: 'yellow', mag: -1.5 })
})



// MISSING BRIGHTNESS

test('objects with no magnitude get brightness words from their gear', () => {
  expect(brightnessWords(null, 3)).toBe('Needs a telescope')
  expect(brightnessWords(null, 2)).toBe('Binoculars')
  expect(brightnessWords(undefined, 1)).toBe('Easy to see')
})
