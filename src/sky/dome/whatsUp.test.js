import { expect, test } from 'vitest'
import { SAMPLE_PLACE } from '../../place/placeStorage.js'
import { prepareSky, skyAt } from './skyAt.js'
import { altAzOf } from './view.js'
import { whatsUp } from './whatsUp.js'



// TESTS

test('sorted by magnitude, none below 3 degrees, no Sun', () => {
  const time = new Date('2026-11-27T03:40Z')
  const prepared = prepareSky(time)
  const sky = skyAt(time, SAMPLE_PLACE, prepared)
  const list = whatsUp(sky, SAMPLE_PLACE.timeZone, prepared)

  expect(list.length).toBeGreaterThan(3)
  expect(list.map(entry => entry.name)).not.toContain('Sun')

  const mags = list.filter(entry => entry.item.kind !== 'shape').map(entry => entry.item.mag)

  expect(mags).toEqual([...mags].sort((a, b) => a - b))

  list.forEach(entry => {
    const v = entry.item.kind === 'body' ? sky.bodies.find(body => body.item === entry.item).v : null

    if (v) expect(altAzOf(v).alt).toBeGreaterThan(3)

    expect(entry.where).toMatch(/^(North|South|East|West|Northeast|Northwest|Southeast|Southwest), \d+ fists? up$/)
  })

  list.filter(entry => entry.item.kind === 'star').forEach(entry => expect(entry.item.mag).toBeLessThan(1.6))
})



test('constellations above 10 degrees come after planets and stars, best-known first', () => {
  const time = new Date('2026-11-27T03:40Z')
  const prepared = prepareSky(time)
  const sky = skyAt(time, SAMPLE_PLACE, prepared)
  const list = whatsUp(sky, SAMPLE_PLACE.timeZone, prepared)
  const kinds = list.map(entry => entry.item.kind)
  const shapes = list.filter(entry => entry.item.kind === 'shape')

  expect(shapes.map(entry => entry.name)).toContain('Pegasus')
  expect(kinds.indexOf('shape')).toBeGreaterThan(kinds.lastIndexOf('star'))
  expect(kinds.slice(kinds.indexOf('shape')).every(kind => kind === 'shape')).toBe(true)

  const ranks = shapes.map(entry => entry.item.object.rank)

  expect(ranks).toEqual([...ranks].sort((a, b) => a - b))

  shapes.forEach(entry => expect(altAzOf(sky.shapes.find(shape => shape.item === entry.item).label).alt).toBeGreaterThan(10))
})



test('in daylight the list has no stars, as on the dome', () => {
  const time = new Date('2026-11-26T19:00Z')
  const prepared = prepareSky(time)
  const sky = skyAt(time, SAMPLE_PLACE, prepared)
  const list = whatsUp(sky, SAMPLE_PLACE.timeZone, prepared)

  expect(sky.sun.alt).toBeGreaterThan(0)
  expect(list.filter(entry => entry.item.kind === 'star')).toEqual([])
})
